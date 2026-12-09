export const FEATURED_PLAYBOOK_SLUG = 'founder-funding-playbook-2026' as const

export type PlaybookBillingType = 'one_time' | 'subscription_monthly' | 'subscription_yearly'

export type PlaybookProduct = {
  slug: string
  title: string
  audience: string
  priceLabel: string
  priceCents: number
  currency: string
  summary: string
  bullets: readonly string[]
  checkoutPath: string
  billingType: PlaybookBillingType
}

export const FEATURED_PLAYBOOK: PlaybookProduct = {
  slug: FEATURED_PLAYBOOK_SLUG,
  title: 'Founder Funding Playbook 2026',
  audience: 'Startup founders',
  priceLabel: '$29',
  priceCents: 2900,
  currency: 'USD',
  summary:
    'The flagship funding toolkit for founders who need non-dilutive capital, clearer prioritisation, and a faster path to application-ready work.',
  bullets: [
    '50 active startup grants',
    '20 accelerators currently accepting',
    '10 government programmes',
    'scorecards, templates, calculators, and scripts',
  ],
  checkoutPath: '/playbooks/checkout?product=founder-funding-playbook-2026',
  billingType: 'one_time',
} as const

export const EXECUTION_SYSTEM: PlaybookProduct = {
  slug: 'execution-system-2026',
  title: 'Execution System — Templates Bundle',
  audience: 'Founders and operators',
  priceLabel: '$49',
  priceCents: 4900,
  currency: 'USD',
  summary:
    'The complete startup funding execution toolkit: scorecards, calculators, application templates, and outreach scripts used in live $100K+ grant applications.',
  bullets: [
    'Application scorecards and go/no-go frameworks',
    'Grant narrative prompts and outreach scripts',
    'Funding math calculators (pre-built)',
    'Checklist system for every stage of submission',
  ],
  checkoutPath: '/playbooks/checkout?product=execution-system-2026',
  billingType: 'one_time',
} as const

export const PRO_SUBSCRIPTION: PlaybookProduct = {
  slug: 'founders-nest-pro-monthly',
  title: 'FoundersNest Funded',
  audience: 'Full-time founders',
  priceLabel: '$99.99/mo',
  priceCents: 9999,
  currency: 'USD',
  summary:
    'Live funding intelligence: daily matched grants, accelerator deadlines, application drafting, and the full playbook stack. Cancel anytime.',
  bullets: [
    'Daily briefings — new grants matched to your startup',
    'Deadline nudges before opportunities close',
    'Application drafting inside your dashboard',
    'All playbooks included on Funded',
  ],
  checkoutPath: '/playbooks/checkout?product=founders-nest-pro-monthly',
  billingType: 'subscription_monthly',
} as const

export const PLAYBOOK_PRODUCTS = [
  FEATURED_PLAYBOOK,
  EXECUTION_SYSTEM,
  PRO_SUBSCRIPTION,
] as const satisfies readonly PlaybookProduct[]

export const PLAYBOOKS = PLAYBOOK_PRODUCTS

export function getPlaybookProductBySlug(slug: string | null | undefined): PlaybookProduct {
  const normalizedSlug = String(slug || '').trim().toLowerCase()
  return PLAYBOOK_PRODUCTS.find((product) => product.slug === normalizedSlug) ?? FEATURED_PLAYBOOK
}
