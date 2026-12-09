export const PLAN_TYPES = ['trial', 'subscription', 'ltd']

const PLAN_TYPE_SET = new Set(PLAN_TYPES)
const ACTIVE_SUBSCRIPTION_STATUSES = new Set(['active'])
const SUBSCRIPTION_PLAN_STATUSES = new Set([
  'active',
  'trialing',
  'past_due',
  'canceled',
  'cancelled',
  'incomplete',
  'incomplete_expired',
  'unpaid',
  'paused',
])

function normalizeString(value) {
  const normalized = String(value ?? '').trim().toLowerCase()
  return normalized || null
}

export function normalizePlanType(value, fallback = null) {
  const normalized = normalizeString(value)
  if (normalized && PLAN_TYPE_SET.has(normalized)) return normalized

  const normalizedFallback = normalizeString(fallback)
  if (normalizedFallback && PLAN_TYPE_SET.has(normalizedFallback)) return normalizedFallback
  return null
}

export function normalizeSubscriptionStatus(value, fallback = null) {
  return normalizeString(value) || normalizeString(fallback)
}

export function isLifetimePlanType(user) {
  return (
    normalizePlanType(user?.plan_type ?? user?.planType) === 'ltd' ||
    user?.lifetime_access === true ||
    user?.lifetimeAccess === true ||
    user?.lifetime_member === true ||
    user?.lifetimeMember === true
  )
}

export function hasSubscriptionPlanType(user) {
  if (isLifetimePlanType(user)) return false
  if (normalizePlanType(user?.plan_type ?? user?.planType) === 'subscription') return true

  const subscriptionStatus = normalizeSubscriptionStatus(
    user?.subscription_status ?? user?.subscriptionStatus,
  )
  if (subscriptionStatus && SUBSCRIPTION_PLAN_STATUSES.has(subscriptionStatus)) {
    return true
  }

  return Boolean(
    normalizeString(user?.stripe_subscription_id ?? user?.stripeSubscriptionId) ||
    normalizeString(user?.subscription_plan_id ?? user?.subscriptionPlanId),
  )
}

export function resolvePlanType(user, fallback = 'trial') {
  const explicitPlanType = normalizePlanType(user?.plan_type ?? user?.planType)
  if (explicitPlanType === 'ltd') return 'ltd'
  if (isLifetimePlanType(user)) return 'ltd'
  if (explicitPlanType === 'subscription') return 'subscription'
  if (hasSubscriptionPlanType(user)) return 'subscription'
  if (explicitPlanType === 'trial') return 'trial'
  return normalizePlanType(fallback, 'trial') || 'trial'
}

export function hasFullAccess(user) {
  return (
    resolvePlanType(user) === 'ltd' ||
    ACTIVE_SUBSCRIPTION_STATUSES.has(
      normalizeSubscriptionStatus(user?.subscription_status ?? user?.subscriptionStatus) || '',
    )
  )
}
