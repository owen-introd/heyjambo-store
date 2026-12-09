import type { Plan } from '@/modules/entitlements'

export type ProductType = 'template' | 'playbook' | 'bundle'
export type AccessMode = 'purchase' | 'plan_unlock' | 'admin_grant' | 'bundle'
export type CheckoutProvider = 'stripe'
export type MarketplaceBillingType = 'one_time' | 'subscription_monthly' | 'subscription_yearly'
export type MarketplaceDownloadKind = 'asset' | 'template_html' | 'template_pdf'

export type MarketplaceDownload = {
  label: string
  url: string
  kind: MarketplaceDownloadKind
  slug: string
}

export type MarketplaceProduct = {
  id: string
  slug: string
  title: string
  description: string
  productType: ProductType
  priceCents: number
  currency: string
  checkoutProvider: CheckoutProvider
  active: boolean
  entitlementKey: string
  bundleItems?: string[]
  planUnlocks?: Plan[]
  downloadAssetRef?: string | null
  sortOrder: number
  marketingBadge?: string | null
  previewPath?: string | null
  audience?: string | null
  bullets?: string[]
  priceLabel: string
  billingType: MarketplaceBillingType
  checkoutPath: string
}

export type MarketplaceCatalogResponse = {
  success?: boolean
  products?: Array<Record<string, unknown>>
}

export type MarketplaceProductAccess = {
  success?: boolean
  access: {
    hasAccess: boolean
    accessMode: AccessMode | null
    requiresPurchase: boolean
    requiresUpgrade: boolean
    availableByPlan: boolean
    purchased: boolean
    bundleGranted: boolean
    adminGranted: boolean
  }
  product: {
    slug: string
    entitlementKey: string
    productType: ProductType
    planUnlocks: Plan[]
  }
  downloads?: MarketplaceDownload[]
}

export type MarketplaceCheckoutStatus = {
  success?: boolean
  order?: {
    status: string
    email: string
    customerName: string
    productName: string
    productSlug: string
    billingType: string
    amountDisplay: string
    purchasedAt: string | null
    hasPro: boolean
  }
  downloadUrl?: string | null
  downloads?: MarketplaceDownload[]
  supportEmail?: string
}
