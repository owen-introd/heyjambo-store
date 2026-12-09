import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { identifyUser, sendTransactionalEmail, trackEvent } from '../_shared/customerio.ts'
import { emitEvent } from '../_shared/event-bus.ts'
import { maybeSingleWithOptionalPlanType, stripPlanTypeIfUnsupported, withDerivedPlanType } from '../_shared/plan-type-compat.ts'
import { resolvePlanType } from '../../../src/lib/access/fullAccess.js'
import { getPlanLabel, resolveCanonicalPlan } from '../../../src/lib/plans/catalog.js'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY') ?? ''
const STRIPE_WEBHOOK_SECRET = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? ''

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function stripeRequest(path: string, init?: RequestInit): Promise<any> {
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(init?.headers ?? {}),
    },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.error?.message ?? `Stripe error ${res.status}`)
  return data
}

async function verifyStripeSignature(payload: string, sigHeader: string, secret: string): Promise<boolean> {
  const parts = sigHeader.split(',').reduce<Record<string, string>>((acc, part) => {
    const [key, value] = part.split('=')
    if (key && value) acc[key] = value
    return acc
  }, {})

  const timestamp = parts.t
  const signatures = Object.entries(parts)
    .filter(([key]) => key === 'v1')
    .map(([, value]) => value)

  if (!timestamp || !signatures.length) return false

  const signedPayload = `${timestamp}.${payload}`
  const keyData = new TextEncoder().encode(secret)
  const messageData = new TextEncoder().encode(signedPayload)

  const key = await crypto.subtle.importKey('raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('HMAC', key, messageData)
  const expected = Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

  return signatures.some((candidate) => candidate === expected)
}

function stripeIntervalToCycle(interval: unknown): 'monthly' | 'yearly' {
  return String(interval || '') === 'year' ? 'yearly' : 'monthly'
}

function parseEpochSecondsToIso(value: unknown): string | null {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return null
  return new Date(parsed * 1000).toISOString()
}

function parseEpochSecondsToDate(value: unknown): string | null {
  const iso = parseEpochSecondsToIso(value)
  return iso ? iso.slice(0, 10) : null
}

function stripeEventCreatedAtIso(event: any): string | null {
  return parseEpochSecondsToIso(event?.created)
}

function stripeObjectId(data: any): string | null {
  const candidates = [
    data?.id,
    data?.payment_intent,
    data?.invoice,
    data?.subscription,
    data?.customer,
  ]
  for (const candidate of candidates) {
    const normalized = String(candidate || '').trim()
    if (normalized) return normalized
  }
  return null
}

function centsToDecimalAmount(amountCents: number): number {
  return Number((Math.max(0, amountCents) / 100).toFixed(2))
}

function normalizeCanonicalInvoiceStatus(status: unknown, fallback: 'pending' | 'paid' | 'failed' | 'void' = 'pending') {
  const normalized = String(status || '').trim().toLowerCase()
  if (normalized === 'paid') return 'paid'
  if (normalized === 'failed' || normalized === 'uncollectible') return 'failed'
  if (normalized === 'void' || normalized === 'voided') return 'void'
  if (normalized === 'draft') return 'draft'
  if (normalized === 'open' || normalized === 'pending') return 'pending'
  return fallback
}

function resolveStripeInvoicePaymentReference(invoice: any): string | null {
  const chargeId = String(invoice?.charge || '').trim()
  if (chargeId) return chargeId
  const paymentIntentId = String(invoice?.payment_intent || '').trim()
  if (paymentIntentId) return paymentIntentId
  const invoiceId = String(invoice?.id || '').trim()
  return invoiceId || null
}

async function claimStripeWebhookEvent(admin: any, event: any): Promise<{ claimed: boolean }> {
  const eventId = safeString(event?.id, 200)
  if (!eventId) throw new Error('Stripe webhook event is missing id')

  const now = new Date().toISOString()
  const stripeCreatedAt = stripeEventCreatedAtIso(event)
  const objectId = stripeObjectId(event?.data?.object)
  const insertPayload = {
    event_id: eventId,
    event_type: safeString(event?.type, 120) || 'unknown',
    stripe_created_at: stripeCreatedAt,
    object_id: objectId,
    status: 'processing',
    metadata: {
      livemode: Boolean(event?.livemode),
      object_id: objectId,
    },
    processed_at: null,
    last_error: null,
    created_at: now,
    updated_at: now,
  }

  const { error } = await (admin.from('stripe_webhook_event_ledger') as any).insert(insertPayload)
  if (!error) return { claimed: true }

  if (String((error as { code?: unknown } | null)?.code || '') === '23505') {
    const { data: existing } = await (admin.from('stripe_webhook_event_ledger') as any)
      .select('replay_count,status')
      .eq('event_id', eventId)
      .maybeSingle()

    const nextReplayCount = Number(existing?.replay_count ?? 0) + 1
    await (admin.from('stripe_webhook_event_ledger') as any)
      .update({
        replay_count: nextReplayCount,
        updated_at: now,
      })
      .eq('event_id', eventId)

    console.info('[stripe-webhook] replay ignored', {
      eventId,
      eventType: safeString(event?.type, 120),
      replayCount: nextReplayCount,
      currentStatus: safeString(existing?.status, 40) || 'processed',
    })
    return { claimed: false }
  }

  throw new Error((error as { message?: string } | null)?.message || 'Failed to claim Stripe webhook event')
}

async function finalizeStripeWebhookEvent(
  admin: any,
  eventId: string,
  patch: {
    status: 'processed' | 'ignored' | 'failed'
    processedAt?: string | null
    lastError?: string | null
    orgId?: string | null
    metadata?: Record<string, unknown>
  },
): Promise<void> {
  if (!eventId) return
  const now = new Date().toISOString()
  await (admin.from('stripe_webhook_event_ledger') as any)
    .update({
      status: patch.status,
      processed_at: patch.processedAt === undefined ? now : patch.processedAt,
      last_error: patch.lastError ?? null,
      org_id: patch.orgId ?? null,
      metadata: patch.metadata ?? undefined,
      updated_at: now,
    })
    .eq('event_id', eventId)
}

async function claimStripeBillingStateTransition(admin: any, orgId: string, event: any): Promise<boolean> {
  const normalizedOrgId = safeString(orgId, 120)
  if (!normalizedOrgId) return false

  const eventId = safeString(event?.id, 200)
  const eventType = safeString(event?.type, 120)
  const eventCreatedAt = stripeEventCreatedAtIso(event)
  if (!eventId || !eventType || !eventCreatedAt) return true

  const { data, error } = await (admin.rpc('claim_stripe_billing_state_cursor', {
    p_org_id: normalizedOrgId,
    p_event_id: eventId,
    p_event_type: eventType,
    p_event_created_at: eventCreatedAt,
  }) as any)

  if (error) {
    throw new Error(error.message || 'Failed to claim Stripe billing state cursor')
  }

  const claimed = Boolean(data)
  if (!claimed) {
    console.info('[stripe-webhook] stale state event ignored', {
      orgId: normalizedOrgId,
      eventId,
      eventType,
      eventCreatedAt,
    })
  }

  return claimed
}

async function loadCanonicalSubscriptionRecord(admin: any, orgId: string): Promise<{ id: string | null; user_id: string | null } | null> {
  if (!orgId) return null

  const { data } = await (admin.from('subscriptions') as any)
    .select('id,user_id')
    .eq('org_id', orgId)
    .maybeSingle()

  return data
    ? {
        id: safeString(data.id, 120) || null,
        user_id: safeString(data.user_id, 120) || null,
      }
    : null
}

async function upsertCanonicalInvoiceFromStripe(
  admin: any,
  org: {
    id: string
    owner_id: string | null
  } | null,
  invoice: any,
  overrideStatus?: 'draft' | 'pending' | 'paid' | 'failed' | 'void',
): Promise<{ id: string } | null> {
  if (!org?.id) {
    console.warn('[stripe-webhook] invoice ledger skipped: missing org mapping', {
      invoiceId: safeString(invoice?.id, 120),
      customerId: safeString(invoice?.customer, 120),
    })
    return null
  }

  const canonicalSubscription = await loadCanonicalSubscriptionRecord(admin, org.id)
  const amountCents = Number(invoice?.amount_paid ?? invoice?.amount_due ?? invoice?.total ?? 0)
  const invoiceId = safeString(invoice?.id, 120)
  const invoiceNumber = safeString(invoice?.number, 120) || `INV-${invoiceId || safeString(invoice?.created, 40)}`
  const status = overrideStatus ?? normalizeCanonicalInvoiceStatus(invoice?.status, 'pending')
  const paidAt = status === 'paid' ? parseEpochSecondsToIso(invoice?.status_transitions?.paid_at ?? invoice?.created) : null
  const linePeriod = Array.isArray(invoice?.lines?.data) ? invoice.lines.data[0]?.period : null

  const payload = {
    org_id: org.id,
    user_id: org.owner_id || canonicalSubscription?.user_id || null,
    subscription_id: canonicalSubscription?.id || null,
    invoice_num: invoiceNumber,
    amount: centsToDecimalAmount(amountCents),
    amount_cents: amountCents,
    currency: String(invoice?.currency || 'usd').toUpperCase(),
    status,
    issued_at: parseEpochSecondsToIso(invoice?.created) || new Date().toISOString(),
    paid_at: paidAt,
    payment_provider: 'stripe',
    provider_payment_id: invoiceId,
    description: safeString(invoice?.description, 500) || 'Stripe billing invoice',
    period_start: parseEpochSecondsToDate(linePeriod?.start ?? invoice?.period_start),
    period_end: parseEpochSecondsToDate(linePeriod?.end ?? invoice?.period_end),
    pdf_url: safeString(invoice?.invoice_pdf || invoice?.hosted_invoice_url, 1000) || null,
    updated_at: new Date().toISOString(),
  }

  const { data, error } = await (admin.from('invoices') as any)
    .upsert(payload, { onConflict: 'provider_payment_id' })
    .select('id')
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Failed to upsert canonical invoice')
  }

  return data?.id ? { id: safeString(data.id, 120) } : null
}

