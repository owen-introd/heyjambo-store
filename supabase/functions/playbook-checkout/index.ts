import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { resolveUserAccess } from '../_shared/user-access.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY') ?? ''
const SUPABASE_ANON_KEY =
  Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? ''

const PLAYBOOK_BUCKET = 'playbooks'
const DEFAULT_SLUG = 'founder-funding-playbook-2026'
const PRO_SLUG = 'founders-nest-pro-monthly'
const DEFAULT_SUCCESS_URL =
  'https://playbook.foundersnest.io/checkout?product=founder-funding-playbook-2026&checkout=success&session_id={CHECKOUT_SESSION_ID}'
const DEFAULT_CANCEL_URL =
  'https://playbook.foundersnest.io/checkout?product=founder-funding-playbook-2026&checkout=cancelled'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type PlaybookCheckoutAction =
  | 'catalog'
  | 'bootstrap_catalog'
  | 'create_checkout_session'
  | 'create_checkout_session_with_bump'
  | 'checkout_status'
  | 'product_access'
  | 'record_abandoned_email'

type PlaybookProductRow = {
  id: string
  slug: string
  name: string
  description: string
  price_cents: number
  currency: string
  stripe_product_id: string | null
  stripe_price_id: string | null
  delivery_asset_path: string
  active: boolean
  billing_type: string
  product_type: 'template' | 'playbook' | 'bundle'
  checkout_provider: 'stripe'
  entitlement_key: string | null
  bundle_items: string[] | null
  plan_unlocks: string[] | null
  sort_order: number | null
  marketing_badge: string | null
  preview_path: string | null
  active_public: boolean
}

type MarketplaceEntitlementRow = {
  id: string
  entitlement_key: string
  product_slug: string
  access_mode: 'purchase' | 'plan_unlock' | 'admin_grant' | 'bundle'
}

type LegacyUserEntitlementRow = {
  has_playbook: boolean | null
  has_templates: boolean | null
  has_pro: boolean | null
}

type AuthenticatedUser = {
  userId: string
  email: string
}

type MarketplaceDownload = {
  label: string
  url: string
  kind: 'asset' | 'template_html' | 'template_pdf'
  slug: string
}

class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function safeString(input: unknown, max = 500): string {
  return String(input ?? '').trim().slice(0, max)
}

function safeEmail(input: unknown): string {
  return safeString(input, 240).toLowerCase()
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function buildFormBody(values: Record<string, string>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (String(value ?? '').trim()) params.set(key, value)
  }
  return params.toString()
}

function setStripeMetadata(
  params: URLSearchParams,
  prefix: string,
  metadata: Record<string, unknown>,
): void {
  for (const [key, value] of Object.entries(metadata)) {
    const normalizedKey = safeString(key, 100)
    const normalizedValue = safeString(value, 500)
    if (!normalizedKey || !normalizedValue) continue
    params.set(`${prefix}[${normalizedKey}]`, normalizedValue)
  }
}

function isSubscriptionBillingType(value: string): boolean {
  return value === 'subscription_monthly' || value === 'subscription_yearly'
}

function textArray(input: unknown): string[] {
  if (!Array.isArray(input)) return []
  return input.map((value) => safeString(value, 500)).filter(Boolean)
}

function normalizedProductType(value: unknown): 'template' | 'playbook' | 'bundle' {
  const normalized = safeString(value, 20).toLowerCase()
  if (normalized === 'template' || normalized === 'bundle') return normalized
  return 'playbook'
}

function billingIntervalForType(value: string): 'month' | 'year' {
  return value === 'subscription_yearly' ? 'year' : 'month'
}

async function stripeRequest(path: string, init?: RequestInit): Promise<any> {
  if (!STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY not configured')
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      ...(init?.headers ?? {}),
    },
  })
  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = payload?.error?.message || payload?.error || `Stripe ${res.status}`
    throw new Error(String(message))
  }
  return payload
}

async function resolvePromotionCodeId(code: string): Promise<string | null> {
  const normalizedCode = safeString(code, 80).toLowerCase()
  if (!normalizedCode) return null

  const query = new URLSearchParams({
    code: normalizedCode,
    active: 'true',
    limit: '1',
  })
  const payload = await stripeRequest(`/promotion_codes?${query.toString()}`)
  const match = Array.isArray(payload?.data) ? payload.data[0] : null
  const promotionCodeId = safeString(match?.id, 200)

  if (!promotionCodeId) {
    throw new HttpError(400, 'Promo code is invalid or inactive.')
  }

  return promotionCodeId
}

function isAllowedReturnUrl(input: string): boolean {
  if (!input) return false
  try {
    const url = new URL(input)
    const host = url.hostname.toLowerCase()
    if (url.protocol !== 'https:' && host !== 'localhost' && host !== '127.0.0.1') return false
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.foundersnest.io') ||
      host === 'foundersnest.io' ||
      host.endsWith('.foundersnest.org') ||
      host === 'foundersnest.org' ||
      host.endsWith('.foundernest.io') ||
      host === 'foundernest.io'
    )
  } catch {
    return false
  }
}

