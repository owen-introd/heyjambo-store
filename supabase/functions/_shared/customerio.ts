type CustomerIoRegion = 'us' | 'eu'
type CustomerIoChannel = 'email' | 'inapp' | 'push' | 'sms'
const CUSTOMER_IO_TIMEOUT_MS = 3000
const VERIFIED_MAIL_FROM = 'Jessica from FoundersNest <jessica@foundersnest.io>'
const ALLOWED_SENDER_DOMAINS = ['@foundersnest.io']
const CUSTOMERIO_MESSAGE_CATEGORIES = new Set([
  'authentication',
  'strictly_transactional',
  'product_notification',
  'funding_alert',
  'brief',
  'lifecycle',
  'marketing',
  'internal_test',
])
// No Edge Function currently owns an approved unsubscribe bypass. Server-only
// billing and commerce exceptions are enforced in src/services/customerio.js.
const CUSTOMERIO_UNSUBSCRIBE_BYPASS_OWNERS = new Set<string>()

export type CustomerIoMessageCategory =
  | 'authentication'
  | 'strictly_transactional'
  | 'product_notification'
  | 'funding_alert'
  | 'brief'
  | 'lifecycle'
  | 'marketing'
  | 'internal_test'

export type CustomerIoConsentOptions = {
  messageCategory?: CustomerIoMessageCategory
  allowUnsubscribedTransactional?: boolean
  consentOwner?: 'billing' | 'commerce'
  recipientSubscriptionStatus?: 'subscribed' | 'unsubscribed' | 'unknown'
}

export type CustomerIoUser = {
  id: string
  email?: string
  name?: string
  createdAt?: string
  attributes?: Record<string, unknown>
}

export type CustomerIoResult<T = Record<string, unknown>> = {
  ok: boolean
  status: number
  data: T | null
  error: string | null
  requestId: string | null
}

function text(value: unknown, max = 4000): string {
  return String(value ?? '').trim().slice(0, max)
}

export function resolveCustomerIoConsent(
  options: CustomerIoConsentOptions = {},
): {
  messageCategory: CustomerIoMessageCategory
  recipientSubscriptionStatus: 'subscribed' | 'unsubscribed' | 'unknown'
  unsubscribeBypassRequested: boolean
  unsubscribeBypassAllowed: boolean
  suppressionDecision:
    | 'suppressed_locally'
    | 'transactional_bypass_allowed'
    | 'customerio_subscription_enforced'
  sendToUnsubscribed: boolean
  suppressLocally: boolean
} {
  const requestedCategory = text(options.messageCategory, 80)
  const messageCategory = (
    CUSTOMERIO_MESSAGE_CATEGORIES.has(requestedCategory)
      ? requestedCategory
      : 'product_notification'
  ) as CustomerIoMessageCategory
  const owner = text(options.consentOwner, 80)
  const unsubscribeBypassRequested = options.allowUnsubscribedTransactional === true
  const unsubscribeBypassAllowed =
    unsubscribeBypassRequested &&
    messageCategory === 'strictly_transactional' &&
    CUSTOMERIO_UNSUBSCRIBE_BYPASS_OWNERS.has(owner)
  const subscriptionStatus = text(options.recipientSubscriptionStatus, 40)
  const recipientSubscriptionStatus = (
    ['subscribed', 'unsubscribed', 'unknown'].includes(subscriptionStatus)
      ? subscriptionStatus
      : 'unknown'
  ) as 'subscribed' | 'unsubscribed' | 'unknown'
  const suppressLocally =
    recipientSubscriptionStatus === 'unsubscribed' && !unsubscribeBypassAllowed

  return {
    messageCategory,
    recipientSubscriptionStatus,
    unsubscribeBypassRequested,
    unsubscribeBypassAllowed,
    suppressionDecision: suppressLocally
      ? 'suppressed_locally'
      : unsubscribeBypassAllowed
        ? 'transactional_bypass_allowed'
        : 'customerio_subscription_enforced',
    sendToUnsubscribed: unsubscribeBypassAllowed,
    suppressLocally,
  }
}

function emailAddress(value: unknown): string {
  const normalized = text(value, 320).toLowerCase()
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized) ? normalized : ''
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function firstText(
  payload: Record<string, unknown>,
  keys: string[],
  max = 4000,
): string {
  for (const key of keys) {
    const value = text(payload[key], max)
    if (value) return value
  }
  return ''
}

