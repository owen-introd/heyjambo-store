import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  centsFromMoney,
  extractAttributeMap,
  isRecord,
  normalizeShopDomain,
  persistCommerceOrderDocument,
  toInteger,
  toRecordArray,
  toText,
  type JsonRecord,
} from '../_shared/commerce.ts'
import { emitEvent } from '../_shared/event-bus.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SHOPIFY_WEBHOOK_SECRET = Deno.env.get('SHOPIFY_WEBHOOK_SECRET') ?? ''

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-shopify-hmac-sha256, x-shopify-topic, x-shopify-shop-domain',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
}

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function settledOrderStatus(status: string): boolean {
  return ['paid', 'fulfilled', 'partially_fulfilled'].includes(status)
}

function fulfilledOrderStatus(status: string, fulfillmentStatus: string | null | undefined): boolean {
  return status === 'fulfilled' || toText(fulfillmentStatus, '', 120).toLowerCase() === 'fulfilled'
}

function resolvedOrderStatus(payload: JsonRecord): string {
  const financialStatus = toText(payload.financial_status, '', 80).toLowerCase()
  const fulfillmentStatus = toText(payload.fulfillment_status, '', 80).toLowerCase()
  const cancelledAt = toText(payload.cancelled_at, '', 80)

  if (cancelledAt) return 'cancelled'
  if (financialStatus === 'refunded' || financialStatus === 'partially_refunded') return 'refunded'
  if (fulfillmentStatus === 'fulfilled') return 'fulfilled'
  if (fulfillmentStatus === 'partial' || fulfillmentStatus === 'partially_fulfilled') return 'partially_fulfilled'
  if (financialStatus === 'paid') return 'paid'
  return 'pending_payment'
}

async function verifyWebhookSignature(rawBody: string, receivedSignature: string): Promise<boolean> {
  if (!SHOPIFY_WEBHOOK_SECRET) return true
  if (!receivedSignature) return false

  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(SHOPIFY_WEBHOOK_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody))
  const bytes = new Uint8Array(signature)
  const computed = btoa(String.fromCharCode(...bytes))
  return computed === receivedSignature
}

async function resolveWorkspaceId(
  admin: any,
  shopDomain: string,
): Promise<string | null> {
  const { data, error } = await (admin.from('workspace_integrations') as any)
    .select('workspace_id, connected_account, config')
    .eq('provider_name', 'shopify')

  if (error) throw new Error(error.message)

  for (const row of toRecordArray(data)) {
    const config = isRecord(row.config) ? row.config : {}
    const connectedAccount = normalizeShopDomain(row.connected_account)
    const configuredDomain = normalizeShopDomain(config.shop_domain)
    if (connectedAccount === shopDomain || configuredDomain === shopDomain) {
      return toText(row.workspace_id, '', 120) || null
    }
  }

  return null
}

function mapLineItems(payload: JsonRecord): JsonRecord[] {
  const rawItems = Array.isArray(payload.line_items) ? payload.line_items : []
  return rawItems
    .map((entry) => (isRecord(entry) ? entry : null))
    .filter((entry): entry is JsonRecord => Boolean(entry))
    .map((entry) => {
      const quantity = Math.max(1, toInteger(entry.quantity, 1))
      const amountCents = centsFromMoney(entry.price)
      return {
        productId: toText(entry.product_id, '', 120) || null,
        variantId: toText(entry.variant_id, '', 120) || null,
        title: toText(entry.title, 'Product', 160),
        variantTitle: toText(entry.variant_title, 'Default title', 160),
        quantity,
        amountCents,
        totalAmountCents: amountCents * quantity,
      }
    })
}