function resolveSuccessUrl(input: unknown): string {
  const candidate = safeString(input, 1000)
  return isAllowedReturnUrl(candidate) ? candidate : DEFAULT_SUCCESS_URL
}

function resolveCancelUrl(input: unknown): string {
  const candidate = safeString(input, 1000)
  return isAllowedReturnUrl(candidate) ? candidate : DEFAULT_CANCEL_URL
}

function formatAmount(amountCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: String(currency || 'usd').toUpperCase(),
  }).format((Number(amountCents) || 0) / 100)
}

async function loadProduct(admin: ReturnType<typeof createClient>, slug: string): Promise<PlaybookProductRow> {
  const { data, error } = await (admin.from('playbook_products') as any)
    .select(
      'id,slug,name,description,price_cents,currency,stripe_product_id,stripe_price_id,delivery_asset_path,active,billing_type,product_type,checkout_provider,entitlement_key,bundle_items,plan_unlocks,sort_order,marketing_badge,preview_path,active_public',
    )
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle()

  if (error || !data) {
    throw new Error(error?.message || `Playbook product not found: ${slug}`)
  }

  return {
    ...(data as PlaybookProductRow),
    product_type: normalizedProductType((data as PlaybookProductRow).product_type),
    checkout_provider: 'stripe',
    entitlement_key: safeString((data as PlaybookProductRow).entitlement_key, 200) || null,
    bundle_items: textArray((data as PlaybookProductRow).bundle_items),
    plan_unlocks: textArray((data as PlaybookProductRow).plan_unlocks),
    marketing_badge: safeString((data as PlaybookProductRow).marketing_badge, 120) || null,
    preview_path: safeString((data as PlaybookProductRow).preview_path, 200) || null,
    active_public: (data as PlaybookProductRow).active_public !== false,
  }
}

function entitlementKeyForProduct(product: PlaybookProductRow): string {
  if (safeString(product.entitlement_key, 200)) return safeString(product.entitlement_key, 200)
  return `${product.product_type}:${product.slug}`
}

function templateDownloadBaseUrl(slug: string, accessToken?: string): { htmlUrl: string; pdfUrl: string } {
  const params = new URLSearchParams({ slug })
  if (accessToken) params.set('access_token', accessToken)
  return {
    htmlUrl: `/api/templates/html?${params.toString()}`,
    pdfUrl: `/api/templates/pdf?${params.toString()}`,
  }
}

function buildOrderDownloads(product: PlaybookProductRow, accessToken: string): MarketplaceDownload[] {
  const downloads: MarketplaceDownload[] = []

  if (product.product_type === 'template') {
    const urls = templateDownloadBaseUrl(product.slug, accessToken)
    downloads.push(
      { label: `Download ${product.name} HTML`, url: urls.htmlUrl, kind: 'template_html', slug: product.slug },
      { label: `Download ${product.name} PDF`, url: urls.pdfUrl, kind: 'template_pdf', slug: product.slug },
    )
  }

  const bundleItems = textArray(product.bundle_items)
  if (product.product_type === 'bundle' && bundleItems.length > 0) {
    for (const entitlement of bundleItems) {
      const [, bundleSlug] = entitlement.split(':')
      if (!bundleSlug) continue
      const urls = templateDownloadBaseUrl(bundleSlug, accessToken)
      downloads.push(
        { label: `Download ${bundleSlug} HTML`, url: urls.htmlUrl, kind: 'template_html', slug: bundleSlug },
        { label: `Download ${bundleSlug} PDF`, url: urls.pdfUrl, kind: 'template_pdf', slug: bundleSlug },
      )
    }
  }

  return downloads
}

async function resolveAuthenticatedUser(req: Request, admin: ReturnType<typeof createClient>): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.get('authorization') ?? ''
  const [, token] = String(authHeader).trim().split(' ')
  const normalizedToken = safeString(token, 4000)
  if (!normalizedToken || !SUPABASE_ANON_KEY) return null

  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  const { data, error } = await userClient.auth.getUser(normalizedToken)
  if (error || !data?.user) return null

  return {
    userId: safeString(data.user.id, 120),
    email: safeEmail(data.user.email),
  }
}

async function resolveMarketplacePlanAccess(
  admin: ReturnType<typeof createClient>,
  user: AuthenticatedUser | null,
  workspaceId: string,
  product: PlaybookProductRow,
): Promise<{ hasPlanAccess: boolean; plan: string | null }> {
  const normalizedWorkspaceId = safeString(workspaceId, 120)
  if (!user?.userId || !normalizedWorkspaceId || !product.plan_unlocks?.length) {
    return { hasPlanAccess: false, plan: null }
  }

  try {
    const access = await resolveUserAccess(admin, {
      userId: user.userId,
      workspaceId: normalizedWorkspaceId,
    })
    const normalizedPlan = safeString(access.plan, 40)
    return {
      hasPlanAccess: product.plan_unlocks.includes(normalizedPlan),
      plan: normalizedPlan || null,
    }
  } catch {
    return { hasPlanAccess: false, plan: null }
  }
}

