import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { buildCorsHeaders, requireUserOrServiceRole, requireWorkspaceAccess } from '../_shared/edge-auth.ts'
import { hasAccessPermission, resolveUserAccess, type AccessScope } from '../_shared/user-access.ts'
import { emitEvent } from '../_shared/event-bus.ts'
import {
  centsFromMoney,
  isRecord,
  normalizeShopDomain,
  persistCommerceOrderDocument,
  toInteger,
  toRecordArray,
  toText,
  type JsonRecord,
} from '../_shared/commerce.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SHOPIFY_API_VERSION = Deno.env.get('SHOPIFY_STOREFRONT_API_VERSION') ?? '2025-10'
const SHOPIFY_ENV_DOMAIN = Deno.env.get('SHOPIFY_STORE_DOMAIN') ?? ''
const SHOPIFY_ENV_STOREFRONT_TOKEN = Deno.env.get('SHOPIFY_STOREFRONT_API_TOKEN') ?? ''
const PRINTFUL_BASE_URL = Deno.env.get('PRINTFUL_API_BASE_URL') ?? 'https://api.printful.com'
const PRINTFUL_ENV_API_KEY = Deno.env.get('PRINTFUL_API_KEY') ?? ''

type CommerceAction =
  | 'list_products'
  | 'get_product'
  | 'create_checkout'
  | 'get_checkout_recovery'
  | 'track_store_event'
  | 'list_collections'
  | 'list_orders'
  | 'get_order_status'
  | 'cancel_order'
  | 'get_analytics'
  | 'sync_printful_products'
  | 'create_printful_order'
  | 'get_printful_order_status'
  | 'get_reseller_profile'
  | 'save_reseller_profile'

type ShopifyConfig = {
  shopDomain: string
  storefrontToken: string
  apiVersion: string
}

type PrintfulConfig = {
  apiKey: string
  storeId: string | null
  storeType: string | null
}

type StoreEventName = 'product_viewed' | 'product_added_to_cart' | 'checkout_abandoned'

const CHECKOUT_ABANDONED_AFTER_MS = 45 * 60 * 1000

function jsonResponse(corsHeaders: Record<string, string>, status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function monthKeyForUsage(date = new Date()): string {
  return date.toISOString().slice(0, 7) + '-01'
}

function settledOrderStatus(status: string): boolean {
  return ['paid', 'fulfilled', 'partially_fulfilled'].includes(status)
}

function terminalCheckoutStatus(status: string): boolean {
  return ['converted', 'expired', 'cancelled', 'abandoned'].includes(status)
}

function terminalOrderStatus(status: string): boolean {
  return ['paid', 'fulfilled', 'partially_fulfilled', 'cancelled', 'refunded', 'error'].includes(status)
}

function claimLimitForAccess(access: AccessScope): number | null {
  if (access.plan === 'ecosystem') return null
  if (access.plan === 'funded' || access.plan === 'portfolio') return 5
  return 3
}

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return Array.from(
    new Set(
      value
        .map((entry) => toText(entry, '', 80).toLowerCase())
        .filter(Boolean),
    ),
  )
}

function hasTag(tags: string[], variants: string[]): boolean {
  return variants.some((candidate) => tags.includes(candidate))
}

function inferCategory(title: string, tags: string[]): string {
  if (hasTag(tags, ['hoodie', 'hoodies'])) return 'Hoodie'
  if (hasTag(tags, ['hat', 'cap', 'beanie'])) return 'Hat'
  if (hasTag(tags, ['tee', 't-shirt', 'shirt'])) return 'T-shirt'

  const normalizedTitle = title.toLowerCase()
  if (normalizedTitle.includes('hoodie')) return 'Hoodie'
  if (normalizedTitle.includes('hat') || normalizedTitle.includes('cap') || normalizedTitle.includes('beanie')) return 'Hat'
  return 'T-shirt'
}

function resolveProductAccess(tags: string[], access: AccessScope, usage: { used: number; limit: number | null }) {
  const claimEligible = hasTag(tags, ['claim-eligible', 'claimable', 'reward-drop'])
  const premiumOnly = hasTag(tags, ['premium-only', 'exclusive-drop', 'funded-only'])
  const portfolioOnly = hasTag(tags, ['portfolio-only'])
  const ecosystemOnly = hasTag(tags, ['ecosystem-only', 'white-label-only'])

  let canCheckout = true
  let lockedReason: string | null = null

  if (ecosystemOnly && access.plan !== 'ecosystem' && !hasAccessPermission(access, 'custom_branding')) {
    canCheckout = false
    lockedReason = 'Requires the Ecosystem plan.'
  } else if (portfolioOnly && !['portfolio', 'ecosystem'].includes(access.plan)) {
    canCheckout = false
    lockedReason = 'Requires the Portfolio plan.'
  } else if (premiumOnly && access.plan === 'nest') {
    canCheckout = false
    lockedReason = 'Upgrade to Funded for premium drops.'
  }

  const canClaimWithCredits = claimEligible && (usage.limit === null || usage.used < usage.limit)
  const claimLockedReason =
    claimEligible && !canClaimWithCredits
      ? 'Monthly claim credits used. Continue with payment or upgrade for more monthly claims.'
      : null

  return {
    canCheckout,
    lockedReason,
    claimEligible,
    canClaimWithCredits,
    claimLockedReason,
    featured: hasTag(tags, ['featured', 'drop-featured', 'launch-drop']),
    premiumOnly,
    portfolioOnly,
    ecosystemOnly,
  }
}

function ageMs(value: unknown): number | null {
  const raw = toText(value, '', 120)
  if (!raw) return null
  const timestamp = new Date(raw).getTime()
  if (!Number.isFinite(timestamp) || Number.isNaN(timestamp)) return null
  return Math.max(0, Date.now() - timestamp)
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
      source: 'commerce_hub',
      module: 'commerce',
      actor_user_id: actorUserId,
    })
  } catch {
    // Avoid failing checkout for logging issues.
  }
}

async function dispatchLifecycleEvent(
  admin: any,
  params: {
    workspaceId: string
    userId: string | null
    eventName: string
    plan: string | null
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
        plan: params.plan,
        ...params.payload,
      },
      {
        workspaceId: params.workspaceId,
        source: 'commerce_hub',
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

async function getIntegrationRow(
  admin: any,
  workspaceId: string,
  providerName: string,
): Promise<JsonRecord | null> {
  const { data, error } = await (admin.from('workspace_integrations') as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('provider_name', providerName)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return isRecord(data) ? data : null
}

async function getShopifyConfig(
  admin: any,
  workspaceId: string,
): Promise<ShopifyConfig> {
  const row = await getIntegrationRow(admin, workspaceId, 'shopify')
  const config = isRecord(row?.config) ? row.config : {}

  const shopDomain =
    normalizeShopDomain(row?.connected_account) ||
    normalizeShopDomain(config.shop_domain) ||
    normalizeShopDomain(SHOPIFY_ENV_DOMAIN)
  const storefrontToken =
    toText(row?.api_key_encrypted, '', 4000) ||
    toText(row?.access_token, '', 4000) ||
    toText(SHOPIFY_ENV_STOREFRONT_TOKEN, '', 4000)
  const apiVersion = toText(config.api_version, SHOPIFY_API_VERSION, 20) || SHOPIFY_API_VERSION

  if (!shopDomain || !storefrontToken) {
    throw new Error('Shopify integration is not configured for this workspace.')
  }

  return { shopDomain, storefrontToken, apiVersion }
}

async function getPrintfulConfig(
  admin: any,
  workspaceId: string,
): Promise<PrintfulConfig> {
  const row = await getIntegrationRow(admin, workspaceId, 'printful')
  const config = isRecord(row?.config) ? row.config : {}
  const apiKey =
    toText(row?.api_key_encrypted, '', 4000) ||
    toText(row?.access_token, '', 4000) ||
    toText(PRINTFUL_ENV_API_KEY, '', 4000)
  const storeId = toText(config.store_id, '', 120) || toText(row?.connected_account, '', 120) || null
  const storeType = toText(config.store_type, '', 80) || null

  if (!apiKey) {
    throw new Error('Printful integration is not configured for this workspace.')
  }

  return { apiKey, storeId, storeType }
}

async function shopifyStorefrontRequest<T>(
  config: ShopifyConfig,
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  const response = await fetch(
    `https://${config.shopDomain}/api/${config.apiVersion}/graphql.json`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': config.storefrontToken,
      },
      body: JSON.stringify({ query, variables }),
    },
  )

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = isRecord(payload) ? toText(payload.message, '', 500) : ''
    throw new Error(message || `Shopify Storefront API request failed (${response.status})`)
  }

  if (Array.isArray((payload as { errors?: unknown }).errors) && (payload as { errors: unknown[] }).errors.length > 0) {
    const firstError = (payload as { errors: Array<{ message?: string }> }).errors[0]
    throw new Error(toText(firstError?.message, 'Shopify GraphQL request failed', 500))
  }

  return ((payload as { data?: T }).data ?? {}) as T
}