async function upsertCanonicalPaymentFromStripe(
  admin: any,
  org: {
    id: string
    owner_id: string | null
  } | null,
  invoice: any,
  invoiceRow: { id: string } | null,
  status: 'pending' | 'succeeded' | 'failed' | 'refunded',
): Promise<void> {
  if (!org?.id || !invoiceRow?.id) {
    console.warn('[stripe-webhook] payment ledger skipped: missing mapping', {
      invoiceId: safeString(invoice?.id, 120),
      customerId: safeString(invoice?.customer, 120),
      status,
    })
    return
  }

  const providerPaymentId = resolveStripeInvoicePaymentReference(invoice)
  if (!providerPaymentId) {
    console.warn('[stripe-webhook] payment ledger skipped: missing provider payment id', {
      invoiceId: safeString(invoice?.id, 120),
      orgId: org.id,
      status,
    })
    return
  }

  const amountCents =
    status === 'failed'
      ? Number(invoice?.amount_due ?? invoice?.amount_paid ?? invoice?.total ?? 0)
      : Number(invoice?.amount_paid ?? invoice?.amount_due ?? invoice?.total ?? 0)

  const payload = {
    org_id: org.id,
    user_id: org.owner_id || null,
    invoice_id: invoiceRow.id,
    amount: centsToDecimalAmount(amountCents),
    amount_cents: amountCents,
    provider: 'stripe',
    provider_payment_id: providerPaymentId,
    status,
    updated_at: new Date().toISOString(),
  }

  const { error } = await (admin.from('payments') as any)
    .upsert(payload, { onConflict: 'provider_payment_id' })

  if (error) {
    throw new Error(error.message || 'Failed to upsert canonical payment')
  }
}

function normalizePlanId(planId: string): string {
  return resolveCanonicalPlan(planId, 'nest')
}

function normalizeOrgStatus(status: string): string {
  const map: Record<string, string> = {
    active: 'active',
    trialing: 'active',
    past_due: 'past_due',
    canceled: 'canceled',
    cancelled: 'canceled',
    incomplete: 'past_due',
    incomplete_expired: 'canceled',
    unpaid: 'past_due',
    paused: 'active',
  }
  return map[status] ?? 'active'
}

function isCanceledBillingStatus(status: unknown): boolean {
  const normalized = normalizeOrgStatus(String(status || ''))
  return normalized === 'canceled' || normalized === 'cancelled'
}

function derivePlanFromLookupKey(lookupKey: string): string {
  if (lookupKey.includes('portfolio') || lookupKey.includes('scale')) return normalizePlanId('portfolio')
  if (lookupKey.includes('funded') || lookupKey.includes('pro') || lookupKey.includes('growth')) return normalizePlanId('funded')
  if (lookupKey.includes('ecosystem') || lookupKey.includes('enterprise')) return normalizePlanId('ecosystem')
  return normalizePlanId('nest')
}

function derivePlanFromPrice(price: any): string {
  if (!price) return 'nest'
  const rawMetadataPlanId = String(price?.metadata?.plan_id || '').trim()
  if (rawMetadataPlanId) return normalizePlanId(rawMetadataPlanId)
  if (price?.lookup_key) return normalizePlanId(derivePlanFromLookupKey(String(price.lookup_key)))
  const nickname = String(price?.nickname || price?.product?.name || '').toLowerCase()
  if (nickname.includes('portfolio') || nickname.includes('scale')) return normalizePlanId('portfolio')
  if (nickname.includes('funded') || nickname.includes('pro')) return normalizePlanId('funded')
  if (nickname.includes('ecosystem') || nickname.includes('enterprise')) return normalizePlanId('ecosystem')
  return normalizePlanId('nest')
}

async function findOrgByStripeCustomer(
  admin: any,
  customerId: string
): Promise<{
  id: string
  owner_id: string | null
  name: string | null
  slug: string | null
  plan_id: string | null
  plan_type: string | null
  billing_email: string | null
  stripe_subscription_id: string | null
  lifetime_access: boolean | null
  status: string | null
} | null> {
  const result = await maybeSingleWithOptionalPlanType<Record<string, unknown>>({
    tableName: 'saas_organizations',
    query: (includePlanType) =>
      (admin.from('saas_organizations') as any)
        .select(
          includePlanType
            ? 'id,owner_id,name,slug,plan_id,plan_type,billing_email,stripe_subscription_id,lifetime_access,status'
            : 'id,owner_id,name,slug,plan_id,billing_email,stripe_subscription_id,lifetime_access,status',
        )
        .eq('stripe_customer_id', customerId)
        .maybeSingle(),
  })

  return (withDerivedPlanType(result.data) as {
    id: string
    owner_id: string | null
    name: string | null
    slug: string | null
    plan_id: string | null
    plan_type: string | null
    billing_email: string | null
    stripe_subscription_id: string | null
    lifetime_access: boolean | null
    status: string | null
  } | null) ?? null
}

function planNameForPlanId(planId: unknown): string {
  return getPlanLabel(planId, 'nest')
}

async function workspaceIdsForOrg(admin: any, orgId: string): Promise<string[]> {
  const { data } = await (admin.from('saas_workspace_org_map') as any)
    .select('workspace_id')
    .eq('org_id', orgId)

  if (!Array.isArray(data)) return []
  return Array.from(
    new Set(
      data
        .map((row: Record<string, unknown>) => String(row.workspace_id || '').trim())
        .filter(Boolean),
    ),
  )
}