async function dispatchAutomationEvent(
  admin: any,
  workspaceId: string,
  eventName: 'purchase_completed' | 'refund_issued' | 'upsell_triggered' | 'order_fulfilled' | 'affiliate_sale_recorded',
  eventData: Record<string, unknown>,
): Promise<void> {
  const [integrationsRes, subscriptionsRes] = await Promise.all([
    (admin.from('workspace_integrations') as any)
      .select('provider_name, config')
      .eq('workspace_id', workspaceId)
      .eq('integration_type', 'automation')
      .eq('connection_status', 'connected'),
    (admin.from('workspace_integration_event_subscriptions') as any)
      .select('provider_name')
      .eq('workspace_id', workspaceId)
      .eq('event_name', eventName)
      .eq('enabled', true),
  ])

  if (integrationsRes.error) throw new Error(integrationsRes.error.message)
  if (subscriptionsRes.error) throw new Error(subscriptionsRes.error.message)

  const enabledProviders = new Set(toRecordArray(subscriptionsRes.data).map((row) => toText(row.provider_name)))
  const eligible = toRecordArray(integrationsRes.data)
    .filter((row) => enabledProviders.has(toText(row.provider_name)))
    .map((row) => {
      const config = isRecord(row.config) ? row.config : {}
      return {
        provider: toText(row.provider_name),
        webhookUrl: toText(config.webhook_url, '', 500),
      }
    })
    .filter((entry) => entry.provider && entry.webhookUrl)

  if (eligible.length === 0) return

  const payload = {
    event: eventName,
    source: 'foundersnest',
    workspace_id: workspaceId,
    timestamp: new Date().toISOString(),
    data: eventData,
  }

  await Promise.all(
    eligible.map((entry) =>
      fetch(entry.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
      }).catch(() => null),
    ),
  )
}

async function logCommerceWorkspaceEvent(
  admin: any,
  workspaceId: string,
  action: string,
  detail: string,
  meta: Record<string, unknown> = {},
  actorUserId: string | null = null,
): Promise<void> {
  try {
    await (admin.from('workspace_logs') as any).insert({
      workspace_id: workspaceId,
      type: 'commerce',
      action,
      detail,
      meta,
      source: 'shopify_commerce_webhook',
      module: 'commerce',
      actor_user_id: actorUserId,
    })
  } catch {
    // Logging should never break order reconciliation.
  }
}

function readLifecycleTimestamp(metadata: JsonRecord, key: string): string | null {
  return toText(metadata[key], '', 120) || null
}

async function patchOrderMetadata(
  admin: any,
  workspaceId: string,
  orderId: string,
  baseMetadata: JsonRecord,
  patch: Record<string, unknown>,
): Promise<void> {
  await (admin.from('commerce_orders') as any)
    .update({
      metadata: {
        ...baseMetadata,
        ...patch,
      },
    })
    .eq('workspace_id', workspaceId)
    .eq('id', orderId)
}

async function emitLifecycleEvent(
  admin: any,
  params: {
    workspaceId: string
    userId: string | null
    eventName: string
    payload: Record<string, unknown>
  },
): Promise<void> {
  if (!params.userId) return

  try {
    const result = await emitEvent(
      admin,
      params.eventName,
      params.userId,
      {
        workspace_id: params.workspaceId,
        user_id: params.userId,
        ...params.payload,
      },
      {
        workspaceId: params.workspaceId,
        source: 'shopify_commerce_webhook',
        module: 'commerce',
      },
    )

    if (!result.success) {
      await logCommerceWorkspaceEvent(
        admin,
        params.workspaceId,
        'Commerce lifecycle event failed',
        `${params.eventName} (${params.userId})`,
        {
          event: params.eventName,
          error: result.error,
        },
        params.userId,
      )
    }
  } catch (error) {
    await logCommerceWorkspaceEvent(
      admin,
      params.workspaceId,
      'Commerce lifecycle event failed',
      `${params.eventName} (${params.userId})`,
      {
        event: params.eventName,
        error: error instanceof Error ? error.message : String(error),
      },
      params.userId,
    )
  }
}