async function printfulRequest<T>(
  config: PrintfulConfig,
  method: 'GET' | 'POST',
  path: string,
  body?: Record<string, unknown>,
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiKey}`,
    'Content-Type': 'application/json',
  }

  if (config.storeId) {
    headers['X-PF-Store-Id'] = config.storeId
  }

  const response = await fetch(`${PRINTFUL_BASE_URL.replace(/\/+$/, '')}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const result = isRecord(payload) && isRecord(payload.result) ? payload.result : {}
    const message =
      toText((payload as JsonRecord).error, '', 500) ||
      toText(result.reason, '', 500) ||
      `Printful request failed (${response.status})`
    throw new Error(message)
  }

  return payload as T
}

function mapProductVariant(node: JsonRecord): JsonRecord {
  const price = isRecord(node.price) ? node.price : {}
  const compareAtPrice = isRecord(node.compareAtPrice) ? node.compareAtPrice : {}
  const image = isRecord(node.image) ? node.image : {}
  const options = Array.isArray(node.selectedOptions)
    ? (node.selectedOptions as Array<{ name?: string; value?: string }>).map((entry) => ({
        name: toText(entry?.name, '', 80),
        value: toText(entry?.value, '', 120),
      }))
    : []

  return {
    id: toText(node.id, '', 200),
    title: toText(node.title, 'Default title', 200),
    availableForSale: Boolean(node.availableForSale),
    quantityAvailable: typeof node.quantityAvailable === 'number' ? node.quantityAvailable : null,
    priceAmount: toText(price.amount, '0', 40),
    priceCurrency: toText(price.currencyCode, 'USD', 12) || 'USD',
    compareAtAmount: toText(compareAtPrice.amount, '', 40) || null,
    options,
    imageUrl: toText(image.url, '', 1000) || null,
    imageAlt: toText(image.altText, '', 200) || null,
  }
}

function mapProductNode(node: JsonRecord): JsonRecord {
  const tags = normalizeTags(node.tags)
  const title = toText(node.title, 'Founder Product', 200)
  const priceRange = isRecord(node.priceRange) ? node.priceRange : {}
  const minVariantPrice = isRecord(priceRange.minVariantPrice) ? priceRange.minVariantPrice : {}
  const maxVariantPrice = isRecord(priceRange.maxVariantPrice) ? priceRange.maxVariantPrice : {}
  const featuredImage = isRecord(node.featuredImage) ? node.featuredImage : {}

  const images = Array.isArray((node.images as JsonRecord | undefined)?.edges)
    ? ((node.images as { edges: Array<{ node?: JsonRecord }> }).edges ?? [])
        .map((edge) => (isRecord(edge?.node) ? edge.node : null))
        .filter((image): image is JsonRecord => Boolean(image))
        .map((image) => ({
          url: toText(image.url, '', 1000),
          alt: toText(image.altText, '', 200) || null,
        }))
        .filter((image) => image.url)
    : []

  const collections = Array.isArray((node.collections as JsonRecord | undefined)?.edges)
    ? ((node.collections as { edges: Array<{ node?: JsonRecord }> }).edges ?? [])
        .map((edge) => (isRecord(edge?.node) ? edge.node : null))
        .filter((collection): collection is JsonRecord => Boolean(collection))
        .map((collection) => ({
          id: toText(collection.id, '', 200),
          title: toText(collection.title, 'Collection', 160),
          handle: toText(collection.handle, '', 160),
        }))
    : []

  const variants = Array.isArray((node.variants as JsonRecord | undefined)?.edges)
    ? ((node.variants as { edges: Array<{ node?: JsonRecord }> }).edges ?? [])
        .map((edge) => (isRecord(edge?.node) ? edge.node : null))
        .filter((variant): variant is JsonRecord => Boolean(variant))
        .map(mapProductVariant)
    : []

  return {
    id: toText(node.id, '', 200),
    handle: toText(node.handle, '', 160),
    title,
    description: toText(node.description, '', 4000),
    category: inferCategory(title, tags),
    featured: hasTag(tags, ['featured', 'drop-featured', 'launch-drop']),
    tags,
    onlineStoreUrl: toText(node.onlineStoreUrl, '', 1000) || null,
    featuredImageUrl: toText(featuredImage.url, '', 1000) || images[0]?.url || null,
    featuredImageAlt: toText(featuredImage.altText, '', 200) || images[0]?.alt || null,
    images,
    collections,
    variants,
    priceRange: {
      minAmount: toText(minVariantPrice.amount, '0', 40),
      maxAmount: toText(maxVariantPrice.amount, '0', 40),
      currency: toText(minVariantPrice.currencyCode, 'USD', 12) || 'USD',
    },
  }
}

function mapCollectionNode(node: JsonRecord): JsonRecord {
  const image = isRecord(node.image) ? node.image : {}
  const productEdges = Array.isArray((node.products as JsonRecord | undefined)?.edges)
    ? (node.products as { edges: Array<{ node?: JsonRecord }> }).edges
    : []

  return {
    id: toText(node.id, '', 200),
    title: toText(node.title, 'Collection', 160),
    handle: toText(node.handle, '', 160),
    description: toText(node.description, '', 1200),
    imageUrl: toText(image.url, '', 1000) || null,
    imageAlt: toText(image.altText, '', 200) || null,
    productCount: productEdges.length,
  }
}

async function fetchProducts(config: ShopifyConfig): Promise<JsonRecord[]> {
  const data = await shopifyStorefrontRequest<{
    products?: { edges?: Array<{ node?: JsonRecord }> }
  }>(
    config,
    `
      query CommerceProducts($first: Int!) {
        products(first: $first, sortKey: UPDATED_AT) {
          edges {
            node {
              id
              title
              handle
              description
              tags
              onlineStoreUrl
              featuredImage {
                url
                altText
              }
              images(first: 6) {
                edges {
                  node {
                    url
                    altText
                  }
                }
              }
              collections(first: 6) {
                edges {
                  node {
                    id
                    title
                    handle
                  }
                }
              }
              variants(first: 25) {
                edges {
                  node {
                    id
                    title
                    availableForSale
                    selectedOptions {
                      name
                      value
                    }
                    price {
                      amount
                      currencyCode
                    }
                    compareAtPrice {
                      amount
                      currencyCode
                    }
                    image {
                      url
                      altText
                    }
                  }
                }
              }
              priceRange {
                minVariantPrice {
                  amount
                  currencyCode
                }
                maxVariantPrice {
                  amount
                  currencyCode
                }
              }
            }
          }
        }
      }
    `,
    { first: 48 },
  )

  return ((data.products?.edges ?? [])
    .map((edge) => (isRecord(edge?.node) ? edge.node : null))
    .filter((node): node is JsonRecord => Boolean(node))
    .map(mapProductNode))
}

async function fetchProductById(config: ShopifyConfig, productId: string): Promise<JsonRecord | null> {
  const data = await shopifyStorefrontRequest<{
    node?: JsonRecord | null
  }>(
    config,
    `
      query CommerceProduct($id: ID!) {
        node(id: $id) {
          ... on Product {
            id
            title
            handle
            description
            tags
            onlineStoreUrl
            featuredImage {
              url
              altText
            }
            images(first: 6) {
              edges {
                node {
                  url
                  altText
                }
              }
            }
            collections(first: 6) {
              edges {
                node {
                  id
                  title
                  handle
                }
              }
            }
            variants(first: 25) {
              edges {
                node {
                  id
                  title
                  availableForSale
                  selectedOptions {
                    name
                    value
                  }
                  price {
                    amount
                    currencyCode
                  }
                  compareAtPrice {
                    amount
                    currencyCode
                  }
                  image {
                    url
                    altText
                  }
                }
              }
            }
            priceRange {
              minVariantPrice {
                amount
                currencyCode
              }
              maxVariantPrice {
                amount
                currencyCode
              }
            }
          }
        }
      }
    `,
    { id: productId },
  )

  return isRecord(data.node) ? mapProductNode(data.node) : null
}

