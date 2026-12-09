import { TrackClient, RegionUS } from 'customerio-node'

const APP_API_BASE =
  (process.env.CUSTOMERIO_REGION || process.env.CIO_REGION || 'us').toLowerCase() === 'eu'
    ? 'https://api-eu.customer.io/v1'
    : 'https://api.customer.io/v1'
const APP_API_TIMEOUT_MS = 3000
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
const CUSTOMERIO_UNSUBSCRIBE_BYPASS_OWNERS = new Set(['billing', 'commerce'])

const TRACK_SITE_ID = resolveEnv('CIO_SITE_ID', 'CUSTOMERIO_SITE_ID')
const TRACK_API_KEY = resolveEnv('CIO_TRACK_KEY', 'CUSTOMERIO_TRACK_API_KEY')
const APP_API_KEY = resolveEnv('CIO_APP_KEY', 'CUSTOMERIO_APP_API_KEY', 'CUSTOMERIO_APP_BEARER')

const IDENTITY_ATTRIBUTE_ALIASES = {
  email: 'email',
  firstName: 'first_name',
  first_name: 'first_name',
  name: 'name',
  signupSource: 'signup_source',
  signup_source: 'signup_source',
  activated: 'activated',
  activatedAt: 'activated_at',
  activated_at: 'activated_at',
  planName: 'plan_name',
  plan_name: 'plan_name',
  planPrice: 'plan_price',
  plan_price: 'plan_price',
  telegramConnected: 'telegram_connected',
  telegram_connected: 'telegram_connected',
  telegramId: 'telegram_id',
  telegram_id: 'telegram_id',
  profileCompletePct: 'profile_complete_pct',
  profile_complete_pct: 'profile_complete_pct',
  lastLoginDays: 'last_login_days',
  last_login_days: 'last_login_days',
  totalMatches: 'total_matches',
  total_matches: 'total_matches',
  applicationsSubmitted: 'applications_submitted',
  applications_submitted: 'applications_submitted',
  pipelineValue: 'pipeline_value',
  pipeline_value: 'pipeline_value',
  leaderboardRank: 'leaderboard_rank',
  leaderboard_rank: 'leaderboard_rank',
  referralCode: 'referral_code',
  referral_code: 'referral_code',
  totalReferrals: 'total_referrals',
  total_referrals: 'total_referrals',
  signupDate: 'signup_date',
  signup_date: 'signup_date',
  createdAt: 'created_at',
  created_at: 'created_at',
  stage: 'stage',
  sector: 'sector',
  country: 'country',
  websiteUrl: 'website_url',
  website_url: 'website_url',
  fundingAsk: 'funding_ask',
  funding_ask: 'funding_ask',
  weeklyMatches: 'weekly_matches',
  weekly_matches: 'weekly_matches',
  weeklyApps: 'weekly_apps',
  weekly_apps: 'weekly_apps',
  weeklyRank: 'weekly_rank',
  weekly_rank: 'weekly_rank',
  ambassadorStatus: 'ambassador_status',
  ambassador_status: 'ambassador_status',
  ambassadorCode: 'ambassador_code',
  ambassador_code: 'ambassador_code',
  playbookPurchased: 'playbook_purchased',
  playbook_purchased: 'playbook_purchased',
  playbookDownloadUrl: 'playbook_download_url',
  playbook_download_url: 'playbook_download_url',
  accountPaused: 'account_paused',
  account_paused: 'account_paused',
  pausedAt: 'paused_at',
  paused_at: 'paused_at',
  nextBillingDate: 'next_billing_date',
  next_billing_date: 'next_billing_date',
}

function resolveEnv(...keys) {
  for (const key of keys) {
    const value = process.env[key]
    if (value !== undefined && value !== null && `${value}`.trim()) {
      return `${value}`.trim()
    }
  }

  return ''
}

function text(value, max = 4000) {
  return `${value ?? ''}`.trim().slice(0, max)
}