async function safeAutomationDispatch(
  admin: any,
  workspaceId: string,
  eventName: 'purchase_completed' | 'refund_issued' | 'upsell_triggered' | 'order_fulfilled' | 'affiliate_sale_recorded',
  eventData: Record<string, unknown>,
  actorUserId: string | null = null,
): Promise<void> {
  try {
    await dispatchAutomationEvent(admin, workspaceId, eventName, eventData)
  } catch (error) {
    await logCommerceWorkspaceEvent(
      admin,
      workspaceId,
      'Commerce automation dispatch failed',
      `${eventName}${actorUserId ? ` (${actorUserId})` : ''}`,
      {
        event: eventName,
        error: error instanceof Error ? error.message : String(error),
      },
      actorUserId,
    )
  }
}

async function computeCommissionCents(
  admin: any,
  affiliateId: string | null,
  amountCents: number,
): Promise<number> {
  if (!affiliateId) return 0

  const { data, error } = await (admin.from('affiliates') as any)
    .select('payout_type,payout_value,status')
    .eq('id', affiliateId)
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data || toText(data.status).toLowerCase() !== 'active') return 0

  if (toText(data.payout_type) === 'flat') {
    return Math.round(Number(data.payout_value ?? 0) * 100)
  }
  if (toText(data.payout_type) === 'recurring_percent') {
    return Math.round(amountCents * (Number(data.payout_value ?? 0) / 100))
  }
  return 0
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse(500, { success: false, error: 'Supabase service role is not configured.' })
  }

  const rawBody = await req.text().catch(() => '')
  const hmac = req.headers.get('x-shopify-hmac-sha256') || ''
  const validSignature = await verifyWebhookSignature(rawBody, hmac)
  if (!validSignature) {
    return jsonResponse(401, { success: false, error: 'Invalid Shopify webhook signature.' })
  }

  const payload = JSON.parse(rawBody || '{}') as JsonRecord
  const shopDomain = normalizeShopDomain(req.headers.get('x-shopify-shop-domain') || '')
  if (!shopDomain) {
    return jsonResponse(400, { success: false, error: 'Missing Shopify shop domain header.' })
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

  try {
    const workspaceId = await resolveWorkspaceId(admin, shopDomain)
    if (!workspaceId) {
      return jsonResponse(404, { success: false, error: `No Shopify workspace matched ${shopDomain}.` })
    }

    const orderId = toText(payload.id, '', 120)
    if (!orderId) {
      return jsonResponse(400, { success: false, error: 'Shopify order id is required.' })
    }

    const attributes = extractAttributeMap(payload.note_attributes)
    const checkoutSessionId = toText(attributes.fn_checkout_session_id, '', 120)

    const existingOrderByShopifyRes = await (admin.from('commerce_orders') as any)
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('shopify_order_id', orderId)
      .maybeSingle()
    if (existingOrderByShopifyRes.error) throw new Error(existingOrderByShopifyRes.error.message)
    let existingOrder = isRecord(existingOrderByShopifyRes.data) ? existingOrderByShopifyRes.data : null

    let checkoutSession: JsonRecord | null = null
    if (checkoutSessionId) {
      const checkoutSessionRes = await (admin.from('commerce_checkout_sessions') as any)
        .select('*')
        .eq('id', checkoutSessionId)
        .eq('workspace_id', workspaceId)
        .maybeSingle()
      if (checkoutSessionRes.error) throw new Error(checkoutSessionRes.error.message)
      checkoutSession = isRecord(checkoutSessionRes.data) ? checkoutSessionRes.data : null
    }

    if (!existingOrder && checkoutSessionId) {
      const pendingOrderRes = await (admin.from('commerce_orders') as any)
        .select('*')
        .eq('workspace_id', workspaceId)
        .eq('checkout_session_id', checkoutSessionId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (pendingOrderRes.error) throw new Error(pendingOrderRes.error.message)
      existingOrder = isRecord(pendingOrderRes.data) ? pendingOrderRes.data : null
    }

    if (!existingOrder) {
      const checkoutCartId = toText(checkoutSession?.shopify_cart_id, '', 200)
      if (checkoutCartId) {
        const pendingByCartRes = await (admin.from('commerce_orders') as any)
          .select('*')
          .eq('workspace_id', workspaceId)
          .eq('shopify_cart_id', checkoutCartId)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (pendingByCartRes.error) throw new Error(pendingByCartRes.error.message)
        existingOrder = isRecord(pendingByCartRes.data) ? pendingByCartRes.data : null
      }
    }

    const status = resolvedOrderStatus(payload)
    const lineItems = mapLineItems(payload)
    const amountCents = centsFromMoney(payload.current_total_price || payload.total_price)
    const currency = toText(payload.currency, 'USD', 12) || 'USD'
    const customer = isRecord(payload.customer) ? payload.customer : {}
    const customerEmail =
      toText(payload.email, '', 200) ||
      toText(customer.email, '', 200) ||
      toText(existingOrder?.customer_email, '', 200) ||
      ''
    const affiliateId =
      toText(checkoutSession?.affiliate_id, '', 120) ||
      toText(existingOrder?.affiliate_id, '', 120) ||
      toText(attributes.fn_affiliate_id, '', 120) ||
      ''
    const referralId =
      toText(checkoutSession?.referral_id, '', 120) ||
      toText(existingOrder?.referral_id, '', 120) ||
      ''
    const fulfillmentStatus = toText(payload.fulfillment_status, '', 120) || null
    const checkoutMetadata = isRecord(checkoutSession?.metadata) ? checkoutSession.metadata : {}
    const existingMetadata = isRecord(existingOrder?.metadata) ? existingOrder.metadata : {}
    const orderPayload = {
      workspace_id: workspaceId,
      user_id: toText(checkoutSession?.user_id, '', 120) || toText(attributes.fn_user_id, '', 120) || null,
      checkout_session_id: checkoutSession ? toText(checkoutSession.id, '', 120) : null,
      shopify_order_id: orderId,
      shopify_cart_id: toText(checkoutSession?.shopify_cart_id, '', 200) || null,
      product_id: toText(lineItems[0]?.productId, '', 120) || null,
      amount: amountCents,
      currency,
      status,
      affiliate_id: affiliateId || null,
      referral_id: referralId || null,
      checkout_url: toText(checkoutSession?.shopify_checkout_url, '', 1000) || toText(existingOrder?.checkout_url, '', 1000) || null,
      customer_email: customerEmail || null,
      line_items: lineItems,
      fulfillment_status: fulfillmentStatus,
      metadata: {
        ...existingMetadata,
        shop_domain: shopDomain,
        shopify_order_name: toText(payload.name, '', 120),
        financial_status: toText(payload.financial_status, '', 80),
        fulfillment_status: toText(payload.fulfillment_status, '', 80),
        client_checkout_id:
          toText(attributes.fn_client_checkout_id, '', 120) ||
          toText(checkoutMetadata.client_checkout_id, '', 120) ||
          toText(existingMetadata.client_checkout_id, '', 120) ||
          null,
        plan:
          toText(checkoutMetadata.plan, '', 80) ||
          toText(existingMetadata.plan, '', 80) ||
          null,
        use_credits:
          checkoutMetadata.use_credits === true ||
          toText(attributes.fn_use_credits, '', 12).toLowerCase() === 'true' ||
          existingMetadata.use_credits === true,
      },
    }

    let savedOrder: JsonRecord | null = null
    if (existingOrder) {
      const { data, error } = await (admin.from('commerce_orders') as any)
        .update(orderPayload)
        .eq('id', existingOrder.id)
        .select('*')
        .single()
      if (error) throw new Error(error.message)
      savedOrder = isRecord(data) ? data : null
    } else {
      const { data, error } = await (admin.from('commerce_orders') as any)
        .insert(orderPayload)
        .select('*')
        .single()
      if (error) throw new Error(error.message)
      savedOrder = isRecord(data) ? data : null
    }

    if (!savedOrder) {
      throw new Error('Unable to persist Shopify commerce order.')
    }

    const vaultDocumentId = await persistCommerceOrderDocument(admin, {
      id: toText(savedOrder.id, '', 120),
      workspaceId,
      vaultDocumentId: toText(savedOrder.vault_document_id, '', 120) || null,
      status: toText(savedOrder.status, status, 120),
      amount: toInteger(savedOrder.amount, amountCents),
      currency: toText(savedOrder.currency, currency, 12),
      customerEmail,
      checkoutUrl: toText(savedOrder.checkout_url, '', 1000) || null,
      fulfillmentStatus: toText(savedOrder.fulfillment_status, '', 120) || null,
      productId: toText(savedOrder.product_id, '', 120) || null,
      shopifyOrderId: orderId,
      printfulOrderId: toText(savedOrder.printful_order_id, '', 120) || null,
      affiliateId: affiliateId || null,
      createdAt: toText(savedOrder.created_at, '', 120) || null,
      updatedAt: new Date().toISOString(),
      lineItems,
    })

    await (admin.from('commerce_orders') as any)
      .update({ vault_document_id: vaultDocumentId })
      .eq('id', savedOrder.id)

    if (checkoutSession) {
      await (admin.from('commerce_checkout_sessions') as any)
        .update({ status: 'converted' })
        .eq('id', checkoutSession.id)
    }

    const savedMetadata = isRecord(savedOrder.metadata) ? savedOrder.metadata : {}
    const wasSettled = settledOrderStatus(toText(existingOrder?.status, '', 80))
    const isSettled = settledOrderStatus(status)
    const wasFulfilled = fulfilledOrderStatus(
      toText(existingOrder?.status, '', 80),
      toText(existingOrder?.fulfillment_status, '', 120) || null,
    )
    const isFulfilled = fulfilledOrderStatus(status, fulfillmentStatus)
    const claimUnits = toInteger(checkoutSession?.claim_units, 0)
    const settledUserId =
      toText(savedOrder.user_id, '', 120) ||
      toText(checkoutSession?.user_id, '', 120) ||
      toText(attributes.fn_user_id, '', 120) ||
      null
    const plan =
      toText(savedMetadata.plan, '', 80) ||
      toText(checkoutMetadata.plan, '', 80) ||
      null

    if (!wasSettled && isSettled && claimUnits > 0 && settledUserId) {
      const month = new Date().toISOString().slice(0, 7) + '-01'
      const usageRes = await (admin.from('user_rewards_usage') as any)
        .select('id,claims_used')
        .eq('workspace_id', workspaceId)
        .eq('user_id', settledUserId)
        .eq('month', month)
        .maybeSingle()
      if (usageRes.error) throw new Error(usageRes.error.message)

      if (usageRes.data?.id) {
        await (admin.from('user_rewards_usage') as any)
          .update({ claims_used: toInteger(usageRes.data.claims_used, 0) + claimUnits })
          .eq('id', usageRes.data.id)
      } else {
        await (admin.from('user_rewards_usage') as any)
          .insert({
            workspace_id: workspaceId,
            user_id: settledUserId,
            month,
            claims_used: claimUnits,
          })
      }
    }

    const purchaseCompletedSentAt = readLifecycleTimestamp(savedMetadata, 'purchase_completed_emitted_at')
    const orderFulfilledSentAt = readLifecycleTimestamp(savedMetadata, 'order_fulfilled_emitted_at')
    const affiliateSaleSentAt = readLifecycleTimestamp(savedMetadata, 'affiliate_sale_recorded_emitted_at')

    if (!wasSettled && isSettled && affiliateId) {
      const commissionCents = await computeCommissionCents(admin, affiliateId, amountCents)
      const subscriptionId = `commerce:${orderId}`
      const conversionRes = await (admin.from('conversions') as any)
        .select('id')
        .eq('workspace_id', workspaceId)
        .eq('subscription_id', subscriptionId)
        .maybeSingle()
      if (conversionRes.error) throw new Error(conversionRes.error.message)

      if (conversionRes.data?.id) {
        await (admin.from('conversions') as any)
          .update({
            revenue_cents: amountCents,
            commission_cents: commissionCents,
            status: 'approved',
          })
          .eq('id', conversionRes.data.id)
      } else {
        await (admin.from('conversions') as any)
          .insert({
            workspace_id: workspaceId,
            referral_id: referralId || null,
            affiliate_id: affiliateId,
            user_id: settledUserId || null,
            subscription_id: subscriptionId,
            revenue_cents: amountCents,
            commission_cents: commissionCents,
            status: 'approved',
          })
      }
    }

    const automationPayload = {
      commerceOrderId: toText(savedOrder.id, '', 120),
      shopifyOrderId: orderId,
      amountCents,
      price: Number((amountCents / 100).toFixed(2)),
      currency,
      status,
      plan,
      userId: settledUserId,
      productId: toText(savedOrder.product_id, '', 120) || null,
      affiliateId: affiliateId || null,
      claimUnits,
      customerEmail: customerEmail || null,
    }

    const metadataPatch: Record<string, unknown> = {}

    if (!purchaseCompletedSentAt && !wasSettled && isSettled && settledUserId) {
      await emitLifecycleEvent(admin, {
        workspaceId,
        userId: settledUserId,
        eventName: 'purchase_completed',
        payload: {
          commerce_order_id: toText(savedOrder.id, '', 120),
          shopify_order_id: orderId,
          product_id: toText(savedOrder.product_id, '', 120) || null,
          price_cents: amountCents,
          price: Number((amountCents / 100).toFixed(2)),
          affiliate_id: affiliateId || null,
          plan,
          claim_units: claimUnits,
        },
      })
      metadataPatch.purchase_completed_emitted_at = new Date().toISOString()
    }

    if (!orderFulfilledSentAt && !wasFulfilled && isFulfilled && settledUserId) {
      await emitLifecycleEvent(admin, {
        workspaceId,
        userId: settledUserId,
        eventName: 'order_fulfilled',
        payload: {
          commerce_order_id: toText(savedOrder.id, '', 120),
          shopify_order_id: orderId,
          product_id: toText(savedOrder.product_id, '', 120) || null,
          price_cents: amountCents,
          price: Number((amountCents / 100).toFixed(2)),
          affiliate_id: affiliateId || null,
          plan,
          fulfillment_status: fulfillmentStatus,
        },
      })
      metadataPatch.order_fulfilled_emitted_at = new Date().toISOString()
    }

    if (!wasSettled && isSettled) {
      await safeAutomationDispatch(admin, workspaceId, 'purchase_completed', automationPayload, settledUserId)
      if (amountCents >= 15000) {
        await safeAutomationDispatch(admin, workspaceId, 'upsell_triggered', automationPayload, settledUserId)
      }
    }
    if (!affiliateSaleSentAt && !wasSettled && isSettled && affiliateId) {
      await safeAutomationDispatch(admin, workspaceId, 'affiliate_sale_recorded', automationPayload, settledUserId)
      metadataPatch.affiliate_sale_recorded_emitted_at = new Date().toISOString()
    }
    if (!orderFulfilledSentAt && !wasFulfilled && isFulfilled) {
      await safeAutomationDispatch(admin, workspaceId, 'order_fulfilled', automationPayload, settledUserId)
    }
    if (status === 'refunded') {
      await safeAutomationDispatch(admin, workspaceId, 'refund_issued', automationPayload, settledUserId)
    }

    if (Object.keys(metadataPatch).length > 0) {
      await patchOrderMetadata(
        admin,
        workspaceId,
        toText(savedOrder.id, '', 120),
        savedMetadata,
        metadataPatch,
      )
    }

    return jsonResponse(200, { success: true, workspaceId, orderId })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return jsonResponse(500, { success: false, error: message })
  }
})