function firstNumber(
  payload: Record<string, unknown>,
  keys: string[],
): number | null {
  for (const key of keys) {
    const value = Number(payload[key])
    if (Number.isFinite(value)) return value
  }
  return null
}

function amountFromCents(value: unknown): string {
  if (value === null || typeof value === 'undefined' || value === '') return ''
  const cents = Number(value)
  if (!Number.isFinite(cents)) return ''
  return (cents / 100).toFixed(2)
}

function appBaseUrl(): string {
  return text(
    Deno.env.get('APP_BASE_URL') ??
      Deno.env.get('APP_URL') ??
      Deno.env.get('VITE_APP_URL') ??
      'https://app.foundersnest.io',
    500,
  ).replace(/\/+$/, '')
}

function appUrl(path = ''): string {
  const base = appBaseUrl()
  const normalizedPath = text(path, 500)
  if (!normalizedPath) return base
  return `${base}${normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`}`
}

function billingUrl(): string {
  return text(Deno.env.get('BILLING_PORTAL_URL') ?? '', 1000) || appUrl('/settings/billing')
}

function isoOrText(value: unknown): string {
  const normalized = text(value, 120)
  if (!normalized) return ''
  const parsed = new Date(normalized).getTime()
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) return normalized
  return new Date(parsed).toISOString()
}

function datePlusDays(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}

function firstName(value: unknown, fallbackEmail?: unknown): string {
  const direct = text(value, 200).split(/\s+/).filter(Boolean)[0]
  if (direct) return direct
  const fromEmail = emailAddress(fallbackEmail)
  if (fromEmail) return fromEmail.split('@')[0] || 'there'
  return 'there'
}

function withoutEnvelopeKeys(payload: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(payload)) {
    if (key === 'customer' || key === 'trigger') continue
    next[key] = value
  }
  return next
}

function mergeMissing(
  target: Record<string, unknown>,
  values: Record<string, unknown>,
): void {
  for (const [key, value] of Object.entries(values)) {
    if (text(target[key], 4000)) continue
    const stringValue = text(value, 4000)
    if (stringValue) target[key] = value
  }
}

function requiredMissing(
  values: Record<string, unknown>,
  keys: string[],
): string[] {
  return keys.filter((key) => !text(values[key], 4000))
}

function customerIoAdapterError(
  templateId: string,
  missing: string[],
): CustomerIoResult {
  return {
    ok: false,
    status: 400,
    data: null,
    error: `Customer.io template ${templateId} is missing required message_data fields: ${missing.join(', ')}`,
    requestId: null,
  }
}

function buildCustomerIoMessageData(
  templateId: string,
  userId: string,
  payload: Record<string, unknown> = {},
): { ok: true; data: Record<string, unknown> } | { ok: false; missing: string[] } {
  const base = isRecord(payload) ? payload : {}
  const flat = withoutEnvelopeKeys(base)
  const existingCustomer = isRecord(base.customer) ? base.customer : {}
  const existingTrigger = isRecord(base.trigger) ? base.trigger : {}
  const trigger: Record<string, unknown> = {
    ...flat,
    ...existingTrigger,
  }
  const customer: Record<string, unknown> = {
    ...existingCustomer,
  }
  const recipientEmail =
    emailAddress(customer.email) ||
    emailAddress(flat.email) ||
    emailAddress(flat.to) ||
    emailAddress(flat.customer_email) ||
    emailAddress(flat.billing_email) ||
    emailAddress(userId)
  const amount =
    firstText(trigger, ['amount', 'amount_paid', 'failed_amount', 'final_amount']) ||
    amountFromCents(firstNumber(trigger, ['amount_cents', 'amount_due_cents', 'amount_paid_cents']))
  const planName =
    firstText(customer, ['plan_name', 'plan']) ||
    firstText(trigger, ['plan_name', 'plan_id', 'plan'], 200)

  mergeMissing(customer, {
    id: userId,
    email: recipientEmail,
    first_name: firstName(
      firstText(customer, ['first_name', 'name']) ||
        firstText(trigger, ['first_name', 'customer_name', 'name']),
      recipientEmail,
    ),
    plan: firstText(customer, ['plan', 'plan_name']) ||
      firstText(trigger, ['plan', 'plan_id', 'plan_name'], 200),
    plan_name: planName,
    dashboard_url: appUrl(),
  })

  mergeMissing(trigger, {
    amount,
    requested_at: isoOrText(firstText(trigger, ['requested_at'])) || new Date().toISOString(),
    charged_date: isoOrText(firstText(trigger, ['charged_date', 'billing_date', 'paid_at', 'purchased_at'])),
    failed_date: isoOrText(firstText(trigger, ['failed_date', 'billing_date'])),
    cancelled_date: isoOrText(firstText(trigger, ['cancelled_date', 'canceled_at', 'cancelled_at'])),
    receipt_number: firstText(trigger, ['receipt_number', 'invoice_number', 'invoice_id', 'stripe_invoice_id']),
    invoice_link: firstText(trigger, ['invoice_link', 'invoice_url', 'hosted_invoice_url']),
    manage_billing_url: firstText(trigger, ['manage_billing_url', 'billing_url']) || billingUrl(),
    update_payment_url: firstText(trigger, ['update_payment_url', 'billing_url']) || billingUrl(),
    billing_cycle: firstText(trigger, ['billing_cycle', 'cycle']) || 'current period',
    next_billing_date: isoOrText(firstText(trigger, ['next_billing_date', 'renewal_date'])) || 'See Billing',
    card_brand: firstText(trigger, ['card_brand', 'payment_method_brand']) || 'card',
    card_last4: firstText(trigger, ['card_last4', 'payment_method_last4']) || 'on file',
    attempt_number: firstText(trigger, ['attempt_number', 'failure_count', 'attempt_count']) || '1',
    failure_reason: firstText(trigger, ['failure_reason', 'invoice_status', 'status']) || 'payment_failed',
    retry_days: firstText(trigger, ['retry_days']) || '7',
    next_retry_date: isoOrText(firstText(trigger, ['next_retry_date'])) || datePlusDays(7),
    suspension_date: isoOrText(firstText(trigger, ['suspension_date'])) || datePlusDays(2),
    reactivate_url: firstText(trigger, ['reactivate_url']) || billingUrl(),
    access_end_date: isoOrText(firstText(trigger, ['access_end_date', 'period_end', 'current_period_end'])) || 'See Billing',
    final_amount: firstText(trigger, ['final_amount']) || amount,
    final_charge_date: isoOrText(firstText(trigger, ['final_charge_date', 'access_end_date', 'period_end'])) || 'See Billing',
    dashboard_url: firstText(trigger, ['dashboard_url']) || 'https://app.foundersnest.io/dashboard',
  })

  if (templateId === '30') {
    mergeMissing(customer, {
      amount_paid: firstText(customer, ['amount_paid']) ||
        firstText(trigger, ['amount_paid']) ||
        (amount ? `$${amount.replace(/^\$/, '')}` : ''),
      order_id: firstText(customer, ['order_id']) ||
        firstText(trigger, ['order_id', 'playbook_order_id']),
      playbook_download_url: firstText(customer, ['playbook_download_url']) ||
        firstText(trigger, ['playbook_download_url', 'download_url']),
      referral_code: firstText(customer, ['referral_code']) ||
        firstText(trigger, ['referral_code']) ||
        firstText(customer, ['id'], 120),
    })
  }

  if (templateId === '13') {
    mergeMissing(trigger, {
      reset_url: firstText(trigger, ['reset_url', 'resetUrl']),
      lock_url: firstText(trigger, ['lock_url', 'lockUrl']),
      ip_address: firstText(trigger, ['ip_address', 'ipAddress']),
      location: firstText(trigger, ['location']),
    })
  }

  const requiredByTemplate: Record<string, { customer?: string[]; trigger?: string[] }> = {
    '4': {
      customer: ['email', 'first_name'],
      trigger: ['dashboard_url'],
    },
    '13': {
      customer: ['email'],
      trigger: ['reset_url', 'lock_url', 'ip_address', 'location', 'requested_at'],
    },
    '17': {
      customer: ['dashboard_url', 'plan_name'],
      trigger: [
        'amount',
        'billing_cycle',
        'card_brand',
        'card_last4',
        'charged_date',
        'manage_billing_url',
        'next_billing_date',
        'receipt_number',
      ],
    },
    '18': {
      customer: ['first_name'],
      trigger: [
        'amount',
        'attempt_number',
        'card_brand',
        'card_last4',
        'failed_date',
        'failure_reason',
        'next_retry_date',
        'retry_days',
        'update_payment_url',
      ],
    },
    '19': {
      customer: ['first_name'],
      trigger: ['amount', 'card_brand', 'card_last4', 'suspension_date', 'update_payment_url'],
    },
    '20': {
      customer: ['first_name', 'plan_name'],
      trigger: [
        'access_end_date',
        'cancelled_date',
        'final_amount',
        'final_charge_date',
        'reactivate_url',
      ],
    },
    '30': {
      customer: ['amount_paid', 'first_name', 'order_id', 'playbook_download_url', 'referral_code'],
    },
  }
  const required = requiredByTemplate[templateId] ?? {}
  const missing = [
    ...requiredMissing(customer, required.customer ?? []).map((key) => `customer.${key}`),
    ...requiredMissing(trigger, required.trigger ?? []).map((key) => `trigger.${key}`),
  ]
  if (missing.length > 0) return { ok: false, missing }

  return {
    ok: true,
    data: {
      ...flat,
      ...trigger,
      customer,
      trigger,
    },
  }
}

function senderAddress(value: unknown): string {
  const normalized = text(value, 500)
  return normalized.includes('@') ? normalized : ''
}

function senderEmail(value: unknown): string {
  const normalized = senderAddress(value)
  if (!normalized) return ''
  const bracketMatch = normalized.match(/<([^>]+)>/)
  const candidate = bracketMatch ? bracketMatch[1] : normalized
  return emailAddress(candidate)
}

function mailFoundersNestSender(value: unknown): string {
  const normalized = senderAddress(value)
  if (!normalized) return ''
  return ALLOWED_SENDER_DOMAINS.some((domain) => senderEmail(normalized).endsWith(domain)) ? normalized : ''
}

function resolveRegion(): CustomerIoRegion {
  const value = text(Deno.env.get('CUSTOMERIO_REGION') ?? '', 10).toLowerCase()
  return value === 'eu' ? 'eu' : 'us'
}

function customerIoTrackBase(): string {
  return resolveRegion() === 'eu' ? 'https://track-eu.customer.io' : 'https://track.customer.io'
}

function customerIoApiBase(): string {
  return resolveRegion() === 'eu' ? 'https://api-eu.customer.io' : 'https://api.customer.io'
}

function customerIoSiteId(): string {
  return text(Deno.env.get('CUSTOMERIO_SITE_ID') ?? '', 200)
}

function normalizeAuthToken(value: string, scheme: CustomerIoAuthScheme): string {
  const pattern = scheme === 'basic' ? /^Basic\s+/i : /^Bearer\s+/i
  return value.replace(pattern, '').trim()
}

type CustomerIoAuthScheme = 'basic' | 'bearer'

function customerIoTrackApiKey(): string {
  return text(
    Deno.env.get('CUSTOMERIO_TRACK_API_KEY') ??
      Deno.env.get('CUSTOMERIO_API_KEY') ??
      '',
    500
  )
}

function customerIoTrackBasicAuthToken(): string {
  return normalizeAuthToken(text(Deno.env.get('CUSTOMERIO_TRACK_BASIC_AUTH') ?? '', 1000), 'basic')
}

function customerIoAppApiKey(): string {
  return normalizeAuthToken(
    text(
      Deno.env.get('CUSTOMERIO_APP_API_KEY') ??
        Deno.env.get('CUSTOMERIO_APP_BEARER') ??
        Deno.env.get('CUSTOMERIO_API_KEY') ??
        '',
      500
    ),
    'bearer'
  )
}

function customerIoDefaultFrom(): string {
  return (
    mailFoundersNestSender(Deno.env.get('CUSTOMERIO_FROM_EMAIL') ?? '') ||
    mailFoundersNestSender(Deno.env.get('DEFAULT_FROM_EMAIL') ?? '') ||
    VERIFIED_MAIL_FROM
  )
}

function basicAuthHeader(): string {
  const token = customerIoTrackBasicAuthToken()
  if (token) return `Basic ${token}`

  const siteId = customerIoSiteId()
  const apiKey = customerIoTrackApiKey()
  if (!siteId || !apiKey) return ''
  return `Basic ${btoa(`${siteId}:${apiKey}`)}`
}

function bearerAuthHeader(): string {
  const apiKey = customerIoAppApiKey()
  if (!apiKey) return ''
  return `Bearer ${apiKey}`
}

function requestSummary(path: string, init: RequestInit): Record<string, unknown> {
  const summary: Record<string, unknown> = {
    path,
    method: text(init.method || 'GET', 12).toUpperCase(),
    timeoutMs: CUSTOMER_IO_TIMEOUT_MS,
  }

  const rawBody = typeof init.body === 'string' ? init.body : ''
  if (!rawBody) return summary

  try {
    const parsed = JSON.parse(rawBody) as Record<string, unknown>
    const identifiers =
      parsed.identifiers && typeof parsed.identifiers === 'object'
        ? Object.keys(parsed.identifiers as Record<string, unknown>)
        : []
    const messageData =
      parsed.message_data && typeof parsed.message_data === 'object'
        ? Object.keys(parsed.message_data as Record<string, unknown>)
        : []

    if (parsed.to) summary.hasRecipient = true
    if (parsed.from) summary.hasSender = true
    if (parsed.subject) summary.hasSubject = true
    if (parsed.transactional_message_id) {
      summary.transactionalMessageId = text(parsed.transactional_message_id, 120)
    }
    if (parsed.trigger_name) summary.triggerName = text(parsed.trigger_name, 120)
    if (parsed.customer_id) summary.hasCustomerId = true
    if (identifiers.length > 0) summary.identifiers = identifiers
    if (messageData.length > 0) summary.messageDataKeys = messageData
    if (parsed.body) summary.hasHtmlBody = true
    if (parsed.body_plain) summary.hasPlainBody = true
  } catch {
    summary.bodyBytes = rawBody.length
  }

  return summary
}

function logCustomerIo(
  level: 'info' | 'warn' | 'error',
  event: 'request' | 'response' | 'failure' | 'suppression',
  detail: Record<string, unknown>
) {
  const logger = level === 'error' ? console.error : level === 'warn' ? console.warn : console.info
  logger(`[customerio] ${event}`, detail)
}

function withTimeout(signal?: AbortSignal | null): AbortSignal {
  if (!signal) return AbortSignal.timeout(CUSTOMER_IO_TIMEOUT_MS)

  const controller = new AbortController()
  const timeout = setTimeout(() => {
    controller.abort(new DOMException('Customer.io request timed out', 'TimeoutError'))
  }, CUSTOMER_IO_TIMEOUT_MS)

  const abortFromParent = () => {
    clearTimeout(timeout)
    controller.abort(signal.reason)
  }

  if (signal.aborted) {
    abortFromParent()
  } else {
    signal.addEventListener('abort', abortFromParent, { once: true })
  }

  controller.signal.addEventListener(
    'abort',
    () => {
      clearTimeout(timeout)
      signal.removeEventListener('abort', abortFromParent)
    },
    { once: true },
  )

  return controller.signal
}

async function parseResponseBody(response: Response): Promise<{
  body: Record<string, unknown> | null
  raw: string
  empty: boolean
}> {
  const raw = await response.text().catch(() => '')
  const trimmed = raw.trim()
  if (!trimmed) {
    return { body: null, raw, empty: true }
  }

  try {
    return { body: JSON.parse(trimmed) as Record<string, unknown>, raw, empty: false }
  } catch {
    return { body: null, raw, empty: false }
  }
}

function resultFrom(
  status: number,
  body: Record<string, unknown> | null,
  requestId: string | null,
  fallbackError: string,
  options: { raw?: string; requireBody?: boolean } = {}
): CustomerIoResult {
  const raw = text(options.raw ?? '', 8000)
  if (status >= 200 && status < 300 && options.requireBody && !raw) {
    return {
      ok: false,
      status,
      data: body,
      error: 'Customer.io response body was empty',
      requestId,
    }
  }

  if (status >= 200 && status < 300) {
    return { ok: true, status, data: body, error: null, requestId }
  }

  const meta = body && typeof body.meta === 'object' && body.meta ? (body.meta as Record<string, unknown>) : {}
  const nestedError =
    body && typeof body === 'object'
      ? text((body.error as { message?: unknown })?.message, 800) ||
        text(body.error_message, 800) ||
        text(body.message, 800) ||
        text(meta.error, 800)
      : ''

  return {
    ok: false,
    status,
    data: body,
    error: nestedError || fallbackError,
    requestId,
  }
}

function requireCustomerIoTrackConfig(): CustomerIoResult | null {
  if (!customerIoTrackBasicAuthToken() && (!customerIoSiteId() || !customerIoTrackApiKey())) {
    return {
      ok: false,
      status: 500,
      data: null,
      error: 'CUSTOMERIO_SITE_ID or CUSTOMERIO_TRACK_API_KEY not configured',
      requestId: null,
    }
  }
  return null
}

function requireCustomerIoAppConfig(): CustomerIoResult | null {
  if (!customerIoAppApiKey()) {
    return {
      ok: false,
      status: 500,
      data: null,
      error: 'CUSTOMERIO_APP_API_KEY not configured',
      requestId: null,
    }
  }
  return null
}

async function trackRequest(
  path: string,
  init: RequestInit
): Promise<CustomerIoResult> {
  const missingConfig = requireCustomerIoTrackConfig()
  if (missingConfig) return missingConfig

  const summary = requestSummary(path, init)
  logCustomerIo('info', 'request', { api: 'track', ...summary, authScheme: 'basic' })

  try {
    const response = await fetch(`${customerIoTrackBase()}${path}`, {
      ...init,
      signal: withTimeout(init.signal),
      headers: {
        Authorization: basicAuthHeader(),
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    })
    const parsed = await parseResponseBody(response)
    const requestId = response.headers.get('x-request-id')
    const result = resultFrom(
      response.status,
      parsed.body,
      requestId,
      `Customer.io track request failed (${response.status})`,
      { raw: parsed.raw },
    )
    logCustomerIo(result.ok ? 'info' : 'warn', 'response', {
      api: 'track',
      ...summary,
      status: response.status,
      requestId,
      ok: result.ok,
      error: result.error,
    })
    return result
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError'
    logCustomerIo('error', 'failure', {
      api: 'track',
      ...summary,
      status: timedOut ? 504 : 500,
      error: message,
    })
    return {
      ok: false,
      status: timedOut ? 504 : 500,
      data: null,
      error: timedOut ? 'Customer.io track request timed out after 3000ms' : message,
      requestId: null,
    }
  }
}

async function appApiRequest(
  path: string,
  init: RequestInit,
  options: { requireBody?: boolean; logContext?: Record<string, unknown> } = {}
): Promise<CustomerIoResult> {
  const missingConfig = requireCustomerIoAppConfig()
  if (missingConfig) return missingConfig

  const url = `${customerIoApiBase()}${path}`
  const sharedHeaders = {
    'Content-Type': 'application/json',
    ...(init.headers ?? {}),
  }

  // App API auth can vary by endpoint/account configuration.
  // Try Bearer first, then fall back to Basic.
  for (const authorization of [bearerAuthHeader(), basicAuthHeader()]) {
    if (!authorization) continue
    const authScheme = authorization.startsWith('Bearer ') ? 'bearer' : 'basic'
    const summary = { ...requestSummary(path, init), ...(options.logContext ?? {}) }
    logCustomerIo('info', 'request', { api: 'app', ...summary, authScheme })

    try {
      const response = await fetch(url, {
        ...init,
        signal: withTimeout(init.signal),
        headers: {
          ...sharedHeaders,
          Authorization: authorization,
        },
      })
      const parsed = await parseResponseBody(response)
      const requestId = response.headers.get('x-request-id')
      const result = resultFrom(
        response.status,
        parsed.body,
        requestId,
        `Customer.io API request failed (${response.status})`,
        { raw: parsed.raw, requireBody: options.requireBody },
      )
      logCustomerIo(result.ok ? 'info' : 'warn', 'response', {
        api: 'app',
        ...summary,
        authScheme,
        status: response.status,
        requestId,
        ok: result.ok,
        error: result.error,
      })
      if (response.status !== 401 && response.status !== 403) {
        return result
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const timedOut = error instanceof DOMException && error.name === 'TimeoutError'
      logCustomerIo('error', 'failure', {
        api: 'app',
        ...summary,
        authScheme,
        status: timedOut ? 504 : 500,
        error: message,
      })
      return {
        ok: false,
        status: timedOut ? 504 : 500,
        data: null,
        error: timedOut ? 'Customer.io API request timed out after 3000ms' : message,
        requestId: null,
      }
    }
  }

  return {
    ok: false,
    status: 403,
    data: null,
    error: 'Customer.io API authentication failed',
    requestId: null,
  }
}

function createdAtUnix(createdAt?: string): number | null {
  if (!createdAt) return null
  const value = new Date(createdAt).getTime()
  if (!Number.isFinite(value) || Number.isNaN(value) || value <= 0) return null
  return Math.floor(value / 1000)
}

export function isCustomerIoConfigured(): boolean {
  return Boolean((customerIoTrackBasicAuthToken() || (customerIoSiteId() && customerIoTrackApiKey())) && customerIoAppApiKey())
}

export function customerIoRegion(): CustomerIoRegion {
  return resolveRegion()
}

export async function identifyUser(user: CustomerIoUser): Promise<CustomerIoResult> {
  const userId = text(user.id, 120)
  if (!userId) {
    return {
      ok: false,
      status: 400,
      data: null,
      error: 'user.id is required',
      requestId: null,
    }
  }

  const payload: Record<string, unknown> = {
    ...(user.email ? { email: text(user.email, 320) } : {}),
    ...(user.name ? { name: text(user.name, 200) } : {}),
    ...(createdAtUnix(user.createdAt) ? { created_at: createdAtUnix(user.createdAt) } : {}),
    ...(user.attributes && typeof user.attributes === 'object' ? user.attributes : {}),
  }

  return trackRequest(`/api/v1/customers/${encodeURIComponent(userId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function trackEvent(
  eventName: string,
  userId: string,
  payload: Record<string, unknown> = {}
): Promise<CustomerIoResult> {
  const normalizedEventName = text(eventName, 120)
  const normalizedUserId = text(userId, 120)
  if (!normalizedEventName || !normalizedUserId) {
    return {
      ok: false,
      status: 400,
      data: null,
      error: 'eventName and userId are required',
      requestId: null,
    }
  }

  return trackRequest(`/api/v1/customers/${encodeURIComponent(normalizedUserId)}/events`, {
    method: 'POST',
    body: JSON.stringify({
      name: normalizedEventName,
      data: payload ?? {},
    }),
  })
}

function channelPath(channel: CustomerIoChannel): string {
  if (channel === 'email') return '/v1/send/email'
  if (channel === 'inapp') return '/v1/send/in-app'
  if (channel === 'push') return '/v1/send/push'
  return '/v1/send/sms'
}

function messageReference(templateId: string): Record<string, string> {
  const normalizedTemplateId = text(templateId, 200)
  if (!normalizedTemplateId) return {}
  return /^\d+$/.test(normalizedTemplateId)
    ? { transactional_message_id: normalizedTemplateId }
    : { trigger_name: normalizedTemplateId }
}

async function sendByChannel(
  channel: CustomerIoChannel,
  templateId: string,
  userId: string,
  payload: Record<string, unknown> = {}
): Promise<CustomerIoResult> {
  const normalizedTemplateId = text(templateId, 200)
  const normalizedUserId = text(userId, 120)
  if (!normalizedTemplateId || !normalizedUserId) {
    return {
      ok: false,
      status: 400,
      data: null,
      error: 'templateId and userId are required',
      requestId: null,
    }
  }

  const recipientEmail =
    channel === 'email'
      ? emailAddress(payload.to) ||
        emailAddress(payload.email) ||
        emailAddress(payload.recipient_email) ||
        emailAddress(payload.invitee_email) ||
        emailAddress(normalizedUserId)
      : ''
  const fromAddress =
    channel === 'email'
      ? senderAddress(payload.from) || customerIoDefaultFrom()
      : ''

  if (channel === 'email' && !recipientEmail) {
    return {
      ok: false,
      status: 400,
      data: null,
      error: 'email channel requires payload.email or an email-shaped userId',
      requestId: null,
    }
  }

  const consent = resolveCustomerIoConsent(payload as CustomerIoConsentOptions)
  const consentLog = {
    messageCategory: consent.messageCategory,
    recipientSubscriptionStatus: consent.recipientSubscriptionStatus,
    unsubscribeBypassRequested: consent.unsubscribeBypassRequested,
    unsubscribeBypassAllowed: consent.unsubscribeBypassAllowed,
    suppressionDecision: consent.suppressionDecision,
  }
  if (channel === 'email' && consent.suppressLocally) {
    logCustomerIo('info', 'suppression', { api: 'app', ...consentLog })
    return {
      ok: true,
      status: 202,
      data: { suppressed: true, reason: 'recipient_unsubscribed', ...consentLog },
      error: null,
      requestId: null,
    }
  }
  const customerIoPayload = { ...payload }
  delete customerIoPayload.messageCategory
  delete customerIoPayload.allowUnsubscribedTransactional
  delete customerIoPayload.consentOwner
  delete customerIoPayload.recipientSubscriptionStatus

  const messageData = buildCustomerIoMessageData(
    normalizedTemplateId,
    normalizedUserId,
    customerIoPayload,
  )
  if (!messageData.ok) {
    return customerIoAdapterError(normalizedTemplateId, messageData.missing)
  }

  return appApiRequest(channelPath(channel), {
    method: 'POST',
    body: JSON.stringify({
      ...messageReference(normalizedTemplateId),
      ...(channel === 'email' ? { to: recipientEmail } : {}),
      ...(channel === 'email' ? { from: fromAddress } : {}),
      ...(channel === 'email'
        ? { send_to_unsubscribed: consent.sendToUnsubscribed }
        : {}),
      identifiers: { id: normalizedUserId },
      message_data: messageData.data,
    }),
  }, {
    requireBody: channel === 'email',
    logContext: channel === 'email' ? consentLog : {},
  })
}

export async function sendTransactionalEmail(
  templateId: string,
  userId: string,
  payload: Record<string, unknown> = {}
): Promise<CustomerIoResult> {
  return sendByChannel('email', templateId, userId, payload)
}

export async function sendDirectEmail(
  userId: string,
  payload: {
    to?: unknown
    from?: unknown
    subject?: unknown
    body?: unknown
    bodyPlain?: unknown
    identifiers?: Record<string, unknown>
    messageData?: Record<string, unknown>
  } & CustomerIoConsentOptions,
): Promise<CustomerIoResult> {
  const normalizedUserId = text(userId, 120) || emailAddress(payload.to)
  const recipientEmail = emailAddress(payload.to)
  const subject = text(payload.subject, 200)
  const body = text(payload.body, 50_000)
  const bodyPlain = text(payload.bodyPlain, 50_000)
  const from = senderAddress(payload.from) || customerIoDefaultFrom()
  const identifiers =
    payload.identifiers && typeof payload.identifiers === 'object'
      ? payload.identifiers
      : {}
  const messageData =
    payload.messageData && typeof payload.messageData === 'object'
      ? payload.messageData
      : {}

  if (!normalizedUserId || !recipientEmail || !subject || (!body && !bodyPlain)) {
    return {
      ok: false,
      status: 400,
      data: null,
      error: 'userId, to, subject, and body/bodyPlain are required',
      requestId: null,
    }
  }

  const consent = resolveCustomerIoConsent(payload)
  const consentLog = {
    messageCategory: consent.messageCategory,
    recipientSubscriptionStatus: consent.recipientSubscriptionStatus,
    unsubscribeBypassRequested: consent.unsubscribeBypassRequested,
    unsubscribeBypassAllowed: consent.unsubscribeBypassAllowed,
    suppressionDecision: consent.suppressionDecision,
  }
  if (consent.suppressLocally) {
    logCustomerIo('info', 'suppression', { api: 'app', ...consentLog })
    return {
      ok: true,
      status: 202,
      data: { suppressed: true, reason: 'recipient_unsubscribed', ...consentLog },
      error: null,
      requestId: null,
    }
  }

  return appApiRequest(
    channelPath('email'),
    {
      method: 'POST',
      body: JSON.stringify({
        to: recipientEmail,
        from,
        subject,
        ...(body ? { body } : {}),
        ...(bodyPlain ? { body_plain: bodyPlain } : {}),
        identifiers: { id: normalizedUserId, ...identifiers },
        message_data: messageData,
        send_to_unsubscribed: consent.sendToUnsubscribed,
      }),
    },
    { requireBody: true, logContext: consentLog },
  )
}

export async function sendInAppMessage(
  templateId: string,
  userId: string,
  payload: Record<string, unknown> = {}
): Promise<CustomerIoResult> {
  return sendByChannel('inapp', templateId, userId, payload)
}

export async function sendPushNotification(
  templateId: string,
  userId: string,
  payload: Record<string, unknown> = {}
): Promise<CustomerIoResult> {
  return sendByChannel('push', templateId, userId, payload)
}

export async function sendSms(
  templateId: string,
  userId: string,
  payload: Record<string, unknown> = {}
): Promise<CustomerIoResult> {
  return sendByChannel('sms', templateId, userId, payload)
}
