import {
  TEMPLATES as RAW_TEMPLATES,
  getTemplateByNumber as getRawTemplateByNumber,
  getTemplateBySlug as getRawTemplateBySlug,
} from '../../data/templates.js'
import { TEMPLATE_BUNDLE_SLUG, getMarketplaceProductBySlug } from '@/modules/marketplace'

export type TemplateTier = 'free' | 'pro'
export type TemplatePlan = 'individual' | 'bundle' | 'pro'
export type TemplateSortKey = 'default' | 'az' | 'price' | 'section'
export type TemplateFilterKey =
  | 'all'
  | 'free'
  | 'pro'
  | 'funding-pipeline'
  | 'funding-applications'
  | 'compliance'
  | 'post-funding'
  | 'accelerator-investor'

export type StoreTemplate = {
  n: number
  slug: string
  tier: TemplateTier
  price: number
  name: string
  section: string
  desc: string
  features: string[]
}

export const TEMPLATES = RAW_TEMPLATES as StoreTemplate[]
export const TEMPLATE_COUNT = TEMPLATES.length
export const TEMPLATE_NUMBERS = TEMPLATES.map((template) => template.n)

export const TEMPLATE_FILTERS: Array<{ key: TemplateFilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'free', label: 'Included' },
  { key: 'pro', label: 'Funded' },
  { key: 'funding-pipeline', label: 'Pipeline' },
  { key: 'funding-applications', label: 'Applications' },
  { key: 'compliance', label: 'Compliance' },
  { key: 'post-funding', label: 'Post-Funding' },
  { key: 'accelerator-investor', label: 'Accelerator' },
]

export const TEMPLATE_SORT_OPTIONS: Array<{ key: TemplateSortKey; label: string }> = [
  { key: 'default', label: 'Default' },
  { key: 'az', label: 'A-Z' },
  { key: 'price', label: 'Price' },
  { key: 'section', label: 'By Section' },
]

const SECTION_FILTER_MAP: Record<Exclude<TemplateFilterKey, 'all' | 'free' | 'pro'>, string> = {
  'funding-pipeline': 'Funding Pipeline',
  'funding-applications': 'Funding Applications',
  compliance: 'Compliance',
  'post-funding': 'Post-Funding',
  'accelerator-investor': 'Accelerator & Investor',
}

function normalizeCart(cart: number[]): number[] {
  return [...new Set(cart.map((value) => Number(value)).filter((value) => TEMPLATE_NUMBERS.includes(value)))].sort(
    (left, right) => left - right,
  )
}

export function formatTemplatePrice(value: number): string {
  return `$${value.toFixed(2)}`
}

export function getTemplateBySlug(slug: string | null | undefined): StoreTemplate | null {
  return (getRawTemplateBySlug(slug) as StoreTemplate | null) ?? null
}

export function getTemplateByNumber(n: number): StoreTemplate | null {
  return (getRawTemplateByNumber(n) as StoreTemplate | null) ?? null
}

export function getCartTemplates(cart: number[]): StoreTemplate[] {
  return normalizeCart(cart)
    .map((templateNumber) => getTemplateByNumber(templateNumber))
    .filter(Boolean) as StoreTemplate[]
}

export function getTemplateCartTotal(plan: TemplatePlan, cart: number[]): number {
  if (plan === 'bundle') return 89.99
  if (plan === 'pro') return 99.99
  return getCartTemplates(cart).reduce((sum, template) => sum + template.price, 0)
}

export function matchesTemplateFilter(template: StoreTemplate, filter: TemplateFilterKey): boolean {
  if (filter === 'all') return true
  if (filter === 'free' || filter === 'pro') return template.tier === filter
  return template.section === SECTION_FILTER_MAP[filter]
}

export function matchesTemplateSearch(template: StoreTemplate, query: string): boolean {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return true

  const haystack = [
    template.name,
    template.section,
    template.desc,
    ...template.features,
  ]
    .join(' ')
    .toLowerCase()

  return haystack.includes(normalizedQuery)
}