export function resolveCustomerIoConsent({
  messageCategory,
  allowUnsubscribedTransactional,
  consentOwner,
  recipientSubscriptionStatus,
} = {}) {
  const requestedCategory = text(messageCategory, 80)
  const category = CUSTOMERIO_MESSAGE_CATEGORIES.has(requestedCategory)
    ? requestedCategory
    : 'product_notification'
  const owner = text(consentOwner, 80)
  const bypassRequested = allowUnsubscribedTransactional === true
  const bypassAllowed =
    bypassRequested &&
    category === 'strictly_transactional' &&
    CUSTOMERIO_UNSUBSCRIBE_BYPASS_OWNERS.has(owner)
  const subscriptionStatus = ['subscribed', 'unsubscribed', 'unknown'].includes(
    recipientSubscriptionStatus,
  )
    ? recipientSubscriptionStatus
    : 'unknown'
  const suppressLocally = subscriptionStatus === 'unsubscribed' && !bypassAllowed

  return {
    messageCategory: category,
    recipientSubscriptionStatus: subscriptionStatus,
    unsubscribeBypassRequested: bypassRequested,
    unsubscribeBypassAllowed: bypassAllowed,
    suppressionDecision: suppressLocally
      ? 'suppressed_locally'
      : bypassAllowed
        ? 'transactional_bypass_allowed'
        : 'customerio_subscription_enforced',
    sendToUnsubscribed: bypassAllowed,
    suppressLocally,
  }
}

function emailAddress(value) {
  const normalized = text(value, 320).toLowerCase()
  return /^\S+@\S+\.\S+$/.test(normalized) ? normalized : ''
}

function senderAddress(value) {
  const normalized = text(value, 500)
  return normalized.includes('@') ? normalized : ''
}

function senderEmail(value) {
  const normalized = senderAddress(value)
  if (!normalized) return ''
  const bracketMatch = normalized.match(/<([^>]+)>/)
  const candidate = bracketMatch ? bracketMatch[1] : normalized
  return emailAddress(candidate)
}

function mailFoundersNestSender(value) {
  const normalized = senderAddress(value)
  if (!normalized) return ''
  return ALLOWED_SENDER_DOMAINS.some((domain) => senderEmail(normalized).endsWith(domain)) ? normalized : ''
}

function customerIoDefaultFrom() {
  return (
    mailFoundersNestSender(resolveEnv('CUSTOMERIO_FROM_EMAIL', 'DEFAULT_FROM_EMAIL')) ||
    VERIFIED_MAIL_FROM
  )
}

function toSnakeCase(value) {
  return `${value}`
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s.-]+/g, '_')
    .replace(/__+/g, '_')
    .toLowerCase()
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function unixSeconds(value) {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 10_000_000_000 ? Math.floor(value / 1000) : Math.floor(value)
  }

  const timestamp = new Date(value).getTime()
  return Number.isFinite(timestamp) ? Math.floor(timestamp / 1000) : undefined
}

function toEventPayload(value) {
  if (Array.isArray(value)) {
    return value.map((item) => toEventPayload(item))
  }

  if (!isPlainObject(value)) {
    return value
  }

  return Object.entries(value).reduce((accumulator, [key, nestedValue]) => {
    accumulator[toSnakeCase(key)] = toEventPayload(nestedValue)
    return accumulator
  }, {})
}

function normalizeIdentifyAttributes(attributes = {}) {
  const normalized = {}

  for (const [key, value] of Object.entries(attributes)) {
    if (value === undefined) continue

    const mappedKey = IDENTITY_ATTRIBUTE_ALIASES[key] || toSnakeCase(key)

    if (mappedKey === 'created_at') {
      const createdAt = unixSeconds(value)
      if (createdAt !== undefined) normalized.created_at = createdAt
      continue
    }

    if (mappedKey === 'signup_date') {
      normalized.signup_date = value
      const createdAt = unixSeconds(value)
      if (createdAt !== undefined && normalized.created_at === undefined) {
        normalized.created_at = createdAt
      }
      continue
    }

    normalized[mappedKey] = isPlainObject(value) || Array.isArray(value) ? toEventPayload(value) : value
  }

  if (!normalized.first_name && typeof normalized.name === 'string' && normalized.name.trim()) {
    normalized.first_name = normalized.name.trim().split(/\s+/)[0]
  }

  return normalized
}