async function emitBillingLifecycleEvent(
  admin: any,
  params: {
    org: {
      id: string
      owner_id: string | null
      name: string | null
      slug: string | null
      plan_id: string | null
      billing_email: string | null
    }
    eventName: string
    payload: Record<string, unknown>
  },
): Promise<void> {
  const recipientId = String(params.org.owner_id || '').trim()
  if (!recipientId) return

  const workspaceIds = await workspaceIdsForOrg(admin, params.org.id)
  if (!workspaceIds.length) return

  const payload: Record<string, unknown> = {
    org_id: params.org.id,
    org_name: String(params.org.name || ''),
    org_slug: String(params.org.slug || ''),
    billing_email: String(params.org.billing_email || ''),
    ...params.payload,
  }

  if (!payload.plan_name && payload.plan_id) {
    payload.plan_name = planNameForPlanId(payload.plan_id)
  }

  await Promise.allSettled(
    workspaceIds.map((workspaceId) =>
      emitEvent(admin, params.eventName, recipientId, payload, {
        workspaceId,
        source: 'stripe-webhook',
        module: 'billing',
      }),
    ),
  )
}

async function logBillingWorkspaceActivity(
  admin: any,
  params: {
    orgId: string
    title: string
    action:
      | 'invoice_paid'
      | 'invoice_refunded'
      | 'invoice_failed'
      | 'subscription_started'
      | 'plan_changed'
      | 'subscription_canceled'
    meta?: Record<string, unknown>
  },
): Promise<void> {
  const workspaceIds = await workspaceIdsForOrg(admin, params.orgId)
  if (!workspaceIds.length) return

  const now = new Date().toISOString()
  const rows = workspaceIds.map((workspaceId) => ({
    workspace_id: workspaceId,
    user_id: null,
    category: 'billing',
    title: params.title,
    icon: '💳',
    meta: {
      type: 'billing_event',
      action: params.action,
      ...(params.meta ?? {}),
    },
    created_at: now,
  }))

  await (admin.from('workspace_activity_log') as any).insert(rows).catch(() => {
    // Best-effort logging only.
  })
}

async function syncSubscriptionToOrg(
  admin: any,
  orgId: string,
  subscription: any
): Promise<{
  planId: string
  planName: string
  billingCycle: 'monthly' | 'yearly'
  status: string
  nextBillingDate: string | null
  cancelAt: string | null
  cancelAtPeriodEnd: boolean
  amountCents: number
}> {
  const existingOrgLookup = await maybeSingleWithOptionalPlanType<Record<string, unknown>>({
    tableName: 'saas_organizations',
    query: (includePlanType) =>
      (admin.from('saas_organizations') as any)
        .select(
          includePlanType
            ? 'plan_id,plan_type,billing_cycle,lifetime_access'
            : 'plan_id,billing_cycle,lifetime_access',
        )
        .eq('id', orgId)
        .maybeSingle(),
  })
  const existingOrg = withDerivedPlanType(existingOrgLookup.data)

  if (
    resolvePlanType({
      plan_type: existingOrg?.plan_type,
      lifetime_access: existingOrg?.lifetime_access,
    }) === 'ltd'
  ) {
    const existingPlanId = String(existingOrg?.plan_id || 'funded').trim() || 'funded'
    return {
      planId: existingPlanId,
      planName: planNameForPlanId(existingPlanId),
      billingCycle:
        String(existingOrg?.billing_cycle || '').trim().toLowerCase() === 'monthly'
          ? 'monthly'
          : 'yearly',
      status: 'active',
      nextBillingDate: null,
      cancelAt: null,
      cancelAtPeriodEnd: false,
      amountCents: Number(subscription?.items?.data?.[0]?.price?.unit_amount ?? 0),
    }
  }

  const price = subscription?.items?.data?.[0]?.price
  const planId = derivePlanFromPrice(price)
  const cycle = stripeIntervalToCycle(price?.recurring?.interval)
  const status = normalizeOrgStatus(String(subscription?.status || 'active'))
  const amountCents = Number(price?.unit_amount ?? 0)
  const mrrCents = cycle === 'yearly' ? Math.round(amountCents / 12) : amountCents

  const periodStart = subscription?.current_period_start
    ? new Date(Number(subscription.current_period_start) * 1000).toISOString()
    : null
  const periodEnd = subscription?.current_period_end
    ? new Date(Number(subscription.current_period_end) * 1000).toISOString()
    : null
  const trialEnd = subscription?.trial_end
    ? new Date(Number(subscription.trial_end) * 1000).toISOString()
    : null

  const cancelAtPeriodEnd = subscription?.cancel_at_period_end === true
  const cancelAt = subscription?.cancel_at
    ? new Date(Number(subscription.cancel_at) * 1000).toISOString()
    : null

  const orgUpdate = stripPlanTypeIfUnsupported({
    plan_id: planId,
    plan_type: 'subscription',
    billing_cycle: cycle,
    status: cancelAtPeriodEnd ? 'active' : status,
    mrr_cents: mrrCents,
    plan_starts_at: periodStart,
    plan_ends_at: periodEnd,
    trial_ends_at: trialEnd,
    stripe_subscription_id: String(subscription.id),
    stripe_customer_id: String(subscription.customer),
    updated_at: new Date().toISOString(),
  }, existingOrgLookup.hasPlanType)

  await (admin.from('saas_organizations') as any)
    .update(orgUpdate)
    .eq('id', orgId)

  await (admin.from('subscriptions') as any)
    .upsert(
      {
        org_id: orgId,
        plan_id: planId,
        status: cancelAtPeriodEnd ? 'active' : status,
        billing_cycle: cycle,
        start_date: periodStart ?? new Date().toISOString(),
        renewal_date: periodEnd,
        next_billing_date: periodEnd,
        cancel_at_period_end: cancelAtPeriodEnd,
        cancelled_at: cancelAt,
        failure_count: status === 'past_due' ? 1 : 0,
        grace_period_ends_at:
          status === 'past_due'
            ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
            : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'org_id' }
    )

  await logBillingWorkspaceActivity(admin, {
    orgId,
    title: `Updated ${planId} billing`,
    action: 'plan_changed',
    meta: {
      planId,
      billingCycle: cycle,
      status,
      amountCents,
      stripeSubscriptionId: String(subscription?.id || ''),
    },
  })

  return {
    planId,
    planName: planNameForPlanId(planId),
    billingCycle: cycle,
    status,
    nextBillingDate: periodEnd,
    cancelAt,
    cancelAtPeriodEnd,
    amountCents,
  }
}