async function fetchCollections(config: ShopifyConfig): Promise<JsonRecord[]> {
  const data = await shopifyStorefrontRequest<{
    collections?: { edges?: Array<{ node?: JsonRecord }> }
  }>(
    config,
    `
      query CommerceCollections($first: Int!) {
        collections(first: $first, sortKey: UPDATED_AT) {
          edges {
            node {
              id
              title
              handle
              description
              image {
                url
                altText
              }
              products(first: 1) {
                edges {
                  node {
                    id
                  }
                }
              }
            }
          }
        }
      }
    `,
    { first: 24 },
  )

  return ((data.collections?.edges ?? [])
    .map((edge) => (isRecord(edge?.node) ? edge.node : null))
    .filter((node): node is JsonRecord => Boolean(node))
    .map(mapCollectionNode))
}

async function getClaimUsage(
  admin: any,
  workspaceId: string,
  userId: string | null,
  access: AccessScope,
): Promise<JsonRecord> {
  const limit = claimLimitForAccess(access)
  const month = monthKeyForUsage()

  if (!userId) {
    return {
      month,
      used: 0,
      limit,
      remaining: limit,
      unlimited: limit === null,
    }
  }

  const { data, error } = await (admin.from('user_rewards_usage') as any)
    .select('claims_used')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .eq('month', month)
    .maybeSingle()

  if (error) throw new Error(error.message)

  const used = toInteger(data?.claims_used, 0)
  return {
    month,
    used,
    limit,
    remaining: limit === null ? null : Math.max(0, limit - used),
    unlimited: limit === null,
  }
}

