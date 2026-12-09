import { FUNDING_TEMPLATES } from '@/data/fundingTemplates'
import { PLAYBOOK_PRODUCTS } from '@/data/playbooks'
import type { Plan } from '@/modules/entitlements'
import { buildProductEntitlementKey } from './entitlements'
import type { MarketplaceProduct, ProductType } from './types'

export const TEMPLATE_BUNDLE_SLUG = 'foundersnest-templates-bundle'

function formatPrice(priceCents: number, billingType: MarketplaceProduct['billingType']): string {
  const dollars = (priceCents / 100).toFixed(priceCents % 100 === 0 ? 0 : 2)
  if (billingType === 'subscription_monthly') return `$${dollars}/mo`
  if (billingType === 'subscription_yearly') return `$${dollars}/yr`
  return `$${dollars}`
}

function productCheckoutPath(slug: string): string {
  return `/playbooks/checkout?product=${encodeURIComponent(slug)}`
}

function templatePlanUnlocks(): Plan[] {
  return ['funded', 'portfolio', 'ecosystem']
}

function templateBadge(tier: 'free' | 'pro'): string {
  return tier === 'pro' ? 'Funded template' : 'Template'
}

const TEMPLATE_PRODUCTS: MarketplaceProduct[] = FUNDING_TEMPLATES.map((template, index) => ({
  id: template.slug,
  slug: template.slug,
  title: template.name,
  description: template.desc,
  productType: 'template',
  priceCents: Math.round(template.price * 100),
  currency: 'USD',
  checkoutProvider: 'stripe',
  active: true,
  entitlementKey: buildProductEntitlementKey('template', template.slug),
  planUnlocks: templatePlanUnlocks(),
  downloadAssetRef: null,
  sortOrder: 100 + index,
  marketingBadge: templateBadge(template.tier),
  previewPath: `/playbooks/${template.slug}`,
  audience: 'Founders and operators',
  bullets: [...template.features],
  priceLabel: formatPrice(Math.round(template.price * 100), 'one_time'),
  billingType: 'one_time',
  checkoutPath: productCheckoutPath(template.slug),
}))

const TEMPLATE_BUNDLE: MarketplaceProduct = {
  id: TEMPLATE_BUNDLE_SLUG,
  slug: TEMPLATE_BUNDLE_SLUG,
  title: 'FoundersNest Templates Bundle',
  description: 'All 10 funding templates in one internal Stripe-backed bundle with entitlement-backed access.',
  productType: 'bundle',
  priceCents: 8_999,
  currency: 'USD',
  checkoutProvider: 'stripe',
  active: true,
  entitlementKey: buildProductEntitlementKey('bundle', TEMPLATE_BUNDLE_SLUG),
  bundleItems: TEMPLATE_PRODUCTS.map((product) => product.entitlementKey),
  planUnlocks: ['portfolio', 'ecosystem'],
  downloadAssetRef: null,
  sortOrder: 210,
  marketingBadge: 'Bundle',
  previewPath: '/playbooks',
  audience: 'Founders and operators',
  bullets: [
    'All 10 template entitlements in one purchase',
    'Server-checked HTML and PDF access',
    'Portfolio and ecosystem plans unlock automatically',
  ],
  priceLabel: formatPrice(8_999, 'one_time'),
  billingType: 'one_time',
  checkoutPath: productCheckoutPath(TEMPLATE_BUNDLE_SLUG),
}

const PLAYBOOK_MARKETPLACE_PRODUCTS: MarketplaceProduct[] = PLAYBOOK_PRODUCTS.map((product) => {
  const productType: ProductType = product.slug === 'execution-system-2026' ? 'bundle' : 'playbook'
  const planUnlocks: Plan[] =
    product.slug === 'execution-system-2026'
      ? ['portfolio', 'ecosystem']
      : product.slug === 'founder-funding-playbook-2026'
        ? ['funded', 'portfolio', 'ecosystem']
        : []

  return {
    id: product.slug,
    slug: product.slug,
    title: product.title,
    description: product.summary,
    productType,
    priceCents: product.priceCents,
    currency: product.currency,
    checkoutProvider: 'stripe',
    active: true,
    entitlementKey: buildProductEntitlementKey(productType, product.slug),
    bundleItems: product.slug === 'execution-system-2026' ? TEMPLATE_PRODUCTS.map((item) => item.entitlementKey) : undefined,
    planUnlocks,
    downloadAssetRef: null,
    sortOrder: product.slug === 'founder-funding-playbook-2026' ? 10 : product.slug === 'execution-system-2026' ? 20 : 30,
    marketingBadge: product.slug === 'execution-system-2026' ? 'Bundle' : product.slug === 'founders-nest-pro-monthly' ? 'Subscription' : 'Playbook',
    previewPath: product.checkoutPath,
    audience: product.audience,
    bullets: [...product.bullets],
    priceLabel: product.priceLabel,
    billingType: product.billingType,
    checkoutPath: product.checkoutPath,
  }
})

export const MARKETPLACE_PRODUCTS: MarketplaceProduct[] = [
  ...PLAYBOOK_MARKETPLACE_PRODUCTS,
  TEMPLATE_BUNDLE,
  ...TEMPLATE_PRODUCTS,
].sort((left, right) => left.sortOrder - right.sortOrder)

export function getMarketplaceProductBySlug(slug: string | null | undefined): MarketplaceProduct | null {
  const normalizedSlug = String(slug || '').trim().toLowerCase()
  if (!normalizedSlug) return null
  return MARKETPLACE_PRODUCTS.find((product) => product.slug === normalizedSlug) ?? null
}

export function listMarketplaceProducts(productType?: ProductType): MarketplaceProduct[] {
  if (!productType) return [...MARKETPLACE_PRODUCTS]
  return MARKETPLACE_PRODUCTS.filter((product) => product.productType === productType)
}

export function listTemplateMarketplaceProducts(): MarketplaceProduct[] {
  return MARKETPLACE_PRODUCTS.filter((product) => product.productType === 'template')
}

export function listBundleMarketplaceProducts(): MarketplaceProduct[] {
  return MARKETPLACE_PRODUCTS.filter((product) => product.productType === 'bundle')
}