async function loadGrantedEntitlements(
  admin: ReturnType<typeof createClient>,
  user: AuthenticatedUser,
): Promise<MarketplaceEntitlementRow[]> {
  const { data, error } = await (admin.from('marketplace_entitlements') as any)
    .select('id,entitlement_key,product_slug,access_mode')
    .eq('email', user.email)

  if (error || !Array.isArray(data)) return []
  return data as MarketplaceEntitlementRow[]
}

async function loadLegacyEntitlements(
  admin: ReturnType<typeof createClient>,
  user: AuthenticatedUser,
): Promise<LegacyUserEntitlementRow | null> {
  const { data, error } = await (admin.from('user_entitlements') as any)
    .select('has_playbook,has_templates,has_pro')
    .eq('email', user.email)
    .maybeSingle()

  if (error || !data) return null
  return data as LegacyUserEntitlementRow
}

function hasLegacyProductAccess(
  product: PlaybookProductRow,
  legacy: LegacyUserEntitlementRow | null,
): boolean {
  if (!legacy) return false
  if (legacy.has_pro) return true
  if (product.slug === PRO_SLUG) return Boolean(legacy.has_pro)
  if (product.product_type === 'template' || product.product_type === 'bundle') {
    return Boolean(legacy.has_templates)
  }
  return Boolean(legacy.has_playbook)
}