async function handlePaymentFailed(
  admin: any,
  invoice: any,
  options: { allowStateMutation?: boolean } = {},
): Promise<void> {
  const customerId = String(invoice?.customer || '')
  if (!customerId) return

  const org = await findOrgByStripeCustomer(admin, customerId)
  const invoiceRow = await upsertCanonicalInvoiceFromStripe(admin, org, invoice, 'failed')
  await upsertCanonicalPaymentFromStripe(admin, org, invoice, invoiceRow, 'failed')
  if (!org) return
  if (
    resolvePlanType({
      plan_type: org.plan_type,
      lifetime_access: org.lifetime_access,
    }) === 'ltd'
  ) {
    return
  }

  const allowStateMutation = options.allowStateMutation !== false && !isCanceledBillingStatus(org.status)
  if (!allowStateMutation) {
    return
  }

  const now = new Date()
  const gracePeriod = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const { data: existing } = await (admin.from('subscriptions') as any)
    .select('failure_count')
    .eq('org_id', org.id)
    .maybeSingle()

  const failureCount = Number(existing?.failure_count ?? 0) + 1

  await (admin.from('subscriptions') as any)
    .update({
      status: 'past_due',
      failure_count: failureCount,
      last_failed_at: now.toISOString(),
      grace_period_ends_at: gracePeriod.toISOString(),
      updated_at: now.toISOString(),
    })
    .eq('org_id', org.id)

  await (admin.from('saas_organizations') as any)
    .update({
      status: 'past_due',
      updated_at: now.toISOString(),
    })
    .eq('id', org.id)

  await logBillingWorkspaceActivity(admin, {
    orgId: org.id,
    title: 'Invoice payment failed',
    action: 'invoice_failed',
    meta: {
      invoiceId: String(invoice?.id || ''),
      amountCents: Number(invoice?.amount_due ?? invoice?.amount_paid ?? invoice?.total ?? 0),
      status: 'past_due',
    },
  })

  await emitBillingLifecycleEvent(admin, {
    org,
    eventName: 'payment_failed',
    payload: {
      plan_id: org.plan_id,
      plan_name: planNameForPlanId(org.plan_id),
      amount_cents: Number(invoice?.amount_due ?? invoice?.amount_paid ?? invoice?.total ?? 0),
      billing_date: parseEpochSecondsToIso(invoice?.created),
      invoice_id: String(invoice?.id || ''),
      invoice_link: String(invoice?.invoice_pdf || invoice?.hosted_invoice_url || ''),
      invoice_status: String(invoice?.status || 'failed'),
      status: 'past_due',
    },
  })
}

async function handlePaymentSucceeded(
  admin: any,
  invoice: any,
  options: {
    allowStateMutation?: boolean
    emitLifecycleEvent?: boolean
    calculateCommissions?: boolean
  } = {},
): Promise<void> {
  const customerId = String(invoice?.customer || '')
  if (!customerId) return

  const org = await findOrgByStripeCustomer(admin, customerId)
  const invoiceRow = await upsertCanonicalInvoiceFromStripe(admin, org, invoice, 'paid')
  await upsertCanonicalPaymentFromStripe(admin, org, invoice, invoiceRow, 'succeeded')
  if (!org) return
  if (
    resolvePlanType({
      plan_type: org.plan_type,
      lifetime_access: org.lifetime_access,
    }) === 'ltd'
  ) {
    return
  }

  const allowStateMutation = options.allowStateMutation !== false && !isCanceledBillingStatus(org.status)
  if (!allowStateMutation) {
    return
  }

  const now = new Date()

  await (admin.from('subscriptions') as any)
    .update({
      status: 'active',
      failure_count: 0,
      last_failed_at: null,
      grace_period_ends_at: null,
      updated_at: now.toISOString(),
    })
    .eq('org_id', org.id)
    .eq('status', 'past_due')

  await (admin.from('saas_organizations') as any)
    .update({
      status: 'active',
      updated_at: now.toISOString(),
    })
    .eq('id', org.id)
    .eq('status', 'past_due')

  await logBillingWorkspaceActivity(admin, {
    orgId: org.id,
    title: 'Invoice paid',
    action: 'invoice_paid',
    meta: {
      invoiceId: String(invoice?.id || ''),
      amountCents: Number(invoice?.amount_paid ?? invoice?.total ?? 0),
      status: 'active',
    },
  })

  if (options.calculateCommissions !== false) {
    await calculateAffiliateCommissions(admin, org.id, invoice)
  }

  if (options.emitLifecycleEvent !== false) {
    await emitBillingLifecycleEvent(admin, {
      org,
      eventName: 'payment_succeeded',
      payload: {
        plan_id: org.plan_id,
        plan_name: planNameForPlanId(org.plan_id),
        amount_cents: Number(invoice?.amount_paid ?? invoice?.total ?? 0),
        billing_date: parseEpochSecondsToIso(invoice?.created),
        invoice_id: String(invoice?.id || ''),
        invoice_link: String(invoice?.invoice_pdf || invoice?.hosted_invoice_url || ''),
        invoice_status: String(invoice?.status || 'paid'),
        status: 'active',
      },
    })
  }
}

async function handleInvoiceGenerated(admin: any, invoice: any): Promise<void> {
  const customerId = String(invoice?.customer || '')
  if (!customerId) return

  const org = await findOrgByStripeCustomer(admin, customerId)
  if (!org) return

  await emitBillingLifecycleEvent(admin, {
    org,
    eventName: 'invoice_generated',
    payload: {
      plan_id: org.plan_id,
      plan_name: planNameForPlanId(org.plan_id),
      amount_cents: Number(invoice?.amount_due ?? invoice?.total ?? 0),
      billing_date: parseEpochSecondsToIso(invoice?.created),
      next_billing_date: parseEpochSecondsToIso(invoice?.due_date),
      invoice_id: String(invoice?.id || ''),
      invoice_link: String(invoice?.invoice_pdf || invoice?.hosted_invoice_url || ''),
      invoice_status: String(invoice?.status || 'open'),
    },
  })
}