export function sortTemplates(templates: StoreTemplate[], sortKey: TemplateSortKey): StoreTemplate[] {
  const next = [...templates]
  switch (sortKey) {
    case 'az':
      return next.sort((left, right) => left.name.localeCompare(right.name))
    case 'price':
      return next.sort((left, right) => left.price - right.price || left.n - right.n)
    case 'section':
      return next.sort((left, right) => left.section.localeCompare(right.section) || left.n - right.n)
    case 'default':
    default:
      return next.sort((left, right) => left.n - right.n)
  }
}

export function filterTemplates(
  templates: StoreTemplate[],
  filter: TemplateFilterKey,
  query: string,
  sortKey: TemplateSortKey,
): StoreTemplate[] {
  return sortTemplates(
    templates.filter((template) => matchesTemplateFilter(template, filter) && matchesTemplateSearch(template, query)),
    sortKey,
  )
}

export function toggleTemplateInCart(
  cart: number[],
  templateNumber: number,
  currentPlan: TemplatePlan,
): { cart: number[]; plan: TemplatePlan } {
  const normalizedCart = normalizeCart(cart)
  const hasTemplate = normalizedCart.includes(templateNumber)
  const nextCart = hasTemplate
    ? normalizedCart.filter((value) => value !== templateNumber)
    : [...normalizedCart, templateNumber]

  const nextPlan = currentPlan === 'pro' ? 'individual' : currentPlan === 'bundle' ? 'individual' : currentPlan

  return {
    cart: normalizeCart(nextCart),
    plan: nextPlan,
  }
}

export function createBundleState(): { cart: number[]; plan: TemplatePlan } {
  return {
    cart: [...TEMPLATE_NUMBERS],
    plan: 'bundle',
  }
}

export function createProState(): { cart: number[]; plan: TemplatePlan } {
  return {
    cart: [],
    plan: 'pro',
  }
}

export function createIndividualState(cart: number[]): { cart: number[]; plan: TemplatePlan } {
  return {
    cart: normalizeCart(cart),
    plan: 'individual',
  }
}

export function buildMarketplaceProductUrl(productSlug: string): string {
  return `/playbooks/checkout?product=${encodeURIComponent(productSlug)}`
}

export function getCheckoutState(plan: TemplatePlan, cart: number[]) {
  if (plan === 'bundle') {
    return {
      disabled: false,
      note: 'Bundle checkout includes all 10 templates in one Stripe-backed purchase.',
      label: 'Checkout Bundle',
      url: buildMarketplaceProductUrl(TEMPLATE_BUNDLE_SLUG),
    }
  }

  if (plan === 'pro') {
    const proProduct = getMarketplaceProductBySlug('founders-nest-pro-monthly')
    return {
      disabled: false,
      note: 'Funded routes through the internal Stripe-backed checkout and entitlement flow.',
      label: 'Checkout Funded',
      url: buildMarketplaceProductUrl('founders-nest-pro-monthly'),
      priceLabel: proProduct?.priceLabel ?? '$99.99/mo',
    }
  }

  const cartTemplates = getCartTemplates(cart)
  if (cartTemplates.length === 0) {
    return {
      disabled: true,
      note: 'Add a template to your cart to start checkout.',
      label: 'Checkout',
      url: '',
    }
  }

  if (cartTemplates.length > 1) {
    return {
      disabled: true,
      note: 'Select one template for individual checkout or switch to Bundle for all 10.',
      label: 'Checkout',
      url: '',
    }
  }

  const selectedTemplate = cartTemplates[0]
  return {
    disabled: false,
    note: `Checkout opens the internal FoundersNest purchase flow for ${selectedTemplate.name}.`,
    label: 'Checkout',
    url: buildMarketplaceProductUrl(selectedTemplate.slug),
  }
}

export function getNextTemplate(slug: string): StoreTemplate {
  const index = TEMPLATES.findIndex((template) => template.slug === slug)
  if (index === -1) return TEMPLATES[0]
  return TEMPLATES[(index + 1) % TEMPLATES.length]
}