async function grantMarketplaceEntitlements(
  admin: ReturnType<typeof createClient>,
  params: {
    email: string
    userId?: string | null
    product: PlaybookProductRow
    accessMode: 'purchase' | 'plan_unlock' | 'admin_grant' | 'bundle'
    sourceOrderId?: string | null
    sourceProductSlug?: string | null
    stripeCustomerId?: string | null
  },
): Promise<void> {
  const now = new Date().toISOString()
  const normalizedEmail = safeEmail(params.email)
  if (!normalizedEmail) return

  const primaryEntitlement = entitlementKeyForProduct(params.product)
  const keys = [primaryEntitlement]
  if (params.product.product_type === 'bundle') {
    keys.push(...textArray(params.product.bundle_items))
  }

  for (const entitlementKey of Array.from(new Set(keys))) {
    const [, productSlug] = entitlementKey.split(':')
    await (admin.from('marketplace_entitlements') as any).upsert(
      {
        email: normalizedEmail,
        user_id: safeString(params.userId, 120) || null,
        product_slug: safeString(productSlug || params.product.slug, 120),
        entitlement_key: entitlementKey,
        access_mode: entitlementKey === primaryEntitlement ? params.accessMode : 'bundle',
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

function legacyProductFlag(product: PlaybookProductRow): 'has_playbook' | 'has_templates' | 'has_pro' {
  if (product.slug === PRO_SLUG) return 'has_pro'
  if (product.product_type === 'template' || product.product_type === 'bundle') return 'has_templates'
  return 'has_playbook'
}

async function resolveProductAccess(
  admin: ReturnType<typeof createClient>,
  req: Request,
  input: {
    slug: string
    workspaceId?: string | null
  },
) {
  const product = await loadProduct(admin, input.slug)
  const user = await resolveAuthenticatedUser(req, admin)
  const entitlementKey = entitlementKeyForProduct(product)
  const granted = user ? await loadGrantedEntitlements(admin, user) : []
  const legacy = user ? await loadLegacyEntitlements(admin, user) : null
  const purchased = granted.some((entry) => entry.entitlement_key === entitlementKey)
  const bundleGranted = granted.some((entry) => textArray(product.bundle_items).includes(entry.entitlement_key))
  const adminGranted = granted.some((entry) => entry.entitlement_key === entitlementKey && entry.access_mode === 'admin_grant')
  const legacyGranted = hasLegacyProductAccess(product, legacy)
  const { hasPlanAccess } = await resolveMarketplacePlanAccess(
    admin,
    user,
    safeString(input.workspaceId, 120),
    product,
  )

  const downloads: MarketplaceDownload[] = []
  if (user && (purchased || bundleGranted || adminGranted || legacyGranted || hasPlanAccess)) {
    if (product.product_type === 'template') {
      const urls = templateDownloadBaseUrl(product.slug)
      downloads.push(
        { label: `Download ${product.name} HTML`, url: `${urls.htmlUrl}${input.workspaceId ? `&workspace_id=${encodeURIComponent(safeString(input.workspaceId, 120))}` : ''}`, kind: 'template_html', slug: product.slug },
        { label: `Download ${product.name} PDF`, url: `${urls.pdfUrl}${input.workspaceId ? `&workspace_id=${encodeURIComponent(safeString(input.workspaceId, 120))}` : ''}`, kind: 'template_pdf', slug: product.slug },
      )
    } else if (product.product_type === 'bundle') {
      for (const entry of textArray(product.bundle_items)) {
        const [, bundleSlug] = entry.split(':')
        if (!bundleSlug) continue
        const urls = templateDownloadBaseUrl(bundleSlug)
        const workspaceSuffix = input.workspaceId ? `&workspace_id=${encodeURIComponent(safeString(input.workspaceId, 120))}` : ''
        downloads.push(
          { label: `Download ${bundleSlug} HTML`, url: `${urls.htmlUrl}${workspaceSuffix}`, kind: 'template_html', slug: bundleSlug },
          { label: `Download ${bundleSlug} PDF`, url: `${urls.pdfUrl}${workspaceSuffix}`, kind: 'template_pdf', slug: bundleSlug },
        )
      }
    } else if (safeString(product.delivery_asset_path, 500)) {
      const { data } = await admin.storage
        .from(PLAYBOOK_BUCKET)
        .createSignedUrl(product.delivery_asset_path, 60 * 60)
      const url = safeString(data?.signedUrl, 2000)
      if (url) {
        downloads.push({
          label: `Download ${product.name}`,
          url,
          kind: 'asset',
          slug: product.slug,
        })
      }
    }
  }

  return {
    success: true,
    access: {
      hasAccess: purchased || bundleGranted || adminGranted || legacyGranted || hasPlanAccess,
      accessMode: purchased
        ? 'purchase'
        : adminGranted
          ? 'admin_grant'
          : bundleGranted
            ? 'bundle'
            : legacyGranted
              ? 'purchase'
              : hasPlanAccess
                ? 'plan_unlock'
                : null,
      requiresPurchase: !(purchased || bundleGranted || adminGranted || legacyGranted || hasPlanAccess),
      requiresUpgrade: !purchased && !bundleGranted && !adminGranted && !legacyGranted && Boolean(product.plan_unlocks?.length),
      availableByPlan: hasPlanAccess,
      purchased,
      bundleGranted,
      adminGranted,
    },
    product: {
      slug: product.slug,
      entitlementKey,
      productType: product.product_type,
      planUnlocks: textArray(product.plan_unlocks),
      legacyFlag: legacyProductFlag(product),
    },
    downloads,
  }
}

async function syncProductIds(
  admin: ReturnType<typeof createClient>,
  productId: string,
  patch: Partial<Pick<PlaybookProductRow, 'stripe_product_id' | 'stripe_price_id'>>,
): Promise<void> {
  const updates: Record<string, string> = {}
  if (patch.stripe_product_id) updates.stripe_product_id = patch.stripe_product_id
  if (patch.stripe_price_id) updates.stripe_price_id = patch.stripe_price_id
  if (!Object.keys(updates).length) return

  await (admin.from('playbook_products') as any)
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', productId)
}

async function ensureStripeProduct(
  admin: ReturnType<typeof createClient>,
  product: PlaybookProductRow,
): Promise<string> {
  const currentId = safeString(product.stripe_product_id, 200)
  if (currentId) {
    try {
      await stripeRequest(`/products/${currentId}`)
      return currentId
    } catch {
      // recreate if missing
    }
  }

  const created = await stripeRequest('/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: buildFormBody({
      name: product.name,
      description: product.description,
      'metadata[app_kind]': 'playbook',
      'metadata[slug]': product.slug,
      'metadata[billing_type]': product.billing_type || 'one_time',
    }),
  })

  const stripeProductId = safeString(created?.id, 200)
  if (!stripeProductId) throw new Error('Stripe product creation failed')
  await syncProductIds(admin, product.id, { stripe_product_id: stripeProductId })
  return stripeProductId
}

async function currentPriceMatchesProduct(product: PlaybookProductRow, priceId: string): Promise<boolean> {
  try {
    const currentPrice = await stripeRequest(`/prices/${priceId}`)
    if (!currentPrice?.active) return false

    const amountMatches = Number(currentPrice?.unit_amount ?? -1) === Number(product.price_cents)
    const currencyMatches =
      String(currentPrice?.currency || '').toLowerCase() === String(product.currency || 'usd').toLowerCase()
    const isSubscription = isSubscriptionBillingType(product.billing_type)
    const recurringInterval = String(currentPrice?.recurring?.interval || '')

    if (!amountMatches || !currencyMatches) return false
    if (isSubscription) {
      return recurringInterval === billingIntervalForType(product.billing_type)
    }

    return !recurringInterval
  } catch {
    return false
  }
}

async function ensureStripePrice(
  admin: ReturnType<typeof createClient>,
  product: PlaybookProductRow,
  stripeProductId: string,
): Promise<string> {
  const currentId = safeString(product.stripe_price_id, 200)
  if (currentId && await currentPriceMatchesProduct(product, currentId)) {
    return currentId
  }

  const isSubscription = isSubscriptionBillingType(product.billing_type)
  const lookupKey = `foundersnest_${product.slug.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_${isSubscription ? 'recurring' : 'one_time'}`

  const priceBody: Record<string, string> = {
    currency: String(product.currency || 'usd').toLowerCase(),
    unit_amount: String(product.price_cents),
    product: stripeProductId,
    lookup_key: lookupKey,
    transfer_lookup_key: 'true',
    nickname: product.name,
    'metadata[app_kind]': 'playbook',
    'metadata[slug]': product.slug,
    'metadata[billing_type]': product.billing_type || 'one_time',
  }

  if (isSubscription) {
    priceBody['recurring[interval]'] = billingIntervalForType(product.billing_type)
  }

  const created = await stripeRequest('/prices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: buildFormBody(priceBody),
  })

  const stripePriceId = safeString(created?.id, 200)
  if (!stripePriceId) throw new Error('Stripe price creation failed')
  await syncProductIds(admin, product.id, { stripe_price_id: stripePriceId })
  return stripePriceId
}

