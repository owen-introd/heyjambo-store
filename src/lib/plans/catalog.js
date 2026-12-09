export const CANONICAL_PLAN_IDS = ['trial', 'nest', 'funded', 'portfolio', 'ecosystem']
export const PAID_PLAN_IDS = ['nest', 'funded', 'portfolio', 'ecosystem']
export const STRIPE_MANAGED_PLAN_IDS = ['nest', 'funded', 'portfolio']

export const PLAN_CATALOG = {
  trial: {
    id: 'trial',
    label: 'Trial',
    description: 'Trial access for new founders before an active subscription starts.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    entitlementTier: 'trial',
    stripeManaged: false,
    maxWorkspaces: 1,
    maxUsers: 1,
    features: ['funding_pipeline', 'funding_news'],
    stripe: null,
    aliases: ['trial', 'free'],
  },
  nest: {
    id: 'nest',
    label: 'Nest',
    monthlyPrice: 29.99,
    yearlyPrice: 290,
    description: 'Core founder funding intelligence.',
    entitlementTier: 'nest',
    stripeManaged: true,
    maxWorkspaces: 1,
    maxUsers: 3,
    features: ['funding_pipeline', 'funding_news', 'core_dashboard'],
    stripe: {
      monthlyLookupKey: 'foundersnest_nest_monthly',
      yearlyLookupKey: 'foundersnest_nest_yearly',
    },
    aliases: ['nest', 'starter'],
  },
  funded: {
    id: 'funded',
    label: 'Funded',
    monthlyPrice: 99.99,
    yearlyPrice: 990,
    description: 'Founder plan with AI applications and deeper targeting.',
    entitlementTier: 'funded',
    stripeManaged: true,
    maxWorkspaces: 3,
    maxUsers: 10,
    features: ['funding_pipeline', 'ai_applications', 'priority_support'],
    stripe: {
      monthlyLookupKey: 'foundersnest_funded_monthly',
      yearlyLookupKey: 'foundersnest_funded_yearly',
    },
    aliases: ['funded', 'growth', 'pro'],
  },
  portfolio: {
    id: 'portfolio',
    label: 'Portfolio',
    monthlyPrice: 249.99,
    yearlyPrice: 2490,
    description: 'Team and studio plan with multi-seat support.',
    entitlementTier: 'portfolio',
    stripeManaged: true,
    maxWorkspaces: 10,
    maxUsers: 25,
    features: ['team_accounts', 'advanced_intelligence', 'multi_seat_support'],
    stripe: {
      monthlyLookupKey: 'foundersnest_portfolio_monthly',
      yearlyLookupKey: 'foundersnest_portfolio_yearly',
    },
    aliases: ['portfolio', 'scale'],
  },
  ecosystem: {
    id: 'ecosystem',
    label: 'Ecosystem',
    monthlyPrice: null,
    yearlyPrice: null,
    description: 'Operator and white-label plan managed through sales-assisted contracts.',
    entitlementTier: 'ecosystem',
    stripeManaged: false,
    maxWorkspaces: 50,
    maxUsers: 200,
    features: ['ecosystem', 'white_label', 'operator_console'],
    stripe: null,
    aliases: ['ecosystem', 'enterprise', 'agency'],
  },
}

const PLAN_ALIAS_MAP = Object.values(PLAN_CATALOG).reduce((acc, plan) => {
  for (const alias of plan.aliases) {
    acc[alias] = plan.id
  }
  return acc
}, {})

export function normalizePlanInput(raw) {
  return String(raw ?? '').trim().toLowerCase()
}

export function isCanonicalPlanId(raw) {
  const normalized = normalizePlanInput(raw)
  return CANONICAL_PLAN_IDS.includes(normalized)
}

export function resolveCanonicalPlan(raw, fallback = 'trial') {
  const normalized = normalizePlanInput(raw)
  if (!normalized) return fallback
  return PLAN_ALIAS_MAP[normalized] ?? fallback
}

export function resolvePaidPlan(raw, fallback = 'nest') {
  const canonical = resolveCanonicalPlan(raw, fallback === 'trial' ? 'trial' : fallback)
  return canonical === 'trial' ? fallback : canonical
}

export function isTrialPlanId(raw) {
  return resolveCanonicalPlan(raw) === 'trial'
}

export function isPaidPlanId(raw) {
  return PAID_PLAN_IDS.includes(resolveCanonicalPlan(raw))
}

export function isStripeManagedPlanId(raw) {
  return STRIPE_MANAGED_PLAN_IDS.includes(resolveCanonicalPlan(raw))
}

export function getPlanCatalogEntry(raw, fallback = 'trial') {
  return PLAN_CATALOG[resolveCanonicalPlan(raw, fallback)]
}

export function getPlanLabel(raw, fallback = 'trial') {
  return getPlanCatalogEntry(raw, fallback).label
}

export function getLegacyAliasesForPlan(raw) {
  const canonical = resolveCanonicalPlan(raw)
  const plan = PLAN_CATALOG[canonical]
  return plan.aliases.filter((alias) => alias !== canonical)
}

export function getCanonicalPlanRows() {
  return Object.values(PLAN_CATALOG).map((plan, index) => ({
    id: plan.id,
    name: plan.label,
    description: plan.description,
    price_monthly: plan.monthlyPrice ?? 0,
    price_yearly: plan.yearlyPrice ?? 0,
    max_workspaces: plan.maxWorkspaces,
    max_users: plan.maxUsers,
    features: plan.features,
    is_active: true,
    sort_order: 10 + index,
  }))
}

export function getStripeLookupKey(raw, cycle) {
  const plan = getPlanCatalogEntry(raw, 'trial')
  if (!plan.stripe || (cycle !== 'monthly' && cycle !== 'yearly')) return null
  return cycle === 'yearly' ? plan.stripe.yearlyLookupKey : plan.stripe.monthlyLookupKey
}