function numberValue(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }

  return undefined
}

function buildEvent(name, properties = {}) {
  return {
    name,
    data: toEventPayload(properties),
  }
}

async function parseJson(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

function requestSummary(path, body) {
  const summary = {
    path,
    timeoutMs: APP_API_TIMEOUT_MS,
  }

  if (!body || typeof body !== 'object') return summary

  if (body.to) summary.hasRecipient = true
  if (body.from) summary.hasSender = true
  if (body.subject) summary.hasSubject = true
  if (body.transactional_message_id) summary.transactionalMessageId = text(body.transactional_message_id, 120)
  if (body.trigger_name) summary.triggerName = text(body.trigger_name, 120)
  if (body.customer_id) summary.hasCustomerId = true
  if (body.identifiers && typeof body.identifiers === 'object') {
    summary.identifiers = Object.keys(body.identifiers)
  }
  if (body.message_data && typeof body.message_data === 'object') {
    summary.messageDataKeys = Object.keys(body.message_data)
  }
  if (body.body) summary.hasHtmlBody = true
  if (body.body_plain) summary.hasPlainBody = true
  return summary
}

function logCustomerIo(level, event, detail) {
  const logger = level === 'error' ? console.error : level === 'warn' ? console.warn : console.info
  logger(`[customerio] ${event}`, detail)
}

async function customerIoAppRequest(path, { method = 'GET', body, logContext = {} } = {}) {
  if (!APP_API_KEY) {
    throw new Error('Missing CIO_APP_KEY or CUSTOMERIO_APP_API_KEY')
  }

  const summary = { ...requestSummary(path, body), ...logContext }
  logCustomerIo('info', 'request', { api: 'app', method, ...summary })

  let response
  try {
    response = await fetch(`${APP_API_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${APP_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(APP_API_TIMEOUT_MS),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    logCustomerIo('error', 'failure', {
      api: 'app',
      method,
      ...summary,
      status: error instanceof DOMException && error.name === 'TimeoutError' ? 504 : 500,
      error: message,
    })
    throw new Error(
      error instanceof DOMException && error.name === 'TimeoutError'
        ? 'Customer.io App API request timed out after 3000ms'
        : message,
    )
  }

  const data = await parseJson(response)
  const requestId = response.headers.get('x-request-id')

  if (!response.ok) {
    const message =
      data?.meta?.error ||
      data?.error?.message ||
      data?.message ||
      `Customer.io App API request failed (${response.status})`
    logCustomerIo('warn', 'response', {
      api: 'app',
      method,
      ...summary,
      status: response.status,
      requestId,
      error: message,
    })
    throw new Error(message)
  }

  if (!data) {
    logCustomerIo('warn', 'response', {
      api: 'app',
      method,
      ...summary,
      status: response.status,
      requestId,
      error: 'Customer.io response body was empty',
    })
    throw new Error('Customer.io response body was empty')
  }

  logCustomerIo('info', 'response', {
    api: 'app',
    method,
    ...summary,
    status: response.status,
    requestId,
  })
  return data
}

/**
 * Send an email through Customer.io's App API.
 *
 * Supports either a stored transactional message via `transactionalMessageId`
 * or a raw subject/body payload for ad-hoc QA sends.
 */
export async function sendTransactionalMessage({
  transactionalMessageId,
  triggerName,
  to,
  identifiers,
  messageData = {},
  from,
  subject,
  body,
  bodyPlain,
  messageCategory = 'product_notification',
  allowUnsubscribedTransactional = false,
  consentOwner,
  recipientSubscriptionStatus = 'unknown',
}) {
  const consent = resolveCustomerIoConsent({
    messageCategory,
    allowUnsubscribedTransactional,
    consentOwner,
    recipientSubscriptionStatus,
  })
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
      suppressed: true,
      reason: 'recipient_unsubscribed',
      ...consentLog,
    }
  }

  const payload = {
    ...(transactionalMessageId ? { transactional_message_id: transactionalMessageId } : {}),
    ...(triggerName ? { trigger_name: triggerName } : {}),
    ...(to ? { to } : {}),
    from: mailFoundersNestSender(from) || customerIoDefaultFrom(),
    ...(subject ? { subject } : {}),
    ...(body ? { body } : {}),
    ...(bodyPlain ? { body_plain: bodyPlain } : {}),
    identifiers: identifiers || {},
    message_data: messageData || {},
    send_to_unsubscribed: consent.sendToUnsubscribed,
  }

  return customerIoAppRequest('/send/email', {
    method: 'POST',
    body: payload,
    logContext: consentLog,
  })
}

/**
 * Trigger a Customer.io campaign by numeric campaign id.
 */
export async function triggerCampaignById(campaignId, customerId, data = {}) {
  if (!campaignId) {
    throw new Error('campaignId is required')
  }

  return customerIoAppRequest(`/campaigns/${campaignId}/triggers`, {
    method: 'POST',
    body: {
      customer_id: customerId,
      data,
    },
  })
}

/**
 * Fetch a Customer.io customer profile using the App API.
 */
export async function getCustomerProfile(customerId) {
  if (!customerId) {
    throw new Error('customerId is required')
  }

  return customerIoAppRequest(`/customers/${encodeURIComponent(customerId)}`)
}

export class FoundersNestCIO {
  constructor({
    siteId = TRACK_SITE_ID,
    trackKey = TRACK_API_KEY,
    region = RegionUS,
    logger = console,
  } = {}) {
    this.siteId = siteId
    this.trackKey = trackKey
    this.region = region
    this.logger = logger
    this.client = siteId && trackKey ? new TrackClient(siteId, trackKey, { region }) : null
  }

  requireClient(method) {
    if (!this.client) {
      throw new Error(`[CIO] ${method} missing CIO_SITE_ID/CUSTOMERIO_SITE_ID or CIO_TRACK_KEY/CUSTOMERIO_TRACK_API_KEY`)
    }

    return this.client
  }

  async run(method, operation) {
    try {
      return await operation()
    } catch (error) {
      this.logger.error('[CIO]', method, error)
      throw error
    }
  }

  async recordLifecycleEvent(method, userId, eventName, properties = {}, identifyAttributes = {}) {
    return this.run(method, async () => {
      const client = this.requireClient(method)
      const trackResult = await client.track(userId, buildEvent(eventName, properties))
      const normalizedAttributes = normalizeIdentifyAttributes(identifyAttributes)

      if (Object.keys(normalizedAttributes).length) {
        await client.identify(userId, normalizedAttributes)
      }

      return trackResult
    })
  }

  /**
   * Upsert a Customer.io person on login, signup, or any attribute refresh.
   */
  async identify(userId, attributes = {}) {
    return this.run('identify', async () => {
      const client = this.requireClient('identify')
      return client.identify(userId, normalizeIdentifyAttributes(attributes))
    })
  }

  /**
   * Send any arbitrary Customer.io event.
   */
  async track(userId, eventName, properties = {}) {
    return this.run('track', async () => {
      const client = this.requireClient('track')
      return client.track(userId, buildEvent(eventName, properties))
    })
  }

  /**
   * Track a signup event and persist signup metadata.
   */
  async trackSignup(userId, { signupSource, referralCode = null, eventName = null } = {}) {
    return this.recordLifecycleEvent(
      'trackSignup',
      userId,
      'signup',
      {
        signup_source: signupSource,
        referral_code: referralCode,
        event_name: eventName,
        signed_up_at: Date.now(),
      },
      {
        signup_source: signupSource,
        referral_code: referralCode,
        signup_date: new Date().toISOString(),
      },
    )
  }

  /**
   * Mark a profile as activated.
   */
  async trackAccountActivated(userId) {
    return this.recordLifecycleEvent(
      'trackAccountActivated',
      userId,
      'account_activated',
      {
        activated_at: Date.now(),
      },
      {
        activated: true,
        activated_at: Date.now(),
      },
    )
  }

  /**
   * Track progress toward full profile completion.
   */
  async trackProfileCompleted(userId, { profileCompletePct } = {}) {
    return this.recordLifecycleEvent(
      'trackProfileCompleted',
      userId,
      'profile_completed',
      {
        profile_complete_pct: profileCompletePct,
      },
      {
        profile_complete_pct: profileCompletePct,
      },
    )
  }

  /**
   * Track when the first high-signal funding match becomes available.
   */
  async trackFirstMatchFound(userId, { matchCount, topMatchName, topMatchAmount, topMatchFit, topMatchDeadline } = {}) {
    return this.recordLifecycleEvent(
      'trackFirstMatchFound',
      userId,
      'first_match_found',
      {
        match_count: matchCount,
        top_match_name: topMatchName,
        top_match_amount: topMatchAmount,
        top_match_fit: topMatchFit,
        top_match_deadline: topMatchDeadline,
      },
      {
        total_matches: matchCount,
        top_match_name: topMatchName,
        top_match_amount: topMatchAmount,
        top_match_fit: topMatchFit,
        top_match_deadline: topMatchDeadline,
      },
    )
  }

  /**
   * Track a submitted application and update the known submission count when available.
   */
  async trackApplicationSubmitted(userId, { applicationName, isFirst, amount, reviewWindow, decisionDate, applicationsSubmitted, totalApplications } = {}) {
    return this.recordLifecycleEvent(
      'trackApplicationSubmitted',
      userId,
      'application_submitted',
      {
        application_name: applicationName,
        is_first: Boolean(isFirst),
        amount,
        review_window: reviewWindow,
        decision_date: decisionDate,
        submitted_at: Date.now(),
      },
      {
        applications_submitted:
          numberValue(applicationsSubmitted, totalApplications) ?? (isFirst ? 1 : undefined),
      },
    )
  }

  /**
   * Track a pipeline milestone and update leaderboard data when supplied.
   */
  async trackPipelineMilestone(userId, { milestoneValue, totalPipeline, totalApps, pipelineOpps, leaderboardRank } = {}) {
    return this.recordLifecycleEvent(
      'trackPipelineMilestone',
      userId,
      'pipeline_milestone',
      {
        milestone_value: milestoneValue,
        total_pipeline: totalPipeline,
        total_apps: totalApps,
        pipeline_opps: pipelineOpps,
        leaderboard_rank: leaderboardRank,
      },
      {
        pipeline_value: totalPipeline,
        applications_submitted: totalApps,
        leaderboard_rank: leaderboardRank,
      },
    )
  }

  /**
   * Track a deadline alert event.
   */
  async trackDeadlineApproaching(userId, { oppName, oppDeadline, oppAmount, oppFitScore, oppDraftUrl, hoursRemaining } = {}) {
    return this.recordLifecycleEvent('trackDeadlineApproaching', userId, 'deadline_approaching', {
      opp_name: oppName,
      opp_deadline: oppDeadline,
      opp_amount: oppAmount,
      opp_fit_score: oppFitScore,
      opp_draft_url: oppDraftUrl,
      hours_remaining: hoursRemaining,
    })
  }

  /**
   * Track a high-value funding match.
   */
  async trackHighValueMatch(userId, { matchName, matchAmount, matchFit, matchDeadline, matchDescription, daysLeft } = {}) {
    return this.recordLifecycleEvent('trackHighValueMatch', userId, 'high_value_match', {
      match_name: matchName,
      match_amount: matchAmount,
      match_fit_score: matchFit,
      match_deadline: matchDeadline,
      match_description: matchDescription,
      days_left: daysLeft,
    })
  }

  /**
   * Track that the free plan usage cap was hit.
   */
  async trackFreeLimitReached(userId, { freeUsage, freeLimit, lockedFeature } = {}) {
    return this.recordLifecycleEvent('trackFreeLimitReached', userId, 'free_limit_reached', {
      free_usage: freeUsage,
      free_limit: freeLimit,
      locked_feature: lockedFeature,
    })
  }

  /**
   * Track a referral signup on the referrer profile.
   */
  async trackReferralSignup(referrerId, { referredEmail, referredName, referredActivationUrl, referredLinkExpiry } = {}) {
    return this.recordLifecycleEvent('trackReferralSignup', referrerId, 'referral_signup', {
      referred_email: referredEmail,
      referred_name: referredName,
      referred_activation_url: referredActivationUrl,
      referred_link_expiry: referredLinkExpiry,
    })
  }

  /**
   * Track a successful referral activation and sync referral totals.
   */
  async trackReferralActivated(referrerId, { referredName, rewardUnlocked, totalReferrals, refsToNext, nextReward, referralProgressPct } = {}) {
    return this.recordLifecycleEvent(
      'trackReferralActivated',
      referrerId,
      'referral_activated',
      {
        referred_name: referredName,
        reward_unlocked: rewardUnlocked,
        total_referrals: totalReferrals,
        refs_to_next: refsToNext,
        next_reward: nextReward,
        referral_progress_pct: referralProgressPct,
      },
      {
        total_referrals: totalReferrals,
      },
    )
  }

  /**
   * Track leaderboard movement and persist the new rank.
   */
  async trackRankImproved(userId, { newRank, prevRank, rankChange, appsToNextRank, ranksToClimb } = {}) {
    return this.recordLifecycleEvent(
      'trackRankImproved',
      userId,
      'rank_improved',
      {
        new_rank: newRank,
        prev_rank: prevRank,
        rank_change: rankChange,
        apps_to_next_rank: appsToNextRank,
        ranks_to_climb: ranksToClimb,
      },
      {
        leaderboard_rank: newRank,
      },
    )
  }

  /**
   * Track ambassador approval and persist ambassador attributes.
   */
  async trackAmbassadorApproved(userId, { ambassadorCode, commissionRate, minPayout, ambassadorDashboardUrl } = {}) {
    return this.recordLifecycleEvent(
      'trackAmbassadorApproved',
      userId,
      'ambassador_approved',
      {
        ambassador_code: ambassadorCode,
        commission_rate: commissionRate,
        min_payout: minPayout,
        ambassador_dashboard_url: ambassadorDashboardUrl,
      },
      {
        ambassador_status: true,
        ambassador_code: ambassadorCode,
      },
    )
  }

  /**
   * Track a successful subscription start and update billing attributes.
   */
  async trackSubscriptionStarted(userId, { planName, amount, billingCycle, nextBillingDate, receiptNumber, chargedDate } = {}) {
    return this.recordLifecycleEvent(
      'trackSubscriptionStarted',
      userId,
      'subscription_started',
      {
        plan_name: planName,
        amount,
        billing_cycle: billingCycle,
        next_billing_date: nextBillingDate,
        receipt_number: receiptNumber,
        charged_date: chargedDate,
      },
      {
        plan_name: planName,
        plan_price: amount,
        billing_cycle: billingCycle,
        next_billing_date: nextBillingDate,
      },
    )
  }

  /**
   * Track a cancellation and mark the profile as cancelled.
   */
  async trackSubscriptionCancelled(userId, { cancelledDate, accessEndDate, finalAmount, finalChargeDate } = {}) {
    return this.recordLifecycleEvent(
      'trackSubscriptionCancelled',
      userId,
      'subscription_cancelled',
      {
        cancelled_date: cancelledDate,
        access_end_date: accessEndDate,
        final_amount: finalAmount,
        final_charge_date: finalChargeDate,
      },
      {
        plan_name: 'cancelled',
      },
    )
  }

  /**
   * Track a payment failure.
   */
  async trackPaymentFailed(userId, { attemptNumber, failedAmount, failedDate, failureReason, cardBrand, cardLast4, nextRetryDate, retryDays, suspensionDate } = {}) {
    return this.recordLifecycleEvent('trackPaymentFailed', userId, 'payment_failed', {
      attempt_number: attemptNumber,
      failed_amount: failedAmount,
      failed_date: failedDate,
      failure_reason: failureReason,
      card_brand: cardBrand,
      card_last4: cardLast4,
      next_retry_date: nextRetryDate,
      retry_days: retryDays,
      suspension_date: suspensionDate,
    })
  }

  /**
   * Track a payment method update.
   */
  async trackPaymentMethodUpdated(userId, { cardBrand, cardLast4, cardExpiry, updatedAt, nextAmount, nextBillingDate } = {}) {
    return this.recordLifecycleEvent('trackPaymentMethodUpdated', userId, 'payment_method_updated', {
      card_brand: cardBrand,
      card_last4: cardLast4,
      card_expiry: cardExpiry,
      updated_at: updatedAt,
      next_amount: nextAmount,
      next_billing_date: nextBillingDate,
    })
  }

  /**
   * Track a pause and persist the pause timestamp.
   */
  async trackAccountPaused(userId) {
    return this.recordLifecycleEvent(
      'trackAccountPaused',
      userId,
      'account_paused',
      {
        paused_at: Date.now(),
      },
      {
        account_paused: true,
        paused_at: Date.now(),
      },
    )
  }

  /**
   * Track that an account deletion was requested.
   */
  async trackAccountDeletionRequested(userId, { requestedDate, deletionDate } = {}) {
    return this.recordLifecycleEvent('trackAccountDeletionRequested', userId, 'account_deletion_requested', {
      requested_date: requestedDate,
      deletion_date: deletionDate,
    })
  }

  /**
   * Track an email change and persist the new address.
   */
  async trackEmailChanged(userId, { oldEmail, newEmail, changedAt, device, location, revertUrl } = {}) {
    return this.recordLifecycleEvent(
      'trackEmailChanged',
      userId,
      'email_changed',
      {
        old_email: oldEmail,
        new_email: newEmail,
        changed_at: changedAt,
        device,
        location,
        revert_url: revertUrl,
      },
      {
        email: newEmail,
      },
    )
  }

  /**
   * Track a playbook purchase and persist access attributes.
   */
  async trackPlaybookPurchased(userId, { purchaseType, downloadUrl, orderId, amountPaid } = {}) {
    return this.recordLifecycleEvent(
      'trackPlaybookPurchased',
      userId,
      'playbook_purchased',
      {
        purchase_type: purchaseType,
        download_url: downloadUrl,
        order_id: orderId,
        amount_paid: amountPaid,
      },
      {
        playbook_purchased: true,
        playbook_download_url: downloadUrl,
      },
    )
  }

  /**
   * Track a merchandise order placement.
   */
  async trackOrderPlaced(userId, payload = {}) {
    return this.recordLifecycleEvent('trackOrderPlaced', userId, 'order_placed', payload)
  }

  /**
   * Track a shipment creation event.
   */
  async trackOrderShipped(userId, payload = {}) {
    return this.recordLifecycleEvent('trackOrderShipped', userId, 'order_shipped', payload)
  }

  /**
   * Track a delivered order event.
   */
  async trackOrderDelivered(userId, payload = {}) {
    return this.recordLifecycleEvent('trackOrderDelivered', userId, 'order_delivered', payload)
  }

  /**
   * Track an abandoned ecommerce cart.
   */
  async trackCartAbandoned(userId, payload = {}) {
    return this.recordLifecycleEvent('trackCartAbandoned', userId, 'cart_abandoned', payload)
  }
}

export const cio = new FoundersNestCIO()

export default FoundersNestCIO