async function ensureStripeCatalog(
  admin: ReturnType<typeof createClient>,
  slug: string,
): Promise<PlaybookProductRow> {
  const product = await loadProduct(admin, slug)
  const stripeProductId = await ensureStripeProduct(admin, product)
  const stripePriceId = await ensureStripePrice(admin, product, stripeProductId)
  return {
    ...product,
    stripe_product_id: stripeProductId,
    stripe_price_id: stripePriceId,
  }
}

async function grantEntitlement(
  admin: ReturnType<typeof createClient>,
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
  },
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

async function findOrgByStripeCustomer(
  admin: ReturnType<typeof createClient>,
  customerId: string,
): Promise<{ id: string } | null> {
  const normalizedCustomerId = safeString(customerId, 200)
  if (!normalizedCustomerId) return null

  const { data } = await (admin.from('saas_organizations') as any)
    .select('id')
    .eq('stripe_customer_id', normalizedCustomerId)
    .maybeSingle()

  return data ?? null
}

async function resolveLifetimeOrgIds(
  admin: ReturnType<typeof createClient>,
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
  admin: ReturnType<typeof createClient>,
  params: {
    orgId: string
    email?: string | null
    stripeCustomerId?: string | null
    grantedAt: string
  },
): Promise<void> {
  const normalizedOrgId = safeString(params.orgId, 120)
  if (!normalizedOrgId) return

  const { data: org } = await (admin.from('saas_organizations') as any)
    .select('id,billing_cycle,billing_email,stripe_customer_id,lifetime_granted_at')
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

async function grantLifetimeAccess(
  admin: ReturnType<typeof createClient>,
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
        email: normalizedEmail,
        stripeCustomerId: params.stripeCustomerId,
        grantedAt: params.grantedAt,
      }),
    ),
  )
}