async function handleChargeRefunded(admin: any, charge: any): Promise<void> {
  const customerId = String(charge?.customer || '')
  if (!customerId) return

  const org = await findOrgByStripeCustomer(admin, customerId)
  if (!org) return

  const now = new Date().toISOString()
  const invoiceId = String(charge?.invoice || '')
  let invoicePayload = null
  if (invoiceId && STRIPE_SECRET_KEY) {
    try {
      invoicePayload = await stripeRequest(`/invoices/${encodeURIComponent(invoiceId)}`)
    } catch (error) {
      console.warn('[stripe-webhook] failed to load refunded invoice from Stripe', {
        invoiceId,
        chargeId: String(charge?.id || ''),
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  const syntheticInvoice = invoicePayload ?? {
    id: invoiceId,
    customer: charge?.customer,
    created: charge?.created,
    amount_paid: Number(charge?.amount || charge?.amount_refunded || 0),
    total: Number(charge?.amount || charge?.amount_refunded || 0),
    currency: charge?.currency,
    description: charge?.description,
    status: 'paid',
  }
  const invoiceRow = invoiceId
    ? await upsertCanonicalInvoiceFromStripe(admin, org, syntheticInvoice, 'paid')
    : null
  if (invoiceRow?.id) {
    const providerPaymentId = String(charge?.id || '').trim()
    if (providerPaymentId) {
      const { error } = await (admin.from('payments') as any)
        .upsert({
          org_id: org.id,
          user_id: org.owner_id || null,
          invoice_id: invoiceRow.id,
          amount: centsToDecimalAmount(Number(charge?.amount_refunded ?? 0)),
          amount_cents: Number(charge?.amount_refunded ?? 0),
          provider: 'stripe',
          provider_payment_id: providerPaymentId,
          status: 'refunded',
          updated_at: now,
        }, { onConflict: 'provider_payment_id' })

      if (error) {
        throw new Error(error.message || 'Failed to upsert refunded payment')
      }
    }
  }

  await logBillingWorkspaceActivity(admin, {
    orgId: org.id,
    title: 'Invoice refunded',
    action: 'invoice_refunded',
    meta: {
      invoiceId,
      chargeId: String(charge?.id || ''),
      amountCents: Number(charge?.amount_refunded ?? 0),
      status: 'refunded',
    },
  })
}

async function calculateAffiliateCommissions(
  admin: any,
  orgId: string,
  invoice: any
): Promise<void> {
  const { data: members } = await (admin.from('saas_memberships') as any)
    .select('user_id')
    .eq('org_id', orgId)
    .eq('status', 'active')

  if (!members || members.length === 0) return

  const userIds = members.map((member: any) => String(member.user_id)).filter(Boolean)

  const { data: pendingConversions } = await (admin.from('conversions') as any)
    .select('id,affiliate_id,user_id,subscription_id')
    .in('user_id', userIds)
    .eq('status', 'pending')

  if (!pendingConversions || pendingConversions.length === 0) return

  const amountCents = Number(invoice?.amount_paid ?? invoice?.total ?? 0)

  for (const conversion of pendingConversions) {
    const affiliateId = String(conversion.affiliate_id)

    const { data: affiliate } = await (admin.from('affiliates') as any)
      .select('payout_type,payout_value,status')
      .eq('id', affiliateId)
      .maybeSingle()

    if (!affiliate || affiliate.status !== 'active') continue

    let commissionCents = 0
    if (affiliate.payout_type === 'flat') {
      commissionCents = Math.round(Number(affiliate.payout_value) * 100)
    } else if (affiliate.payout_type === 'recurring_percent') {
      const pct = Number(affiliate.payout_value) / 100
      commissionCents = Math.round(amountCents * pct)
    }

    await (admin.from('conversions') as any)
      .update({
        status: 'approved',
        revenue_cents: amountCents,
        commission_cents: commissionCents,
        subscription_id: String(invoice?.subscription || conversion.subscription_id),
      })
      .eq('id', conversion.id)
  }
}

async function handleSubscriptionCancelled(admin: any, subscription: any): Promise<void> {
  const customerId = String(subscription?.customer || '')
  if (!customerId) return

  const appKind = String(subscription?.metadata?.app_kind || '')
  if (appKind === 'pro_subscription') {
    const now = new Date().toISOString()
    await (admin.from('user_entitlements') as any)
      .update({ has_pro: false, subscription_status: 'canceled', updated_at: now })
      .eq('stripe_customer_id', customerId)
      .catch(() => {
        // non-fatal
      })
  }

  const org = await findOrgByStripeCustomer(admin, customerId)
  if (!org) return
  if (
    resolvePlanType({
      plan_type: org.plan_type,
      lifetime_access: org.lifetime_access,
    }) === 'ltd'
  ) {
    return
  }

  const now = new Date().toISOString()

  await (admin.from('saas_organizations') as any)
    .update({ status: 'canceled', updated_at: now })
    .eq('id', org.id)

  await (admin.from('subscriptions') as any)
    .update({ status: 'canceled', cancelled_at: now, updated_at: now })
    .eq('org_id', org.id)

  await logBillingWorkspaceActivity(admin, {
    orgId: org.id,
    title: 'Canceled subscription',
    action: 'subscription_canceled',
    meta: {
      stripeSubscriptionId: String(subscription?.id || ''),
      status: 'canceled',
    },
  })

  await emitBillingLifecycleEvent(admin, {
    org,
    eventName: 'subscription_canceled',
    payload: {
      plan_id: org.plan_id,
      plan_name: planNameForPlanId(org.plan_id),
      status: 'canceled',
      canceled_at: now,
      stripe_subscription_id: String(subscription?.id || ''),
    },
  })
}

async function grantEntitlement(
  admin: any,
  email: string,
  patch: {
    user_id?: string | null
    has_playbook?: boolean
    has_templates?: boolean
    has_pro?: boolean
    lifetime_member?: boolean
    lifetime_granted_at?: string | null
    plan_type?: string
    subscription_status?: string
    stripe_subscription_id?: string
    stripe_customer_id?: string
  }
): Promise<void> {
  if (!email) return
  const now = new Date().toISOString()

  const { data: existing } = await (admin.from('user_entitlements') as any)
    .select('id,user_id,has_playbook,has_templates,has_pro,lifetime_member,lifetime_granted_at,plan_type')
    .eq('email', email.toLowerCase())
    .maybeSingle()

  const updates: Record<string, unknown> = {
    email: email.toLowerCase(),
    user_id: safeString(patch.user_id, 120) || existing?.user_id || null,
    has_playbook: patch.has_playbook !== undefined ? patch.has_playbook : (existing?.has_playbook ?? false),
    has_templates: patch.has_templates !== undefined ? patch.has_templates : (existing?.has_templates ?? false),
    has_pro: patch.has_pro !== undefined ? patch.has_pro : (existing?.has_pro ?? false),
    lifetime_member: patch.lifetime_member !== undefined ? patch.lifetime_member : (existing?.lifetime_member ?? false),
    lifetime_granted_at:
      patch.lifetime_granted_at !== undefined
        ? patch.lifetime_granted_at
        : (existing?.lifetime_granted_at ?? null),
    updated_at: now,
  }
  if (patch.plan_type) updates.plan_type = patch.plan_type
  if (patch.subscription_status) updates.subscription_status = patch.subscription_status
  if (patch.stripe_subscription_id) updates.stripe_subscription_id = patch.stripe_subscription_id
  if (patch.stripe_customer_id) updates.stripe_customer_id = patch.stripe_customer_id

  if (existing?.id) {
    await (admin.from('user_entitlements') as any).update(updates).eq('id', existing.id)
  } else {
    await (admin.from('user_entitlements') as any).insert({
      ...updates,
      plan_type: patch.plan_type ?? 'trial',
      subscription_status: patch.subscription_status ?? 'none',
      created_at: now,
    })
  }
}

type MarketplaceProductGrantRow = {
  id: string
  slug: string
  product_type: 'template' | 'playbook' | 'bundle'
  entitlement_key: string | null
  bundle_items: string[] | null
}

function safeString(input: unknown, max = 500): string {
  return String(input ?? '').trim().slice(0, max)
}

function safeEmail(input: unknown): string {
  return safeString(input, 240).toLowerCase()
}

function textArray(input: unknown): string[] {
  if (!Array.isArray(input)) return []
  return input.map((value) => safeString(value, 200)).filter(Boolean)
}

async function loadMarketplaceProduct(
  admin: any,
  slug: string,
): Promise<MarketplaceProductGrantRow | null> {
  const { data, error } = await (admin.from('playbook_products') as any)
    .select('id,slug,product_type,entitlement_key,bundle_items')
    .eq('slug', slug)
    .maybeSingle()

  if (error || !data) return null
  return {
    ...(data as MarketplaceProductGrantRow),
    product_type:
      safeString((data as MarketplaceProductGrantRow).product_type, 20) === 'template'
        ? 'template'
        : safeString((data as MarketplaceProductGrantRow).product_type, 20) === 'bundle'
          ? 'bundle'
          : 'playbook',
    entitlement_key: safeString((data as MarketplaceProductGrantRow).entitlement_key, 200) || null,
    bundle_items: textArray((data as MarketplaceProductGrantRow).bundle_items),
  }
}

function entitlementKeyForProduct(product: MarketplaceProductGrantRow): string {
  if (safeString(product.entitlement_key, 200)) return safeString(product.entitlement_key, 200)
  return `${product.product_type}:${product.slug}`
}

function legacyEntitlementPatchForProduct(product: MarketplaceProductGrantRow): {
  has_playbook?: boolean
  has_templates?: boolean
} {
  if (product.product_type === 'template' || product.product_type === 'bundle') {
    return { has_templates: true }
  }
  return { has_playbook: true }
}

async function grantMarketplaceEntitlements(
  admin: any,
  params: {
    email: string
    product: MarketplaceProductGrantRow
    sourceOrderId?: string | null
    sourceProductSlug?: string | null
    stripeCustomerId?: string | null
  },
): Promise<void> {
  const normalizedEmail = safeEmail(params.email)
  if (!normalizedEmail) return

  const now = new Date().toISOString()
  const keys = [entitlementKeyForProduct(params.product)]
  if (params.product.product_type === 'bundle') {
    keys.push(...textArray(params.product.bundle_items))
  }

  for (const entitlementKey of Array.from(new Set(keys))) {
    const [, productSlug] = entitlementKey.split(':')
    await (admin.from('marketplace_entitlements') as any).upsert(
      {
        email: normalizedEmail,
        product_slug: safeString(productSlug || params.product.slug, 120),
        entitlement_key: entitlementKey,
        access_mode: entitlementKey === entitlementKeyForProduct(params.product) ? 'purchase' : 'bundle',
        source_order_id: safeString(params.sourceOrderId, 120) || null,
        source_product_slug: safeString(params.sourceProductSlug || params.product.slug, 120) || null,
        metadata: {
          stripe_customer_id: safeString(params.stripeCustomerId, 200) || null,
        },
        updated_at: now,
      },
      { onConflict: 'email,entitlement_key' },
    )
  }
}

function isLifetimeCheckoutSession(session: any): boolean {
  return (
    safeString(session?.metadata?.playbook_slug, 120) === 'lifetime-deal' ||
    safeString(session?.metadata?.plan, 80).toLowerCase() === 'lifetime' ||
    safeString(session?.metadata?.offer, 80).toLowerCase() === 'ltd'
  )
}

async function resolveLifetimeOrgIds(
  admin: any,
  params: {
    orgId?: string | null
    userId?: string | null
    email?: string | null
    stripeCustomerId?: string | null
  },
): Promise<string[]> {
  const ids = new Set<string>()
  const normalizedOrgId = safeString(params.orgId, 120)
  const normalizedUserId = safeString(params.userId, 120)
  const normalizedEmail = safeEmail(params.email)
  const normalizedCustomerId = safeString(params.stripeCustomerId, 200)

  if (normalizedOrgId) ids.add(normalizedOrgId)

  if (normalizedCustomerId) {
    const org = await findOrgByStripeCustomer(admin, normalizedCustomerId)
    if (org?.id) ids.add(String(org.id))
  }

  if (normalizedUserId) {
    const { data: ownedOrgs } = await (admin.from('saas_organizations') as any)
      .select('id')
      .eq('owner_id', normalizedUserId)

    for (const row of ownedOrgs ?? []) {
      const id = safeString(row?.id, 120)
      if (id) ids.add(id)
    }

    const { data: memberships } = await (admin.from('saas_memberships') as any)
      .select('org_id,role')
      .eq('user_id', normalizedUserId)
      .eq('status', 'active')

    const membershipOrgIds = (memberships ?? [])
      .map((row: Record<string, unknown>) => safeString(row?.org_id, 120))
      .filter(Boolean)

    if (membershipOrgIds.length === 1) {
      ids.add(membershipOrgIds[0])
    }
  }

  if (normalizedEmail) {
    const { data: billingEmailOrgs } = await (admin.from('saas_organizations') as any)
      .select('id')
      .eq('billing_email', normalizedEmail)

    for (const row of billingEmailOrgs ?? []) {
      const id = safeString(row?.id, 120)
      if (id) ids.add(id)
    }
  }

  return Array.from(ids)
}

async function grantLifetimeAccessToOrg(
  admin: any,
  params: {
    orgId: string
    userId?: string | null
    email?: string | null
    stripeCustomerId?: string | null
    grantedAt: string
  },
): Promise<void> {
  const normalizedOrgId = safeString(params.orgId, 120)
  if (!normalizedOrgId) return

  const { data: org } = await (admin.from('saas_organizations') as any)
    .select('id,plan_id,plan_type,status,billing_cycle,billing_email,stripe_customer_id,stripe_subscription_id,lifetime_access,lifetime_granted_at')
    .eq('id', normalizedOrgId)
    .maybeSingle()

  if (!org?.id) return

  const billingCycle =
    safeString(org.billing_cycle, 20).toLowerCase() === 'monthly'
      ? 'monthly'
      : 'yearly'
  const normalizedEmail = safeEmail(params.email) || safeEmail(org.billing_email) || null

  await (admin.from('saas_organizations') as any)
    .update({
      plan_id: 'funded',
      plan_type: 'ltd',
      status: 'active',
      billing_cycle: billingCycle,
      billing_email: normalizedEmail,
      stripe_customer_id: safeString(params.stripeCustomerId, 200) || safeString(org.stripe_customer_id, 200) || null,
      lifetime_access: true,
      lifetime_granted_at: org.lifetime_granted_at || params.grantedAt,
      trial_ends_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', normalizedOrgId)
}

function isBillingPodLifetimeCheckoutSession(session: any): boolean {
  return safeString(session?.metadata?.billing_product, 80).toLowerCase() === 'ltd'
}

async function handleBillingPodLifetimeCheckoutCompleted(admin: any, session: any): Promise<void> {
  const normalizedOrgId = safeString(session?.metadata?.org_id, 120)
  if (!normalizedOrgId) {
    throw new Error('billing_product=ltd checkout session is missing org_id metadata')
  }

  const orgLookup = await maybeSingleWithOptionalPlanType<Record<string, unknown>>({
    tableName: 'saas_organizations',
    query: (includePlanType) =>
      (admin.from('saas_organizations') as any)
        .select(
          includePlanType
            ? 'id,billing_cycle,stripe_customer_id,lifetime_granted_at,plan_type'
            : 'id,billing_cycle,stripe_customer_id,lifetime_granted_at',
        )
        .eq('id', normalizedOrgId)
        .maybeSingle(),
  })
  const org = orgLookup.data

  if (orgLookup.error) {
    throw new Error((orgLookup.error as { message?: string } | null)?.message || 'Failed to load organization for LTD checkout')
  }
  if (!org?.id) {
    throw new Error(`Organization not found for LTD checkout: ${normalizedOrgId}`)
  }

  const now = new Date().toISOString()
  const billingCycle =
    safeString(org.billing_cycle, 20).toLowerCase() === 'monthly'
      ? 'monthly'
      : 'yearly'
  const stripeCustomerId = safeString(session?.customer, 200) || safeString(org.stripe_customer_id, 200) || null

  const orgUpdate = stripPlanTypeIfUnsupported({
    plan_id: 'funded',
    plan_type: 'ltd',
    status: 'active',
    billing_cycle: billingCycle,
    stripe_customer_id: stripeCustomerId,
    lifetime_access: true,
    lifetime_granted_at: org.lifetime_granted_at || now,
    trial_ends_at: null,
    updated_at: now,
  }, orgLookup.hasPlanType)

  const { error: updateError } = await (admin.from('saas_organizations') as any)
    .update(orgUpdate)
    .eq('id', normalizedOrgId)

  if (updateError) {
    throw new Error(updateError.message || 'Failed to update organization for LTD checkout')
  }
}

async function grantLifetimeAccess(
  admin: any,
  params: {
    email: string
    userId?: string | null
    orgId?: string | null
    stripeCustomerId?: string | null
    grantedAt: string
  },
): Promise<void> {
  const normalizedEmail = safeEmail(params.email)
  if (!normalizedEmail) return

  await grantEntitlement(admin, normalizedEmail, {
    user_id: safeString(params.userId, 120) || null,
    lifetime_member: true,
    lifetime_granted_at: params.grantedAt,
    plan_type: 'ltd',
    subscription_status: 'active',
    stripe_customer_id: safeString(params.stripeCustomerId, 200) || undefined,
  })

  const orgIds = await resolveLifetimeOrgIds(admin, {
    orgId: params.orgId,
    userId: params.userId,
    email: normalizedEmail,
    stripeCustomerId: params.stripeCustomerId,
  })

  await Promise.allSettled(
    orgIds.map((orgId) =>
      grantLifetimeAccessToOrg(admin, {
        orgId,
        userId: params.userId,
        email: normalizedEmail,
        stripeCustomerId: params.stripeCustomerId,
        grantedAt: params.grantedAt,
      }),
    ),
  )
}

async function handlePlaybookCheckoutCompleted(admin: any, session: any): Promise<void> {
  const orderId = String(session?.metadata?.playbook_order_id || session?.client_reference_id || '').trim()
  if (!orderId) return

  const customerEmail = String(session?.customer_details?.email || '').trim().toLowerCase()
  const customerId = String(session?.customer || '').trim()
  const paymentIntentId = String(session?.payment_intent || '').trim()
  const appKind = String(session?.metadata?.app_kind || '').trim()
  const playbookSlug = String(session?.metadata?.playbook_slug || '').trim()
  const metadataUserId = safeString(session?.metadata?.user_id, 120)
  const metadataOrgId = safeString(session?.metadata?.org_id, 120)
  const lifetimeCheckout = isLifetimeCheckoutSession(session)
  const now = new Date().toISOString()

  await (admin.from('playbook_orders') as any)
    .update({
      status: 'paid',
      email: customerEmail || undefined,
      stripe_checkout_session_id: String(session?.id || '').trim() || undefined,
      stripe_customer_id: customerId || undefined,
      stripe_payment_intent_id: paymentIntentId || undefined,
      purchased_at: now,
      updated_at: now,
    })
    .eq('id', orderId)

  if (customerEmail) {
    const product = playbookSlug ? await loadMarketplaceProduct(admin, playbookSlug) : null
    const patch: Parameters<typeof grantEntitlement>[2] = {
      user_id: metadataUserId || null,
      stripe_customer_id: customerId || undefined,
    }

    if (appKind === 'marketplace_order_with_pro' || appKind === 'playbook_order_with_pro') {
      Object.assign(patch, product ? legacyEntitlementPatchForProduct(product) : {})
      patch.has_pro = true
      patch.plan_type = 'subscription'
      patch.subscription_status = 'active'
      if (session?.subscription) patch.stripe_subscription_id = String(session.subscription)
    } else if (appKind === 'pro_subscription') {
      patch.has_pro = true
      patch.plan_type = 'subscription'
      patch.subscription_status = 'active'
      if (session?.subscription) patch.stripe_subscription_id = String(session.subscription)
    } else {
      Object.assign(patch, product ? legacyEntitlementPatchForProduct(product) : {})
    }
    if (lifetimeCheckout) {
      patch.lifetime_member = true
      patch.lifetime_granted_at = now
      patch.plan_type = 'ltd'
      patch.subscription_status = 'active'
    }

    if (product) {
      await grantMarketplaceEntitlements(admin, {
        email: customerEmail,
        product,
        sourceOrderId: orderId,
        sourceProductSlug: product.slug,
        stripeCustomerId: customerId || null,
      }).catch((error) => console.error('grantMarketplaceEntitlements error:', error))
    }
    await grantEntitlement(admin, customerEmail, patch).catch((error) =>
      console.error('grantEntitlement error:', error)
    )
    if (lifetimeCheckout) {
      await grantLifetimeAccess(admin, {
        email: customerEmail,
        userId: metadataUserId || null,
        orgId: metadataOrgId || null,
        stripeCustomerId: customerId || null,
        grantedAt: now,
      }).catch((error) => console.error('grantLifetimeAccess error:', error))
    }

    // Identify the buyer in Customer.io, send the welcome email immediately,
    // and record the canonical purchase lifecycle event.
    const nameParts = String(session?.customer_details?.name || '').trim().split(' ')
    const firstName = nameParts[0] || ''
    const source = String(session?.metadata?.source || 'playbook_checkout')
    const purchaseDate = new Date().toISOString()
    const plan = playbookSlug || 'founder-funding-playbook-2026'
    const customerIoPayload = {
      email: customerEmail,
      first_name: firstName,
      plan,
      purchase_date: purchaseDate,
      source,
      stripe_session_id: String(session?.id || ''),
      stripe_customer_id: customerId,
      payment_intent_id: paymentIntentId,
      app_kind: appKind,
    }

    await identifyUser({
      id: customerEmail,
      email: customerEmail,
      name: String(session?.customer_details?.name || '').trim() || undefined,
      createdAt: purchaseDate,
      attributes: {
        first_name: firstName,
        plan,
        plan_name: plan,
        purchase_date: purchaseDate,
        source,
        tag: 'playbook-buyer',
        unsubscribed: false,
      },
    }).catch((err) => console.error('customerio identify error:', err))

    const welcomeTemplateId = String(Deno.env.get('CUSTOMERIO_TMPL_PLAYBOOK_WELCOME') || '').trim()
    if (welcomeTemplateId) {
      await sendTransactionalEmail(welcomeTemplateId, customerEmail, {
        ...customerIoPayload,
        messageCategory: 'strictly_transactional',
      })
        .catch((err) => console.error('customerio welcome email error:', err))
    }

    await trackEvent('purchase_completed', customerEmail, customerIoPayload)
      .catch((err) => console.error('customerio track error:', err))
  }
}

async function handlePlaybookCheckoutExpired(admin: any, session: any): Promise<void> {
  const sessionId = String(session?.id || '').trim()
  const orderId = String(session?.metadata?.playbook_order_id || session?.client_reference_id || '').trim()
  const now = new Date().toISOString()
  if (!sessionId && !orderId) return

  let query = (admin.from('playbook_orders') as any)
    .update({
      status: 'expired',
      updated_at: now,
    })

  if (orderId) query = query.eq('id', orderId)
  else query = query.eq('stripe_checkout_session_id', sessionId)

  await query
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse({ error: 'Server misconfigured' }, 500)
  }

  const payload = await req.text()
  const signatureHeader = req.headers.get('stripe-signature') ?? ''

  if (STRIPE_WEBHOOK_SECRET) {
    const valid = await verifyStripeSignature(payload, signatureHeader, STRIPE_WEBHOOK_SECRET)
    if (!valid) {
      return jsonResponse({ error: 'Invalid signature' }, 400)
    }
  }

  let event: any
  try {
    event = JSON.parse(payload)
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, 400)
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  const eventType: string = event?.type ?? ''
  const data = event?.data?.object ?? {}
  const eventId = safeString(event?.id, 200)

  try {
    const eventClaim = await claimStripeWebhookEvent(admin, event)
    if (!eventClaim.claimed) {
      return jsonResponse({ received: true, type: eventType, replayed: true })
    }

    let finalizedStatus: 'processed' | 'ignored' = 'processed'
    let finalizedOrgId: string | null = null
    let finalizedMetadata: Record<string, unknown> | undefined

    switch (eventType) {
      case 'customer.subscription.created': {
        const customerId = String(data?.customer || '')
        const org = await findOrgByStripeCustomer(admin, customerId)
        finalizedOrgId = org?.id || null
        if (org) {
          const allowStateMutation = await claimStripeBillingStateTransition(admin, org.id, event)
          if (!allowStateMutation) {
            finalizedStatus = 'ignored'
            finalizedMetadata = { reason: 'stale_state_event', orgId: org.id }
            break
          }
          const syncResult = await syncSubscriptionToOrg(admin, org.id, data)
          await emitBillingLifecycleEvent(admin, {
            org,
            eventName: 'subscription_created',
            payload: {
              plan_id: syncResult.planId,
              plan_name: syncResult.planName,
              billing_cycle: syncResult.billingCycle,
              status: syncResult.status,
              next_billing_date: syncResult.nextBillingDate,
              amount_cents: syncResult.amountCents,
              stripe_subscription_id: String(data?.id || ''),
            },
          })
        } else {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'missing_org_mapping', customerId }
        }
        break
      }

      case 'customer.subscription.updated': {
        const customerId = String(data?.customer || '')
        const org = await findOrgByStripeCustomer(admin, customerId)
        finalizedOrgId = org?.id || null
        if (org) {
          const allowStateMutation = await claimStripeBillingStateTransition(admin, org.id, event)
          if (!allowStateMutation) {
            finalizedStatus = 'ignored'
            finalizedMetadata = { reason: 'stale_state_event', orgId: org.id }
            break
          }
          const syncResult = await syncSubscriptionToOrg(admin, org.id, data)
          await emitBillingLifecycleEvent(admin, {
            org,
            eventName: 'subscription_updated',
            payload: {
              plan_id: syncResult.planId,
              plan_name: syncResult.planName,
              billing_cycle: syncResult.billingCycle,
              status: syncResult.status,
              next_billing_date: syncResult.nextBillingDate,
              cancel_at: syncResult.cancelAt,
              cancel_at_period_end: syncResult.cancelAtPeriodEnd,
              amount_cents: syncResult.amountCents,
              stripe_subscription_id: String(data?.id || ''),
            },
          })
        } else {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'missing_org_mapping', customerId }
        }
        break
      }

      case 'customer.subscription.deleted': {
        const customerId = String(data?.customer || '')
        const org = await findOrgByStripeCustomer(admin, customerId)
        finalizedOrgId = org?.id || null
        if (!org) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'missing_org_mapping', customerId }
          break
        }
        const allowStateMutation = await claimStripeBillingStateTransition(admin, org.id, event)
        if (!allowStateMutation) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'stale_state_event', orgId: org.id }
          break
        }
        await handleSubscriptionCancelled(admin, data)
        break
      }

      case 'invoice.finalized': {
        await handleInvoiceGenerated(admin, data)
        break
      }

      case 'invoice.payment_failed': {
        const customerId = String(data?.customer || '')
        const org = customerId ? await findOrgByStripeCustomer(admin, customerId) : null
        finalizedOrgId = org?.id || null
        const allowStateMutation = org
          ? await claimStripeBillingStateTransition(admin, org.id, event)
          : false
        if (!org) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'missing_org_mapping', customerId }
        } else if (!allowStateMutation) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'stale_state_event', orgId: org.id }
        }
        await handlePaymentFailed(admin, data, { allowStateMutation })
        break
      }

      case 'invoice.payment_succeeded': {
        const customerId = String(data?.customer || '')
        const org = customerId ? await findOrgByStripeCustomer(admin, customerId) : null
        finalizedOrgId = org?.id || null
        const allowStateMutation = org
          ? await claimStripeBillingStateTransition(admin, org.id, event)
          : false
        if (!org) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'missing_org_mapping', customerId }
        } else if (!allowStateMutation) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'stale_state_event', orgId: org.id }
        }
        const subscriptionId = String(data?.subscription || '')
        if (allowStateMutation && org && subscriptionId && STRIPE_SECRET_KEY) {
          try {
            const subscription = await stripeRequest(`/subscriptions/${subscriptionId}`)
            await syncSubscriptionToOrg(admin, org.id, subscription)
          } catch {
            /* non-fatal, commission sync still matters */
          }
        }
        await handlePaymentSucceeded(admin, data, {
          allowStateMutation,
          emitLifecycleEvent: allowStateMutation,
          calculateCommissions: allowStateMutation,
        })
        break
      }

      case 'invoice.paid': {
        const customerId = String(data?.customer || '')
        const org = customerId ? await findOrgByStripeCustomer(admin, customerId) : null
        finalizedOrgId = org?.id || null
        const allowStateMutation = org
          ? await claimStripeBillingStateTransition(admin, org.id, event)
          : false
        if (!org) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'missing_org_mapping', customerId }
        } else if (!allowStateMutation) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'stale_state_event', orgId: org.id }
        }
        const subscriptionId = String(data?.subscription || '')
        if (allowStateMutation && org && subscriptionId && STRIPE_SECRET_KEY) {
          try {
            const subscription = await stripeRequest(`/subscriptions/${subscriptionId}`)
            await syncSubscriptionToOrg(admin, org.id, subscription)
          } catch {
            /* non-fatal */
          }
        }
        await handlePaymentSucceeded(admin, data, {
          allowStateMutation,
          emitLifecycleEvent: false,
          calculateCommissions: false,
        })
        break
      }

      case 'charge.refunded': {
        const customerId = String(data?.customer || '')
        const org = customerId ? await findOrgByStripeCustomer(admin, customerId) : null
        finalizedOrgId = org?.id || null
        if (!org) {
          finalizedStatus = 'ignored'
          finalizedMetadata = { reason: 'missing_org_mapping', customerId }
        }
        await handleChargeRefunded(admin, data)
        break
      }

      case 'checkout.session.completed': {
        const appKind = String(data?.metadata?.app_kind || '').trim()
        const sessionMode = String(data?.mode || '').trim()

        if (isBillingPodLifetimeCheckoutSession(data)) {
          await handleBillingPodLifetimeCheckoutCompleted(admin, data)
          break
        }

        if (
          appKind === 'playbook_order' ||
          appKind === 'marketplace_order' ||
          appKind === 'playbook_order_with_pro' ||
          appKind === 'marketplace_order_with_pro' ||
          appKind === 'pro_subscription' ||
          sessionMode === 'payment'
        ) {
          await handlePlaybookCheckoutCompleted(admin, data)

          if (sessionMode === 'subscription' && !isLifetimeCheckoutSession(data)) {
            const subscriptionId = String(data?.subscription || '')
            const customerId = String(data?.customer || '')
            if (subscriptionId && STRIPE_SECRET_KEY) {
              try {
                const subscription = await stripeRequest(`/subscriptions/${subscriptionId}`)
                const org = await findOrgByStripeCustomer(admin, customerId)
                finalizedOrgId = org?.id || finalizedOrgId
                if (org) {
                  const allowStateMutation = await claimStripeBillingStateTransition(admin, org.id, event)
                  if (allowStateMutation) {
                    await syncSubscriptionToOrg(admin, org.id, subscription)
                  } else {
                    finalizedStatus = 'ignored'
                    finalizedMetadata = { reason: 'stale_state_event', orgId: org.id }
                  }
                }
              } catch {
                // non-fatal
              }
            }
          }
          break
        }

        const subscriptionId = String(data?.subscription || '')
        const customerId = String(data?.customer || '')
        if (subscriptionId && STRIPE_SECRET_KEY) {
          try {
            const subscription = await stripeRequest(`/subscriptions/${subscriptionId}`)
            const org = await findOrgByStripeCustomer(admin, customerId)
            finalizedOrgId = org?.id || finalizedOrgId
            if (org) {
              const allowStateMutation = await claimStripeBillingStateTransition(admin, org.id, event)
              if (allowStateMutation) {
                await syncSubscriptionToOrg(admin, org.id, subscription)
              } else {
                finalizedStatus = 'ignored'
                finalizedMetadata = { reason: 'stale_state_event', orgId: org.id }
              }
            }
          } catch {
            /* non-fatal */
          }
        }
        break
      }

      case 'checkout.session.expired': {
        await handlePlaybookCheckoutExpired(admin, data)
        break
      }

      default:
        break
    }

    await finalizeStripeWebhookEvent(admin, eventId, {
      status: finalizedStatus,
      orgId: finalizedOrgId,
      metadata: finalizedMetadata,
    })
    return jsonResponse({ received: true, type: eventType })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`stripe-webhook error [${eventType}]:`, message)
    if (eventId) {
      await finalizeStripeWebhookEvent(admin, eventId, {
        status: 'failed',
        lastError: message,
      }).catch(() => {
        // Preserve the original webhook failure response.
      })
    }
    return jsonResponse({ error: message }, 500)
  }
})