async function resolveAffiliateReferral(
  admin: any,
  workspaceId: string,
  referralCode: string,
): Promise<{ affiliateId: string | null; referralId: string | null; referralCode: string | null }> {
  const normalizedCode = toText(referralCode, '', 120).toLowerCase()
  if (!normalizedCode) {
    return { affiliateId: null, referralId: null, referralCode: null }
  }

  const affiliateRes = await (admin.from('affiliates') as any)
    .select('id,status')
    .eq('workspace_id', workspaceId)
    .eq('referral_code', normalizedCode)
    .maybeSingle()

  if (affiliateRes.error) throw new Error(affiliateRes.error.message)
  if (!affiliateRes.data || toText(affiliateRes.data.status).toLowerCase() !== 'active') {
    return { affiliateId: null, referralId: null, referralCode: null }
  }

  const affiliateId = toText(affiliateRes.data.id, '', 120)
  const referralRes = await (admin.from('referrals') as any)
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('affiliate_id', affiliateId)
    .eq('referral_code', normalizedCode)
    .order('clicked_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (referralRes.error) throw new Error(referralRes.error.message)

  return {
    affiliateId,
    referralId: toText(referralRes.data?.id, '', 120) || null,
    referralCode: normalizedCode,
  }
}

function findVariant(product: JsonRecord, variantId: string): JsonRecord | null {
  const variants = Array.isArray(product.variants) ? product.variants : []
  return (variants.find((variant) => isRecord(variant) && toText(variant.id, '', 200) === variantId) as JsonRecord | undefined) ?? null
}

function checkoutScopeFilter(query: any, access: AccessScope, userId: string | null) {
  if (access.role === 'admin') {
    return query
  }
  if (userId) {
    return query.eq('user_id', userId)
  }
  return query.eq('id', '00000000-0000-0000-0000-000000000000')
}

function cartLinesFromResponse(cart: JsonRecord): JsonRecord[] {
  const edges = Array.isArray((cart.lines as JsonRecord | undefined)?.edges)
    ? (cart.lines as { edges: Array<{ node?: JsonRecord }> }).edges
    : []

  return edges
    .map((edge) => (isRecord(edge?.node) ? edge.node : null))
    .filter((node): node is JsonRecord => Boolean(node))
    .map((line) => {
      const merchandise = isRecord(line.merchandise) ? line.merchandise : {}
      const product = isRecord(merchandise.product) ? merchandise.product : {}
      const cost = isRecord(line.cost) ? line.cost : {}
      const amountPerQuantity = isRecord(cost.amountPerQuantity) ? cost.amountPerQuantity : {}
      const totalAmount = isRecord(cost.totalAmount) ? cost.totalAmount : {}
      const image = isRecord(merchandise.image) ? merchandise.image : {}

      return {
        productId: toText(product.id, '', 200),
        variantId: toText(merchandise.id, '', 200),
        title: toText(product.title, 'Product', 160),
        variantTitle: toText(merchandise.title, 'Default title', 160),
        quantity: Math.max(1, toInteger(line.quantity, 1)),
        amountCents: centsFromMoney(amountPerQuantity.amount),
        totalAmountCents: centsFromMoney(totalAmount.amount),
        currency: toText(totalAmount.currencyCode, 'USD', 12) || 'USD',
        imageUrl: toText(image.url, '', 1000) || null,
      }
    })
}

async function persistPendingOrder(
  admin: any,
  params: {
    workspaceId: string
    userId: string | null
    checkoutSessionId: string
    shopifyCartId: string
    checkoutUrl: string
    affiliateId: string | null
    referralId: string | null
    amountCents: number
    currency: string
    productId: string | null
    customerEmail: string | null
    lineItems: JsonRecord[]
    metadata?: Record<string, unknown>
  },
): Promise<JsonRecord> {
  const orderPayload = {
    workspace_id: params.workspaceId,
    user_id: params.userId,
    checkout_session_id: params.checkoutSessionId,
    shopify_cart_id: params.shopifyCartId,
    product_id: params.productId,
    amount: params.amountCents,
    currency: params.currency,
    status: 'checkout_created',
    affiliate_id: params.affiliateId,
    referral_id: params.referralId,
    checkout_url: params.checkoutUrl,
    customer_email: params.customerEmail,
    line_items: params.lineItems,
  }

  let existingOrder: JsonRecord | null = null
  const existingBySessionRes = await (admin.from('commerce_orders') as any)
    .select('*')
    .eq('workspace_id', params.workspaceId)
    .eq('checkout_session_id', params.checkoutSessionId)
    .order('updated_at', { ascending: false })
    .limit(5)

  if (existingBySessionRes.error) {
    throw new Error(existingBySessionRes.error.message)
  }
  existingOrder = toRecordArray(existingBySessionRes.data)[0] ?? null

  if (!existingOrder && params.shopifyCartId) {
    const existingByCartRes = await (admin.from('commerce_orders') as any)
      .select('*')
      .eq('workspace_id', params.workspaceId)
      .eq('shopify_cart_id', params.shopifyCartId)
      .order('updated_at', { ascending: false })
      .limit(5)

    if (existingByCartRes.error) {
      throw new Error(existingByCartRes.error.message)
    }
    existingOrder = toRecordArray(existingByCartRes.data)[0] ?? null
  }

  const nextMetadata = {
    ...(isRecord(existingOrder?.metadata) ? existingOrder.metadata : {}),
    ...(params.metadata ?? {}),
  }

  let data: JsonRecord | null = null
  let error: { message?: string } | null = null

  if (existingOrder?.id) {
    const updateRes = await (admin.from('commerce_orders') as any)
      .update({
        ...orderPayload,
        metadata: nextMetadata,
      })
      .eq('id', existingOrder.id)
      .select('*')
      .single()
    data = isRecord(updateRes.data) ? updateRes.data : null
    error = updateRes.error
  } else {
    const insertRes = await (admin.from('commerce_orders') as any)
      .insert({
        ...orderPayload,
        metadata: nextMetadata,
      })
      .select('*')
      .single()
    data = isRecord(insertRes.data) ? insertRes.data : null
    error = insertRes.error
  }

  if (error || !data) {
    throw new Error(error?.message ?? 'Unable to create pending commerce order')
  }

  const vaultDocumentId = await persistCommerceOrderDocument(admin, {
    id: String(data.id),
    workspaceId: params.workspaceId,
    status: toText(data.status, 'checkout_created'),
    amount: toInteger(data.amount, 0),
    currency: toText(data.currency, params.currency),
    customerEmail: toText(data.customer_email, '', 200) || null,
    checkoutUrl: toText(data.checkout_url, '', 1000) || null,
    fulfillmentStatus: toText(data.fulfillment_status, '', 120) || null,
    productId: toText(data.product_id, '', 200) || null,
    shopifyOrderId: toText(data.shopify_order_id, '', 200) || null,
    printfulOrderId: toText(data.printful_order_id, '', 200) || null,
    affiliateId: toText(data.affiliate_id, '', 120) || null,
    createdAt: toText(data.created_at, '', 120) || null,
    updatedAt: toText(data.updated_at, '', 120) || null,
    lineItems: params.lineItems,
  })

  await (admin.from('commerce_orders') as any)
    .update({ vault_document_id: vaultDocumentId })
    .eq('id', data.id)

  return { ...data, vault_document_id: vaultDocumentId }
}

function mapOrderRow(row: JsonRecord): JsonRecord {
  return {
    id: toText(row.id, '', 120),
    userId: toText(row.user_id, '', 120) || null,
    checkoutSessionId: toText(row.checkout_session_id, '', 120) || null,
    shopifyCartId: toText(row.shopify_cart_id, '', 200) || null,
    productId: toText(row.product_id, '', 200) || null,
    amountCents: toInteger(row.amount, 0),
    currency: toText(row.currency, 'USD', 12) || 'USD',
    status: toText(row.status, 'draft', 120),
    affiliateId: toText(row.affiliate_id, '', 120) || null,
    referralId: toText(row.referral_id, '', 120) || null,
    shopifyOrderId: toText(row.shopify_order_id, '', 200) || null,
    printfulOrderId: toText(row.printful_order_id, '', 200) || null,
    fulfillmentStatus: toText(row.fulfillment_status, '', 120) || null,
    checkoutUrl: toText(row.checkout_url, '', 1000) || null,
    customerEmail: toText(row.customer_email, '', 200) || null,
    lineItems: toRecordArray(row.line_items),
    metadata: isRecord(row.metadata) ? row.metadata : {},
    createdAt: toText(row.created_at, '', 120) || null,
    updatedAt: toText(row.updated_at, '', 120) || null,
    vaultDocumentId: toText(row.vault_document_id, '', 120) || null,
  }
}

function orderDedupKey(row: JsonRecord): string {
  const shopifyOrderId = toText(row.shopify_order_id, '', 200)
  if (shopifyOrderId) return `shopify:${shopifyOrderId}`
  const checkoutSessionId = toText(row.checkout_session_id, '', 120)
  if (checkoutSessionId) return `checkout:${checkoutSessionId}`
  const shopifyCartId = toText(row.shopify_cart_id, '', 200)
  if (shopifyCartId) return `cart:${shopifyCartId}`
  return `id:${toText(row.id, '', 120)}`
}

function orderDedupScore(row: JsonRecord): number {
  const status = toText(row.status, 'draft', 120)
  let score = 0

  if (toText(row.shopify_order_id, '', 200)) score += 100
  if (settledOrderStatus(status)) score += 90
  if (status === 'refunded' || status === 'cancelled') score += 80
  if (toText(row.printful_order_id, '', 200)) score += 20
  if (toText(row.checkout_session_id, '', 120)) score += 10

  return score
}

function selectPreferredOrderRecord(current: JsonRecord, candidate: JsonRecord): JsonRecord {
  const currentScore = orderDedupScore(current)
  const candidateScore = orderDedupScore(candidate)
  if (candidateScore !== currentScore) {
    return candidateScore > currentScore ? candidate : current
  }

  const currentUpdated = new Date(toText(current.updated_at, toText(current.created_at, '', 120), 120) || 0).getTime()
  const candidateUpdated = new Date(toText(candidate.updated_at, toText(candidate.created_at, '', 120), 120) || 0).getTime()
  return candidateUpdated >= currentUpdated ? candidate : current
}

function dedupeOrderRows(rows: JsonRecord[]): JsonRecord[] {
  const deduped = new Map<string, JsonRecord>()

  for (const row of rows) {
    const key = orderDedupKey(row)
    const existing = deduped.get(key)
    deduped.set(key, existing ? selectPreferredOrderRecord(existing, row) : row)
  }

  return [...deduped.values()].sort((left, right) => {
    const leftCreated = new Date(toText(left.created_at, '', 120) || 0).getTime()
    const rightCreated = new Date(toText(right.created_at, '', 120) || 0).getTime()
    return rightCreated - leftCreated
  })
}

function mapCheckoutSessionRow(row: JsonRecord): JsonRecord {
  return {
    id: toText(row.id, '', 120),
    clientCheckoutId: toText(row.client_checkout_id, '', 120) || null,
    status: toText(row.status, 'pending', 120),
    shopifyCartId: toText(row.shopify_cart_id, '', 200) || null,
    checkoutUrl: toText(row.shopify_checkout_url, '', 1000) || null,
    claimUnits: toInteger(row.claim_units, 0),
    affiliateId: toText(row.affiliate_id, '', 120) || null,
    referralId: toText(row.referral_id, '', 120) || null,
    referralCode: toText(row.referral_code, '', 120) || null,
    lineItems: toRecordArray(row.line_items),
    metadata: isRecord(row.metadata) ? row.metadata : {},
    createdAt: toText(row.created_at, '', 120) || null,
    updatedAt: toText(row.updated_at, '', 120) || null,
    lastRecoveredAt: toText(row.last_recovered_at, '', 120) || null,
  }
}

async function loadRecoveryOrder(
  admin: any,
  workspaceId: string,
  userId: string | null,
  access: AccessScope,
  checkoutSessionId: string | null,
  shopifyCartId: string | null,
): Promise<JsonRecord | null> {
  if (checkoutSessionId) {
    const bySessionRes = await checkoutScopeFilter(
      (admin.from('commerce_orders') as any)
        .select('*')
        .eq('workspace_id', workspaceId)
        .eq('checkout_session_id', checkoutSessionId)
        .order('updated_at', { ascending: false })
        .limit(10),
      access,
      userId,
    )

    if (bySessionRes.error) throw new Error(bySessionRes.error.message)
    const rows = dedupeOrderRows(toRecordArray(bySessionRes.data))
    if (rows[0]) return rows[0]
  }

  if (shopifyCartId) {
    const byCartRes = await checkoutScopeFilter(
      (admin.from('commerce_orders') as any)
        .select('*')
        .eq('workspace_id', workspaceId)
        .eq('shopify_cart_id', shopifyCartId)
        .order('updated_at', { ascending: false })
        .limit(10),
      access,
      userId,
    )

    if (byCartRes.error) throw new Error(byCartRes.error.message)
    const rows = dedupeOrderRows(toRecordArray(byCartRes.data))
    if (rows[0]) return rows[0]
  }

  return null
}

async function loadCheckoutRecovery(
  admin: any,
  workspaceId: string,
  userId: string | null,
  access: AccessScope,
  params: { checkoutSessionId?: string | null; clientCheckoutId?: string | null },
): Promise<JsonRecord> {
  const checkoutSessionId = toText(params.checkoutSessionId, '', 120) || null
  const clientCheckoutId = toText(params.clientCheckoutId, '', 120) || null

  if (!checkoutSessionId && !clientCheckoutId) {
    return {
      checkoutSession: null,
      order: null,
      canResume: false,
      isTerminal: false,
      stale: false,
    }
  }

  let sessionQuery = (admin.from('commerce_checkout_sessions') as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(1)

  if (checkoutSessionId) {
    sessionQuery = sessionQuery.eq('id', checkoutSessionId)
  } else {
    sessionQuery = sessionQuery.eq('client_checkout_id', clientCheckoutId)
  }

  const sessionRes = await checkoutScopeFilter(sessionQuery, access, userId).maybeSingle()
  if (sessionRes.error) throw new Error(sessionRes.error.message)

  const sessionRow = isRecord(sessionRes.data) ? sessionRes.data : null
  if (!sessionRow) {
    return {
      checkoutSession: null,
      order: null,
      canResume: false,
      isTerminal: false,
      stale: false,
    }
  }

  await (admin.from('commerce_checkout_sessions') as any)
    .update({ last_recovered_at: new Date().toISOString() })
    .eq('id', sessionRow.id)
    .eq('workspace_id', workspaceId)

  const orderRow = await loadRecoveryOrder(
    admin,
    workspaceId,
    userId,
    access,
    toText(sessionRow.id, '', 120) || null,
    toText(sessionRow.shopify_cart_id, '', 200) || null,
  )

  const mappedOrder = orderRow ? mapOrderRow(orderRow) : null
  const sessionStatus = toText(sessionRow.status, 'pending', 120)
  const orderStatus = toText(mappedOrder?.status, '', 120)
  const stale = !terminalCheckoutStatus(sessionStatus)
    && !terminalOrderStatus(orderStatus)
    && (ageMs(sessionRow.created_at) ?? 0) >= CHECKOUT_ABANDONED_AFTER_MS

  return {
    checkoutSession: mapCheckoutSessionRow(sessionRow),
    order: mappedOrder,
    canResume: Boolean(
      toText(sessionRow.shopify_checkout_url, '', 1000)
      && !terminalCheckoutStatus(sessionStatus)
      && !terminalOrderStatus(orderStatus),
    ),
    isTerminal: Boolean(terminalCheckoutStatus(sessionStatus) || terminalOrderStatus(orderStatus)),
    stale,
  }
}

async function listOrders(
  admin: any,
  workspaceId: string,
  userId: string | null,
  access: AccessScope,
): Promise<JsonRecord[]> {
  const baseQuery = (admin.from('commerce_orders') as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(100)

  const scopedQuery = checkoutScopeFilter(baseQuery, access, userId)
  const { data, error } = await scopedQuery

  if (error) throw new Error(error.message)
  return dedupeOrderRows(toRecordArray(data)).map(mapOrderRow)
}

async function getAnalytics(
  admin: any,
  workspaceId: string,
  userId: string | null,
  access: AccessScope,
): Promise<JsonRecord> {
  const orders = await listOrders(admin, workspaceId, userId, access)

  const checkoutSessionsQuery = checkoutScopeFilter(
    (admin.from('commerce_checkout_sessions') as any)
      .select('id,status,created_at')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(1000),
    access,
    userId,
  )
  const conversionsQuery = checkoutScopeFilter(
    (admin.from('conversions') as any)
      .select('affiliate_id, revenue_cents, commission_cents, status')
      .eq('workspace_id', workspaceId)
      .limit(500),
    access,
    userId,
  )
  const lifecycleQuery = checkoutScopeFilter(
    (admin.from('messaging_events') as any)
      .select('event_name, created_at')
      .eq('workspace_id', workspaceId)
      .in('event_name', ['product_viewed', 'product_added_to_cart', 'checkout_started', 'checkout_abandoned', 'purchase_completed', 'order_fulfilled'])
      .gte('created_at', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(2000),
    access,
    userId,
  )

  const [checkoutSessionsRes, conversionsRes, lifecycleRes] = await Promise.all([checkoutSessionsQuery, conversionsQuery, lifecycleQuery])

  if (checkoutSessionsRes.error) throw new Error(checkoutSessionsRes.error.message)
  if (conversionsRes.error) throw new Error(conversionsRes.error.message)
  if (lifecycleRes.error) throw new Error(lifecycleRes.error.message)

  let revenueCents = 0
  let paidOrderCount = 0
  let unitsSold = 0
  const topProductMap = new Map<string, { units: number; revenueCents: number }>()
  const customerCounts = new Map<string, number>()

  for (const order of orders) {
    if (!settledOrderStatus(toText(order.status))) continue
    paidOrderCount += 1
    revenueCents += toInteger(order.amountCents, 0)
    const customerKey = toText(order.customerEmail, '', 200).toLowerCase()
    if (customerKey) {
      customerCounts.set(customerKey, (customerCounts.get(customerKey) || 0) + 1)
    }

    for (const line of toRecordArray(order.lineItems)) {
      const name = toText(line.title, 'Founder Gear', 160)
      const quantity = Math.max(1, toInteger(line.quantity, 1))
      const totalAmountCents = toInteger(line.totalAmountCents, 0)
      unitsSold += quantity
      const entry = topProductMap.get(name) ?? { units: 0, revenueCents: 0 }
      entry.units += quantity
      entry.revenueCents += totalAmountCents
      topProductMap.set(name, entry)
    }
  }

  const checkoutSessions = toRecordArray(checkoutSessionsRes.data)
  const checkoutSessionCount = checkoutSessions.length
  const abandonedCheckouts = checkoutSessions.filter((row) => {
    const status = toText(row.status, 'pending', 120)
    if (status === 'abandoned' || status === 'expired') return true
    return status === 'pending' && (ageMs(row.created_at) ?? 0) >= CHECKOUT_ABANDONED_AFTER_MS
  }).length
  const activeCheckoutSessions = checkoutSessions.filter((row) => {
    const status = toText(row.status, 'pending', 120)
    return status === 'pending' && (ageMs(row.created_at) ?? 0) < CHECKOUT_ABANDONED_AFTER_MS
  }).length

  const conversionRate = checkoutSessionCount > 0
    ? Number((paidOrderCount / checkoutSessionCount).toFixed(4))
    : 0

  const topProducts = [...topProductMap.entries()]
    .sort((left, right) => right[1].revenueCents - left[1].revenueCents)
    .slice(0, 5)
    .map(([name, stats]) => ({
      name,
      units: stats.units,
      revenueCents: stats.revenueCents,
    }))

  const affiliateRevenueCents = toRecordArray(conversionsRes.data).reduce(
    (total, row) => total + toInteger(row.revenue_cents, 0),
    0,
  )
  const affiliateCommissionCents = toRecordArray(conversionsRes.data).reduce(
    (total, row) => total + toInteger(row.commission_cents, 0),
    0,
  )
  const lifecycleEvents = toRecordArray(lifecycleRes.data)
  const views = lifecycleEvents.filter((row) => toText(row.event_name, '', 120) === 'product_viewed').length
  const addToCartEvents = lifecycleEvents.filter((row) => toText(row.event_name, '', 120) === 'product_added_to_cart').length
  const checkoutStartedEvents = lifecycleEvents.filter((row) => toText(row.event_name, '', 120) === 'checkout_started').length
  const purchaseEvents = lifecycleEvents.filter((row) => toText(row.event_name, '', 120) === 'purchase_completed').length
  const fulfilledEvents = lifecycleEvents.filter((row) => toText(row.event_name, '', 120) === 'order_fulfilled').length
  const averageOrderValueCents = paidOrderCount > 0 ? Math.round(revenueCents / paidOrderCount) : 0
  const repeatCustomers = [...customerCounts.values()].filter((count) => count > 1).length
  const repeatPurchases = [...customerCounts.values()].reduce(
    (total, count) => total + Math.max(0, count - 1),
    0,
  )

  const affiliateTotals = new Map<string, { revenueCents: number; commissionCents: number; conversions: number }>()
  for (const row of toRecordArray(conversionsRes.data)) {
    const affiliateId = toText(row.affiliate_id, '', 120)
    if (!affiliateId) continue
    const current = affiliateTotals.get(affiliateId) ?? { revenueCents: 0, commissionCents: 0, conversions: 0 }
    current.revenueCents += toInteger(row.revenue_cents, 0)
    current.commissionCents += toInteger(row.commission_cents, 0)
    current.conversions += 1
    affiliateTotals.set(affiliateId, current)
  }

  let affiliateLabels = new Map<string, string>()
  const affiliateIds = [...affiliateTotals.keys()].slice(0, 20)
  if (affiliateIds.length > 0) {
    const affiliateRes = await (admin.from('affiliates') as any)
      .select('id,display_name,referral_code')
      .eq('workspace_id', workspaceId)
      .in('id', affiliateIds)
    if (affiliateRes.error) throw new Error(affiliateRes.error.message)
    affiliateLabels = new Map(
      toRecordArray(affiliateRes.data).map((row) => [
        toText(row.id, '', 120),
        toText(row.display_name, '', 160) || toText(row.referral_code, 'Partner', 160) || 'Partner',
      ]),
    )
  }

  const topAffiliates = [...affiliateTotals.entries()]
    .map(([affiliateId, totals]) => ({
      affiliateId,
      name: affiliateLabels.get(affiliateId) || 'Partner',
      revenueCents: totals.revenueCents,
      commissionCents: totals.commissionCents,
      conversions: totals.conversions,
    }))
    .sort((left, right) => right.revenueCents - left.revenueCents)
    .slice(0, 5)

  return {
    revenueCents,
    orders: orders.length,
    paidOrders: paidOrderCount,
    checkoutSessions: checkoutSessionCount,
    activeCheckoutSessions,
    abandonedCheckouts,
    conversionRate,
    views,
    addToCartEvents,
    checkoutStartedEvents,
    purchaseEvents,
    fulfilledEvents,
    unitsSold,
    averageOrderValueCents,
    repeatCustomers,
    repeatPurchases,
    uniqueCustomers: customerCounts.size,
    topProducts,
    topAffiliates,
    affiliateRevenueCents,
    affiliateCommissionCents,
  }
}

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req)

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const authResult = await requireUserOrServiceRole(req, corsHeaders)
  if (!authResult.ok) return authResult.response

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse(corsHeaders, 500, { success: false, error: 'Supabase service role is not configured.' })
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

  try {
    const body = (await req.json().catch(() => ({}))) as JsonRecord
    const action = toText(body.action, '', 80) as CommerceAction
    const workspaceId = toText(body.workspaceId, '', 120)
    const actingUserId = authResult.auth.userId || toText(body.userId, '', 120) || null

    if (!workspaceId) {
      return jsonResponse(corsHeaders, 400, { success: false, error: 'workspaceId is required.' })
    }

    const workspaceAccessResponse = await requireWorkspaceAccess(
      authResult.auth,
      workspaceId,
      corsHeaders,
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
    )
    if (workspaceAccessResponse) return workspaceAccessResponse

    const access = await resolveUserAccess(admin, {
      userId: actingUserId,
      workspaceId,
      isServiceRole: authResult.auth.isServiceRole,
    })

    if (action === 'list_products') {
      const shopify = await getShopifyConfig(admin, workspaceId)
      const [products, collections, claimUsage] = await Promise.all([
        fetchProducts(shopify),
        fetchCollections(shopify),
        getClaimUsage(admin, workspaceId, actingUserId, access),
      ])

      return jsonResponse(corsHeaders, 200, {
        success: true,
        products: products.map((product) => ({
          ...product,
          access: resolveProductAccess(normalizeTags(product.tags), access, {
            used: toInteger(claimUsage.used, 0),
            limit: claimUsage.limit === null ? null : toInteger(claimUsage.limit, 0),
          }),
        })),
        collections,
        claimUsage,
        plan: access.plan,
      })
    }

    if (action === 'get_product') {
      const productId = toText(body.productId, '', 200)
      if (!productId) {
        return jsonResponse(corsHeaders, 400, { success: false, error: 'productId is required.' })
      }

      const shopify = await getShopifyConfig(admin, workspaceId)
      const [product, claimUsage] = await Promise.all([
        fetchProductById(shopify, productId),
        getClaimUsage(admin, workspaceId, actingUserId, access),
      ])

      return jsonResponse(corsHeaders, 200, {
        success: true,
        product: product
          ? {
              ...product,
              access: resolveProductAccess(normalizeTags(product.tags), access, {
                used: toInteger(claimUsage.used, 0),
                limit: claimUsage.limit === null ? null : toInteger(claimUsage.limit, 0),
              }),
            }
          : null,
        claimUsage,
      })
    }

    if (action === 'list_collections') {
      const shopify = await getShopifyConfig(admin, workspaceId)
      const collections = await fetchCollections(shopify)
      return jsonResponse(corsHeaders, 200, { success: true, collections })
    }

    if (action === 'get_checkout_recovery') {
      const recovery = await loadCheckoutRecovery(admin, workspaceId, actingUserId, access, {
        checkoutSessionId: toText(body.checkoutSessionId, '', 120) || null,
        clientCheckoutId: toText(body.clientCheckoutId, '', 120) || null,
      })
      return jsonResponse(corsHeaders, 200, {
        success: true,
        ...recovery,
      })
    }

    if (action === 'track_store_event') {
      const eventName = toText(body.eventName, '', 80) as StoreEventName
      if (!['product_viewed', 'product_added_to_cart', 'checkout_abandoned'].includes(eventName)) {
        return jsonResponse(corsHeaders, 400, { success: false, error: 'Unsupported commerce lifecycle event.' })
      }

      const referral = await resolveAffiliateReferral(admin, workspaceId, toText(body.referralCode, '', 120))
      const checkoutSessionId = toText(body.checkoutSessionId, '', 120) || null
      const priceCents = Math.max(0, toInteger(body.priceCents, 0))
      const quantity = Math.max(1, toInteger(body.quantity, 1))

      if (eventName === 'checkout_abandoned' && checkoutSessionId) {
        await (admin.from('commerce_checkout_sessions') as any)
          .update({ status: 'abandoned' })
          .eq('id', checkoutSessionId)
          .eq('workspace_id', workspaceId)
          .eq('status', 'pending')
      }

      await dispatchLifecycleEvent(admin, {
        workspaceId,
        userId: actingUserId,
        eventName,
        plan: access.plan,
        payload: {
          product_id: toText(body.productId, '', 200) || null,
          product_title: toText(body.productTitle, '', 200) || null,
          price_cents: priceCents,
          price: Number((priceCents / 100).toFixed(2)),
          quantity,
          affiliate_id: referral.affiliateId,
          referral_code: referral.referralCode,
          checkout_session_id: checkoutSessionId,
        },
      })

      return jsonResponse(corsHeaders, 200, {
        success: true,
        eventName,
        affiliateId: referral.affiliateId,
        referralCode: referral.referralCode,
      })
    }

    if (action === 'create_checkout') {
      const rawLines = Array.isArray(body.lines) ? body.lines : []
      const clientCheckoutId = toText(body.clientCheckoutId, '', 120) || crypto.randomUUID()
      const referralCode = toText(body.referralCode, '', 120)
      const customerEmail = toText(body.customerEmail, '', 240) || null
      const useCredits = body.useCredits !== false

      if (rawLines.length === 0) {
        return jsonResponse(corsHeaders, 400, { success: false, error: 'At least one cart line is required.' })
      }

      const shopify = await getShopifyConfig(admin, workspaceId)
      const claimUsage = await getClaimUsage(admin, workspaceId, actingUserId, access)
      const usageInput = {
        used: toInteger(claimUsage.used, 0),
        limit: claimUsage.limit === null ? null : toInteger(claimUsage.limit, 0),
      }
      const existingRecovery = await loadCheckoutRecovery(admin, workspaceId, actingUserId, access, {
        clientCheckoutId,
      })

      if (existingRecovery.checkoutSession && existingRecovery.canResume) {
        const recoverySession = isRecord(existingRecovery.checkoutSession) ? existingRecovery.checkoutSession : {}
        const recoveryOrder = isRecord(existingRecovery.order) ? existingRecovery.order : {}
        const resumedClaimUnits = Math.max(0, toInteger(recoverySession.claimUnits, 0))

        return jsonResponse(corsHeaders, 200, {
          success: true,
          checkoutUrl: toText(recoverySession.checkoutUrl, '', 2000),
          checkoutSessionId: toText(recoverySession.id, '', 120),
          clientCheckoutId: toText(recoverySession.clientCheckoutId, clientCheckoutId, 120),
          order: {
            id: toText(recoveryOrder.id, '', 120),
            status: toText(recoveryOrder.status, 'checkout_created', 120),
            amountCents: toInteger(recoveryOrder.amountCents, 0),
            currency: toText(recoveryOrder.currency, 'USD', 12) || 'USD',
            vaultDocumentId: toText(recoveryOrder.vaultDocumentId, '', 120) || null,
          },
          claimUsage: {
            ...claimUsage,
            projectedUsed: usageInput.used + resumedClaimUnits,
            projectedRemaining: usageInput.limit === null ? null : Math.max(0, usageInput.limit - usageInput.used - resumedClaimUnits),
          },
          resumed: true,
          usedCredits: resumedClaimUnits > 0,
        })
      }

      if (existingRecovery.checkoutSession && existingRecovery.isTerminal) {
        return jsonResponse(corsHeaders, 409, {
          success: false,
          error: 'This checkout was already finalized. Refresh order history before starting a new payment flow.',
        })
      }

      const requestedLines = rawLines
        .map((entry) => (isRecord(entry) ? entry : null))
        .filter((entry): entry is JsonRecord => Boolean(entry))
        .map((entry) => ({
          productId: toText(entry.productId, '', 200),
          variantId: toText(entry.variantId, '', 200),
          quantity: Math.max(1, toInteger(entry.quantity, 1)),
        }))

      if (requestedLines.some((line) => !line.productId || !line.variantId)) {
        return jsonResponse(corsHeaders, 400, { success: false, error: 'Each cart line needs productId and variantId.' })
      }

      const uniqueProductIds = Array.from(new Set(requestedLines.map((line) => line.productId)))
      const loadedProducts = await Promise.all(uniqueProductIds.map((productId) => fetchProductById(shopify, productId)))
      const productMap = new Map<string, JsonRecord>()
      for (const product of loadedProducts) {
        if (product) {
          productMap.set(toText(product.id, '', 200), product)
        }
      }

      const validLines: Array<{ merchandiseId: string; quantity: number; product: JsonRecord; variant: JsonRecord }> = []
      let claimUnits = 0

      for (const line of requestedLines) {
        const product = productMap.get(line.productId)
        if (!product) {
          return jsonResponse(corsHeaders, 404, { success: false, error: `Product ${line.productId} was not found.` })
        }

        const tags = normalizeTags(product.tags)
        const accessState = resolveProductAccess(tags, access, usageInput)
        if (!accessState.canCheckout) {
          return jsonResponse(corsHeaders, 403, { success: false, error: accessState.lockedReason || 'This product is not available for your plan.' })
        }

        const variant = findVariant(product, line.variantId)
        if (!variant) {
          return jsonResponse(corsHeaders, 404, { success: false, error: `Variant ${line.variantId} was not found.` })
        }

        if (!variant.availableForSale) {
          return jsonResponse(corsHeaders, 409, { success: false, error: `${toText(product.title, 'This product')} is sold out right now.` })
        }

        if (accessState.claimEligible && useCredits) claimUnits += line.quantity

        validLines.push({
          merchandiseId: line.variantId,
          quantity: line.quantity,
          product,
          variant,
        })
      }

      if (useCredits && usageInput.limit !== null && claimUnits > 0 && usageInput.used + claimUnits > usageInput.limit) {
        return jsonResponse(corsHeaders, 403, {
          success: false,
          error: `This checkout needs ${claimUnits} claim credits, but you only have ${Math.max(0, usageInput.limit - usageInput.used)} left this month.`,
        })
      }

      const referral = await resolveAffiliateReferral(admin, workspaceId, referralCode)
      const checkoutSessionId = crypto.randomUUID()

      const cartAttributes = [
        { key: 'fn_checkout_session_id', value: checkoutSessionId },
        { key: 'fn_client_checkout_id', value: clientCheckoutId },
        { key: 'fn_workspace_id', value: workspaceId },
        { key: 'fn_user_id', value: actingUserId ?? '' },
        { key: 'fn_affiliate_id', value: referral.affiliateId ?? '' },
        { key: 'fn_referral_code', value: referral.referralCode ?? '' },
        { key: 'fn_use_credits', value: claimUnits > 0 ? 'true' : 'false' },
        { key: 'fn_return_path', value: toText(body.returnPath, '/store', 240) || '/store' },
      ]

      const cartPayload = await shopifyStorefrontRequest<{
        cartCreate?: {
          cart?: JsonRecord
          userErrors?: Array<{ field?: string[]; message?: string }>
        }
      }>(
        shopify,
        `
          mutation CommerceCartCreate($input: CartInput!) {
            cartCreate(input: $input) {
              cart {
                id
                checkoutUrl
                cost {
                  subtotalAmount {
                    amount
                    currencyCode
                  }
                  totalAmount {
                    amount
                    currencyCode
                  }
                }
                lines(first: 50) {
                  edges {
                    node {
                      quantity
                      cost {
                        amountPerQuantity {
                          amount
                          currencyCode
                        }
                        totalAmount {
                          amount
                          currencyCode
                        }
                      }
                      merchandise {
                        ... on ProductVariant {
                          id
                          title
                          image {
                            url
                            altText
                          }
                          product {
                            id
                            title
                          }
                        }
                      }
                    }
                  }
                }
              }
              userErrors {
                field
                message
              }
            }
          }
        `,
        {
          input: {
            lines: validLines.map((line) => ({
              merchandiseId: line.merchandiseId,
              quantity: line.quantity,
            })),
            attributes: cartAttributes,
            buyerIdentity: customerEmail ? { email: customerEmail } : undefined,
          },
        },
      )

      const userErrors = Array.isArray(cartPayload.cartCreate?.userErrors) ? cartPayload.cartCreate?.userErrors : []
      if (!cartPayload.cartCreate?.cart) {
        const firstError = userErrors[0]
        return jsonResponse(corsHeaders, 400, {
          success: false,
          error: toText(firstError?.message, 'Unable to create Shopify checkout.', 500),
        })
      }

      const cart = cartPayload.cartCreate.cart
      const cartId = toText(cart.id, '', 200)
      const checkoutUrl = toText(cart.checkoutUrl, '', 2000)
      const totalAmount = isRecord((cart.cost as JsonRecord | undefined)?.totalAmount)
        ? ((cart.cost as { totalAmount: JsonRecord }).totalAmount)
        : {}
      const subtotalAmount = isRecord((cart.cost as JsonRecord | undefined)?.subtotalAmount)
        ? ((cart.cost as { subtotalAmount: JsonRecord }).subtotalAmount)
        : {}
      const lineItems = cartLinesFromResponse(cart)

      const { error: checkoutSessionError } = await (admin.from('commerce_checkout_sessions') as any)
        .insert({
          id: checkoutSessionId,
          workspace_id: workspaceId,
          user_id: actingUserId,
          client_checkout_id: clientCheckoutId,
          affiliate_id: referral.affiliateId,
          referral_id: referral.referralId,
          referral_code: referral.referralCode,
          shopify_cart_id: cartId,
          shopify_checkout_url: checkoutUrl,
          claim_units: claimUnits,
          line_items: lineItems,
          metadata: {
            return_path: toText(body.returnPath, '/store', 240) || '/store',
            subtotal_amount_cents: centsFromMoney(subtotalAmount.amount),
            use_credits: claimUnits > 0,
            plan: access.plan,
          },
        })

      if (checkoutSessionError) {
        throw new Error(checkoutSessionError.message)
      }

      const order = await persistPendingOrder(admin, {
        workspaceId,
        userId: actingUserId,
        checkoutSessionId,
        shopifyCartId: cartId,
        checkoutUrl,
        affiliateId: referral.affiliateId,
        referralId: referral.referralId,
        amountCents: centsFromMoney(totalAmount.amount),
        currency: toText(totalAmount.currencyCode, 'USD', 12) || 'USD',
        productId: toText(validLines[0]?.product.id, '', 200) || null,
        customerEmail,
        lineItems,
        metadata: {
          claim_units: claimUnits,
          use_credits: claimUnits > 0,
          client_checkout_id: clientCheckoutId,
          plan: access.plan,
          source: 'shopify_storefront',
        },
      })

      await dispatchLifecycleEvent(admin, {
        workspaceId,
        userId: actingUserId,
        eventName: 'checkout_started',
        plan: access.plan,
        payload: {
          checkout_session_id: checkoutSessionId,
          client_checkout_id: clientCheckoutId,
          product_id: toText(validLines[0]?.product.id, '', 200) || null,
          product_ids: validLines.map((line) => toText(line.product.id, '', 200)).filter(Boolean),
          price_cents: centsFromMoney(totalAmount.amount),
          price: Number(((centsFromMoney(totalAmount.amount) || 0) / 100).toFixed(2)),
          quantity: validLines.reduce((total, line) => total + line.quantity, 0),
          affiliate_id: referral.affiliateId,
          referral_code: referral.referralCode,
          claim_units: claimUnits,
        },
      })

      return jsonResponse(corsHeaders, 200, {
        success: true,
        checkoutUrl,
        checkoutSessionId,
        clientCheckoutId,
        order: {
          id: toText(order.id, '', 120),
          status: toText(order.status, 'checkout_created', 120),
          amountCents: toInteger(order.amount, 0),
          currency: toText(order.currency, 'USD', 12),
          vaultDocumentId: toText(order.vault_document_id, '', 120) || null,
        },
        claimUsage: {
          ...claimUsage,
          projectedUsed: usageInput.used + claimUnits,
          projectedRemaining: usageInput.limit === null ? null : Math.max(0, usageInput.limit - usageInput.used - claimUnits),
        },
        usedCredits: claimUnits > 0,
      })
    }

    if (action === 'list_orders') {
      const orders = await listOrders(admin, workspaceId, actingUserId, access)
      return jsonResponse(corsHeaders, 200, { success: true, orders })
    }

    if (action === 'get_order_status') {
      const orderId = toText(body.orderId, '', 120)
      if (!orderId) {
        return jsonResponse(corsHeaders, 400, { success: false, error: 'orderId is required.' })
      }

      const orders = await listOrders(admin, workspaceId, actingUserId, access)
      const order = orders.find((entry) => toText(entry.id, '', 120) === orderId) ?? null
      if (!order) {
        return jsonResponse(corsHeaders, 404, { success: false, error: 'Order not found.' })
      }

      const printfulOrderId = toText(order.printfulOrderId, '', 120)
      if (printfulOrderId) {
        try {
          const printful = await getPrintfulConfig(admin, workspaceId)
          const printfulPayload = await printfulRequest<{ result?: JsonRecord }>(printful, 'GET', `/orders/${encodeURIComponent(printfulOrderId)}`)
          const result = isRecord(printfulPayload.result) ? printfulPayload.result : {}
          const externalStatus = toText(result.status, '', 120) || toText(result.fulfillment_status, '', 120)

          if (externalStatus) {
            await (admin.from('commerce_orders') as any)
              .update({
                fulfillment_status: externalStatus,
                status: externalStatus === 'fulfilled' ? 'fulfilled' : undefined,
              })
              .eq('id', orderId)
              .eq('workspace_id', workspaceId)

            if (externalStatus === 'fulfilled' && toText(order.status, '', 120) !== 'fulfilled') {
              await dispatchLifecycleEvent(admin, {
                workspaceId,
                userId: toText(order.userId, '', 120) || actingUserId,
                eventName: 'order_fulfilled',
                plan: access.plan,
                payload: {
                  commerce_order_id: toText(order.id, '', 120),
                  product_id: toText(order.productId, '', 200) || null,
                  price_cents: toInteger(order.amountCents, 0),
                  price: Number((toInteger(order.amountCents, 0) / 100).toFixed(2)),
                  affiliate_id: toText(order.affiliateId, '', 120) || null,
                  fulfillment_status: externalStatus,
                },
              })
            }
          }

          return jsonResponse(corsHeaders, 200, {
            success: true,
            order: {
              ...order,
              fulfillmentStatus: externalStatus || order.fulfillmentStatus,
              printful: result,
            },
          })
        } catch {
          // Fall back to the stored status if Printful is not configured yet.
        }
      }

      return jsonResponse(corsHeaders, 200, { success: true, order })
    }

    if (action === 'cancel_order') {
      const orderId = toText(body.orderId, '', 120)
      if (!orderId) {
        return jsonResponse(corsHeaders, 400, { success: false, error: 'orderId is required.' })
      }

      const updateRes = await (admin.from('commerce_orders') as any)
        .update({
          status: 'cancelled',
          fulfillment_status: 'cancelled',
          updated_at: new Date().toISOString(),
        })
        .eq('workspace_id', workspaceId)
        .eq('id', orderId)
        .select('*')
        .maybeSingle()

      if (updateRes.error) {
        return jsonResponse(corsHeaders, 500, { success: false, error: updateRes.error.message })
      }

      await dispatchLifecycleEvent(admin, {
        workspaceId,
        userId: actingUserId,
        eventName: 'refund_issued',
        plan: access.plan,
        payload: {
          order_id: orderId,
          status: 'cancelled',
        },
      }).catch(() => null)

      return jsonResponse(corsHeaders, 200, {
        success: true,
        order: mapOrderRow(updateRes.data),
      })
    }

    if (action === 'get_analytics') {
      const analytics = await getAnalytics(admin, workspaceId, actingUserId, access)
      return jsonResponse(corsHeaders, 200, { success: true, analytics })
    }

    if (action === 'sync_printful_products') {
      const printful = await getPrintfulConfig(admin, workspaceId)
      const usesSyncCatalog =
        !!printful.storeType &&
        !['api', 'manual', 'manual_order'].includes(printful.storeType.toLowerCase())
      const path = usesSyncCatalog
        ? '/sync/products'
        : printful.storeId
          ? `/store/products?store_id=${encodeURIComponent(printful.storeId)}`
          : '/sync/products'
      const payload = await printfulRequest<{ result?: unknown }>(printful, 'GET', path)
      return jsonResponse(corsHeaders, 200, {
        success: true,
        products: Array.isArray(payload.result) ? payload.result : [],
      })
    }

    if (action === 'create_printful_order') {
      const printful = await getPrintfulConfig(admin, workspaceId)
      const orderPayload = isRecord(body.order) ? body.order : {}
      const payload = await printfulRequest<{ result?: JsonRecord }>(printful, 'POST', '/orders', orderPayload)
      return jsonResponse(corsHeaders, 200, {
        success: true,
        order: isRecord(payload.result) ? payload.result : {},
      })
    }

    if (action === 'get_printful_order_status') {
      const printfulOrderId = toText(body.printfulOrderId, '', 120)
      if (!printfulOrderId) {
        return jsonResponse(corsHeaders, 400, { success: false, error: 'printfulOrderId is required.' })
      }
      const printful = await getPrintfulConfig(admin, workspaceId)
      const payload = await printfulRequest<{ result?: JsonRecord }>(printful, 'GET', `/orders/${encodeURIComponent(printfulOrderId)}`)
      return jsonResponse(corsHeaders, 200, {
        success: true,
        order: isRecord(payload.result) ? payload.result : {},
      })
    }

    if (action === 'get_reseller_profile') {
      const { data, error } = await (admin.from('reseller_profiles') as any)
        .select('*')
        .eq('workspace_id', workspaceId)
        .eq('user_id', actingUserId)
        .maybeSingle()

      if (error) throw new Error(error.message)

      return jsonResponse(corsHeaders, 200, {
        success: true,
        profile: data
          ? {
              id: toText(data.id, '', 120),
              brandName: toText(data.brand_name, '', 160),
              domain: toText(data.domain, '', 200) || '',
              logoUrl: toText(data.logo_url, '', 5000) || '',
              markupPercentage: Number(data.markup_percentage ?? 0),
              pricingOverrides: isRecord(data.pricing_overrides) ? data.pricing_overrides : {},
              createdAt: toText(data.created_at, '', 120),
              updatedAt: toText(data.updated_at, '', 120),
            }
          : null,
      })
    }

    if (action === 'save_reseller_profile') {
      if (!actingUserId) {
        return jsonResponse(corsHeaders, 401, { success: false, error: 'User identity is required.' })
      }

      const profile = isRecord(body.profile) ? body.profile : {}
      const payload = {
        workspace_id: workspaceId,
        user_id: actingUserId,
        brand_name: toText(profile.brandName, '', 160),
        domain: toText(profile.domain, '', 200) || null,
        logo_url: toText(profile.logoUrl, '', 5000) || null,
        markup_percentage: Number(profile.markupPercentage ?? 0),
        pricing_overrides: isRecord(profile.pricingOverrides) ? profile.pricingOverrides : {},
      }

      const { data, error } = await (admin.from('reseller_profiles') as any)
        .upsert(payload, { onConflict: 'workspace_id,user_id' })
        .select('*')
        .single()

      if (error) throw new Error(error.message)

      return jsonResponse(corsHeaders, 200, {
        success: true,
        profile: {
          id: toText(data.id, '', 120),
          brandName: toText(data.brand_name, '', 160),
          domain: toText(data.domain, '', 200) || '',
          logoUrl: toText(data.logo_url, '', 5000) || '',
          markupPercentage: Number(data.markup_percentage ?? 0),
          pricingOverrides: isRecord(data.pricing_overrides) ? data.pricing_overrides : {},
          createdAt: toText(data.created_at, '', 120),
          updatedAt: toText(data.updated_at, '', 120),
        },
      })
    }

    return jsonResponse(corsHeaders, 400, { success: false, error: 'Unsupported commerce action.' })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return jsonResponse(corsHeaders, 500, { success: false, error: message })
  }
})