async function createCheckoutSession(
  admin: ReturnType<typeof createClient>,
  input: {
    slug: string
    email?: string
    customerName: string
    promoCode: string
    successUrl: string
    cancelUrl: string
    source: string
    plan?: string
    offer?: string
    userId?: string | null
    orgId?: string | null
    metadataEmail?: string | null
  },
) {
  const product = await ensureStripeCatalog(admin, input.slug)
  const isSubscription = isSubscriptionBillingType(product.billing_type)
  const isLifetimeCheckout =
    product.slug === 'lifetime-deal' ||
    safeString(input.plan, 80).toLowerCase() === 'lifetime' ||
    safeString(input.offer, 80).toLowerCase() === 'ltd'
  const now = new Date().toISOString()
  const promotionCodeId = await resolvePromotionCodeId(input.promoCode)
  const sessionMetadata = {
    app_kind: isSubscription ? 'pro_subscription' : isLifetimeCheckout ? 'lifetime_plan' : 'marketplace_order',
    playbook_order_id: '',
    playbook_slug: product.slug,
    product_type: product.product_type,
    entitlement_key: entitlementKeyForProduct(product),
    source: input.source || 'playbook_checkout',
    plan_id: isLifetimeCheckout ? 'funded' : '',
    plan: safeString(input.plan, 80),
    offer: safeString(input.offer, 80),
    company_name: safeString(input.customerName, 200),
    user_id: safeString(input.userId, 120),
    org_id: safeString(input.orgId, 120),
    email: safeEmail(input.metadataEmail || input.email),
  }

  const { data: order, error: insertError } = await (admin.from('playbook_orders') as any)
    .insert({
      playbook_product_id: product.id,
      email: safeEmail(input.email),
      customer_name: input.customerName,
      amount_cents: product.price_cents,
      currency: product.currency,
      status: 'pending',
      metadata: {
        source: input.source || 'playbook_checkout',
        slug: product.slug,
        product_type: product.product_type,
        entitlement_key: entitlementKeyForProduct(product),
        plan: safeString(input.plan, 80) || null,
        offer: safeString(input.offer, 80) || null,
        user_id: safeString(input.userId, 120) || null,
        org_id: safeString(input.orgId, 120) || null,
        email: safeEmail(input.metadataEmail || input.email) || null,
      },
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single()

  if (insertError || !order?.id) {
    throw new Error(insertError?.message || 'Unable to create playbook order')
  }

  try {
    const request = new URLSearchParams()
    request.set('mode', isSubscription ? 'subscription' : 'payment')
    request.set('line_items[0][price]', String(product.stripe_price_id))
    request.set('line_items[0][quantity]', '1')
    request.set('success_url', input.successUrl)
    request.set('cancel_url', input.cancelUrl)
    request.set('client_reference_id', String(order.id))
    if (!isSubscription) {
      request.set('customer_creation', 'always')
    }
    request.set('billing_address_collection', 'auto')
    if (safeEmail(input.email)) {
      request.set('customer_email', safeEmail(input.email))
    }
    if (promotionCodeId) {
      request.set('discounts[0][promotion_code]', promotionCodeId)
    } else {
      request.set('allow_promotion_codes', 'true')
    }

    sessionMetadata.playbook_order_id = String(order.id)
    setStripeMetadata(request, 'metadata', sessionMetadata)

    if (isSubscription) {
      setStripeMetadata(request, 'subscription_data[metadata]', sessionMetadata)
    } else {
      setStripeMetadata(request, 'payment_intent_data[metadata]', sessionMetadata)
    }

    const session = await stripeRequest('/checkout/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: request.toString(),
    })

    await (admin.from('playbook_orders') as any)
      .update({
        stripe_checkout_session_id: String(session?.id || ''),
        stripe_customer_id: safeString(session?.customer, 200) || null,
        status: 'checkout_created',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)

    return {
      success: true,
      orderId: String(order.id),
      sessionId: String(session?.id || ''),
      url: String(session?.url || ''),
      product: {
        slug: product.slug,
        name: product.name,
        price: formatAmount(product.price_cents, product.currency),
      },
    }
  } catch (error) {
    await (admin.from('playbook_orders') as any)
      .update({ status: 'failed', updated_at: new Date().toISOString() })
      .eq('id', order.id)
    throw error
  }
}

async function createCheckoutSessionWithBump(
  admin: ReturnType<typeof createClient>,
  input: {
    slug: string
    email: string
    customerName: string
    promoCode: string
    successUrl: string
    cancelUrl: string
    source: string
  },
) {
  const [playbookProduct, proProduct] = await Promise.all([
    ensureStripeCatalog(admin, input.slug),
    ensureStripeCatalog(admin, PRO_SLUG),
  ])

  const now = new Date().toISOString()
  const promotionCodeId = await resolvePromotionCodeId(input.promoCode)

  const { data: order, error: insertError } = await (admin.from('playbook_orders') as any)
    .insert({
      playbook_product_id: playbookProduct.id,
      email: input.email,
      customer_name: input.customerName,
      amount_cents: playbookProduct.price_cents + proProduct.price_cents,
      currency: playbookProduct.currency,
      status: 'pending',
      metadata: {
        source: input.source,
        slug: playbookProduct.slug,
        bump: 'pro',
        product_type: playbookProduct.product_type,
        entitlement_key: entitlementKeyForProduct(playbookProduct),
      },
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single()

  if (insertError || !order?.id) throw new Error(insertError?.message || 'Unable to create order')

  try {
    const request = new URLSearchParams()
    request.set('mode', 'subscription')
    request.set('line_items[0][price]', String(proProduct.stripe_price_id))
    request.set('line_items[0][quantity]', '1')
    request.set('subscription_data[add_invoice_items][0][price]', String(playbookProduct.stripe_price_id))
    request.set('subscription_data[add_invoice_items][0][quantity]', '1')
    request.set('success_url', input.successUrl)
    request.set('cancel_url', input.cancelUrl)
    request.set('client_reference_id', String(order.id))
    request.set('customer_creation', 'always')
    request.set('billing_address_collection', 'auto')
    request.set('customer_email', input.email)
    if (promotionCodeId) {
      request.set('discounts[0][promotion_code]', promotionCodeId)
    } else {
      request.set('allow_promotion_codes', 'true')
    }
    request.set('metadata[app_kind]', 'marketplace_order_with_pro')
    request.set('metadata[playbook_order_id]', String(order.id))
    request.set('metadata[playbook_slug]', playbookProduct.slug)
    request.set('metadata[product_type]', playbookProduct.product_type)
    request.set('metadata[entitlement_key]', entitlementKeyForProduct(playbookProduct))
    request.set('metadata[source]', input.source)
    request.set('subscription_data[metadata][app_kind]', 'pro_subscription')
    request.set('subscription_data[metadata][playbook_order_id]', String(order.id))
    request.set('subscription_data[metadata][playbook_slug]', playbookProduct.slug)

    const session = await stripeRequest('/checkout/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: request.toString(),
    })

    await (admin.from('playbook_orders') as any)
      .update({
        stripe_checkout_session_id: String(session?.id || ''),
        stripe_customer_id: safeString(session?.customer, 200) || null,
        status: 'checkout_created',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)

    return {
      success: true,
      orderId: String(order.id),
      sessionId: String(session?.id || ''),
      url: String(session?.url || ''),
    }
  } catch (error) {
    await (admin.from('playbook_orders') as any)
      .update({ status: 'failed', updated_at: new Date().toISOString() })
      .eq('id', order.id)
    throw error
  }
}

async function getCheckoutStatus(admin: ReturnType<typeof createClient>, sessionId: string) {
  const normalizedSessionId = safeString(sessionId, 200)
  if (!normalizedSessionId) throw new Error('sessionId is required')

  const { data: order, error } = await (admin.from('playbook_orders') as any)
    .select(
      `id, email, customer_name, status, amount_cents, currency,
       stripe_checkout_session_id, stripe_customer_id, stripe_payment_intent_id,
       access_token, purchased_at, metadata,
       playbook_products (name, slug, delivery_asset_path, billing_type, product_type, bundle_items, entitlement_key)`,
    )
    .eq('stripe_checkout_session_id', normalizedSessionId)
    .maybeSingle()

  if (error || !order) throw new Error(error?.message || 'Playbook order not found')

  const session = await stripeRequest(`/checkout/sessions/${normalizedSessionId}`)
  const paymentStatus = safeString(session?.payment_status, 80).toLowerCase()
  const sessionStatus = safeString(session?.status, 80).toLowerCase()

  let nextStatus = String(order.status || 'pending').toLowerCase()
  if (paymentStatus === 'paid' || sessionStatus === 'complete') nextStatus = 'paid'
  else if (sessionStatus === 'expired') nextStatus = 'expired'

  const purchasedAt =
    nextStatus === 'paid'
      ? safeString(order.purchased_at, 80) || new Date().toISOString()
      : order.purchased_at

  const customerEmail = safeString(session?.customer_details?.email || order.email, 240).toLowerCase()
  const productSlug = safeString(order.playbook_products?.slug || order.metadata?.slug, 120)
  const billingType = safeString(order.playbook_products?.billing_type, 80) || 'one_time'
  const productType = normalizedProductType(order.playbook_products?.product_type || order.metadata?.product_type)
  const hasBump = String(order.metadata?.bump || '') === 'pro'
  const isLifetimeDeal =
    productSlug === 'lifetime-deal' ||
    safeString(order.metadata?.plan, 80).toLowerCase() === 'lifetime' ||
    safeString(order.metadata?.offer, 80).toLowerCase() === 'ltd'

  await (admin.from('playbook_orders') as any)
    .update({
      status: nextStatus,
      email: customerEmail || undefined,
      stripe_customer_id: safeString(session?.customer, 200) || order.stripe_customer_id,
      stripe_payment_intent_id:
        safeString(session?.payment_intent, 200) || order.stripe_payment_intent_id,
      purchased_at: purchasedAt,
      last_accessed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id)

  if (nextStatus === 'paid' && customerEmail) {
    const product = await loadProduct(admin, productSlug)
    const patch: Parameters<typeof grantEntitlement>[2] = {
      stripe_customer_id: safeString(session?.customer, 200) || undefined,
    }

    if (productSlug === PRO_SLUG) {
      patch.has_pro = true
      patch.plan_type = 'subscription'
      patch.subscription_status = 'active'
      if (session?.subscription) patch.stripe_subscription_id = String(session.subscription)
    } else {
      if (productSlug.includes('execution')) patch.has_templates = true
      else patch.has_playbook = true
      if (hasBump) {
        patch.has_pro = true
        patch.plan_type = 'subscription'
        patch.subscription_status = 'active'
        if (session?.subscription) patch.stripe_subscription_id = String(session.subscription)
      }
    }
    if (isLifetimeDeal) {
      patch.user_id = safeString(order.metadata?.user_id, 120) || undefined
      patch.lifetime_member = true
      patch.lifetime_granted_at = String(purchasedAt || new Date().toISOString())
      patch.plan_type = 'ltd'
      patch.subscription_status = 'active'
    }

    await grantMarketplaceEntitlements(admin, {
      email: customerEmail,
      product,
      accessMode: 'purchase',
      sourceOrderId: String(order.id),
      sourceProductSlug: product.slug,
      stripeCustomerId: safeString(session?.customer, 200) || null,
    }).catch(console.error)
    await grantEntitlement(admin, customerEmail, patch).catch(console.error)
    if (isLifetimeDeal) {
      await grantLifetimeAccess(admin, {
        email: customerEmail,
        userId: safeString(order.metadata?.user_id, 120) || null,
        orgId: safeString(order.metadata?.org_id, 120) || null,
        stripeCustomerId: safeString(session?.customer, 200) || null,
        grantedAt: String(purchasedAt || new Date().toISOString()),
      }).catch(console.error)
    }
  }

  let downloadUrl: string | null = null
  let downloads: MarketplaceDownload[] = []
  const assetPath = safeString(order.playbook_products?.delivery_asset_path, 500)
  if (nextStatus === 'paid' && assetPath) {
    const { data } = await admin.storage
      .from(PLAYBOOK_BUCKET)
      .createSignedUrl(assetPath, 60 * 60 * 24 * 3)
    downloadUrl = safeString(data?.signedUrl, 2000) || null
  }
  if (nextStatus === 'paid') {
    const accessToken = safeString(order.access_token, 200)
    if (accessToken && (productType === 'template' || productType === 'bundle')) {
      const product = await loadProduct(admin, productSlug)
      downloads = buildOrderDownloads(product, accessToken)
    }
  }

  return {
    success: true,
    order: {
      status: nextStatus,
      email: customerEmail,
      customerName: safeString(order.customer_name, 200),
      productName: safeString(order.playbook_products?.name, 200),
      productSlug,
      billingType,
      amountDisplay: formatAmount(Number(order.amount_cents || 0), safeString(order.currency || 'usd', 20)),
      purchasedAt: purchasedAt ? String(purchasedAt) : null,
      hasPro: hasBump || productSlug === PRO_SLUG,
    },
    downloadUrl,
    downloads,
    supportEmail: 'jessica@foundersnest.io',
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405)
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse({ success: false, error: 'Server misconfigured' }, 500)
  }

  try {
    const body = await req.json().catch(() => ({}))
    const action = safeString(body?.action, 80) as PlaybookCheckoutAction
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    if (action === 'catalog') {
      const { data, error } = await (admin.from('playbook_products') as any)
        .select('slug,name,description,price_cents,currency,active,billing_type,product_type,checkout_provider,entitlement_key,bundle_items,plan_unlocks,sort_order,marketing_badge,preview_path,delivery_asset_path,active_public')
        .eq('active', true)
        .eq('active_public', true)
        .order('sort_order', { ascending: true })

      if (error) throw new Error(error.message)
      return jsonResponse({ success: true, products: data ?? [] })
    }

    if (action === 'bootstrap_catalog') {
      const slug = safeString(body?.slug, 120) || DEFAULT_SLUG
      const product = await ensureStripeCatalog(admin, slug)
      return jsonResponse({
        success: true,
        product: {
          slug: product.slug,
          stripeProductId: product.stripe_product_id,
          stripePriceId: product.stripe_price_id,
        },
      })
    }

    if (action === 'create_checkout_session') {
      const slug = safeString(body?.slug, 120) || DEFAULT_SLUG
      const authUser = await resolveAuthenticatedUser(req, admin)
      const requestedEmail = safeEmail(body?.email)
      const email = requestedEmail || authUser?.email || ''
      const isLifetimeCheckout =
        slug === 'lifetime-deal' ||
        safeString(body?.plan, 80).toLowerCase() === 'lifetime' ||
        safeString(body?.offer, 80).toLowerCase() === 'ltd'
      if (email && !isValidEmail(email)) {
        return jsonResponse({ success: false, error: 'A valid email is required.' }, 400)
      }
      if (!email && !isLifetimeCheckout) {
        return jsonResponse({ success: false, error: 'A valid email is required.' }, 400)
      }

      const payload = await createCheckoutSession(admin, {
        slug,
        email,
        customerName: safeString(body?.customerName, 200),
        promoCode: safeString(body?.promoCode, 80),
        successUrl: resolveSuccessUrl(body?.successUrl),
        cancelUrl: resolveCancelUrl(body?.cancelUrl),
        source: safeString(body?.source, 120) || 'playbook_checkout',
        plan: safeString(body?.plan, 80) || (isLifetimeCheckout ? 'lifetime' : ''),
        offer: safeString(body?.offer, 80) || (isLifetimeCheckout ? 'ltd' : ''),
        userId: safeString(body?.userId, 120) || authUser?.userId || null,
        orgId: safeString(body?.orgId, 120) || null,
        metadataEmail: email || null,
      })
      return jsonResponse(payload)
    }

    if (action === 'create_checkout_session_with_bump') {
      const slug = safeString(body?.slug, 120) || DEFAULT_SLUG
      const email = safeEmail(body?.email)
      if (!isValidEmail(email)) {
        return jsonResponse({ success: false, error: 'A valid email is required.' }, 400)
      }

      const payload = await createCheckoutSessionWithBump(admin, {
        slug,
        email,
        customerName: safeString(body?.customerName, 200),
        promoCode: safeString(body?.promoCode, 80),
        successUrl: resolveSuccessUrl(body?.successUrl),
        cancelUrl: resolveCancelUrl(body?.cancelUrl),
        source: safeString(body?.source, 120) || 'pre_checkout_modal',
      })
      return jsonResponse(payload)
    }

    if (action === 'checkout_status') {
      const payload = await getCheckoutStatus(admin, body?.sessionId)
      return jsonResponse(payload)
    }

    if (action === 'product_access') {
      const slug = safeString(body?.slug, 120) || DEFAULT_SLUG
      const payload = await resolveProductAccess(admin, req, {
        slug,
        workspaceId: body?.workspaceId,
      })
      return jsonResponse(payload)
    }

    if (action === 'record_abandoned_email') {
      const email = safeEmail(body?.email)
      const slug = safeString(body?.slug, 120) || DEFAULT_SLUG
      if (!isValidEmail(email)) {
        return jsonResponse({ success: false, error: 'Invalid email' }, 400)
      }

      await (admin.from('analytics_events') as any).insert({
        event_name: 'abandonment_email_captured',
        session_id: '',
        email,
        properties: { slug, source: 'checkout_page' },
        created_at: new Date().toISOString(),
      })

      return jsonResponse({ success: true })
    }

    return jsonResponse({ success: false, error: 'Unsupported action' }, 400)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const status = error instanceof HttpError ? error.status : 500
    console.error('playbook-checkout error:', message)
    return jsonResponse({ success: false, error: message }, status)
  }
})
