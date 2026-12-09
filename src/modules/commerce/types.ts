export type StorefrontTab = 'store' | 'orders' | 'affiliates'

export type CommerceImage = {
  url: string
  alt: string | null
}

export type CommerceVariantOption = {
  name: string
  value: string
}

export type CommerceVariant = {
  id: string
  title: string
  availableForSale: boolean
  quantityAvailable: number | null
  priceAmount: string
  priceCurrency: string
  compareAtAmount: string | null
  options: CommerceVariantOption[]
  imageUrl: string | null
  imageAlt: string | null
}

export type CommerceCollectionSummary = {
  id: string
  title: string
  handle: string
}

export type CommerceCollection = CommerceCollectionSummary & {
  description: string
  imageUrl: string | null
  imageAlt: string | null
  productCount: number
}

export type CommerceProductAccess = {
  canCheckout: boolean
  lockedReason: string | null
  claimEligible: boolean
  canClaimWithCredits: boolean
  claimLockedReason: string | null
  featured: boolean
  premiumOnly: boolean
  portfolioOnly: boolean
  ecosystemOnly: boolean
}

export type CommerceProduct = {
  id: string
  handle: string
  title: string
  description: string
  category: string
  featured: boolean
  tags: string[]
  onlineStoreUrl: string | null
  featuredImageUrl: string | null
  featuredImageAlt: string | null
  images: CommerceImage[]
  collections: CommerceCollectionSummary[]
  variants: CommerceVariant[]
  priceRange: {
    minAmount: string
    maxAmount: string
    currency: string
  }
  access: CommerceProductAccess
}

export type CommerceOrderLineItem = {
  productId: string | null
  variantId: string | null
  title: string
  variantTitle: string
  quantity: number
  amountCents: number
  totalAmountCents: number
  currency: string
  imageUrl?: string | null
}

export type CommerceCartLine = {
  productId: string
  variantId: string
  quantity: number
  title: string
  variantTitle: string
  amountCents: number
  currency: string
  imageUrl: string | null
  claimEligible: boolean
}

export type CommerceClaimUsage = {
  month: string
  used: number
  limit: number | null
  remaining: number | null
  unlimited: boolean
  projectedUsed?: number
  projectedRemaining?: number | null
}

export type CommerceCheckoutSession = {
  id: string
  clientCheckoutId: string | null
  status: string
  shopifyCartId: string | null
  checkoutUrl: string | null
  claimUnits: number
  affiliateId: string | null
  referralId: string | null
  referralCode: string | null
  lineItems: CommerceOrderLineItem[]
  metadata: Record<string, unknown>
  createdAt: string | null
  updatedAt: string | null
  lastRecoveredAt: string | null
}

export type CommerceCheckoutRecovery = {
  checkoutSession: CommerceCheckoutSession | null
  order: CommerceOrder | null
  canResume: boolean
  isTerminal: boolean
  stale: boolean
}

export type CommerceOrder = {
  id: string
  productId: string | null
  amountCents: number
  currency: string
  status: string
  affiliateId: string | null
  referralId: string | null
  shopifyOrderId: string | null
  printfulOrderId: string | null
  fulfillmentStatus: string | null
  checkoutUrl: string | null
  customerEmail: string | null
  lineItems: CommerceOrderLineItem[]
  metadata: Record<string, unknown>
  createdAt: string | null
  updatedAt: string | null
  vaultDocumentId: string | null
}

export type CommerceAnalytics = {
  revenueCents: number
  orders: number
  paidOrders: number
  checkoutSessions: number
  activeCheckoutSessions: number
  abandonedCheckouts: number
  conversionRate: number
  views: number
  addToCartEvents: number
  checkoutStartedEvents: number
  purchaseEvents: number
  fulfilledEvents: number
  unitsSold: number
  averageOrderValueCents: number
  repeatCustomers: number
  repeatPurchases: number
  uniqueCustomers: number
  topProducts: Array<{
    name: string
    units: number
    revenueCents: number
  }>
  topAffiliates: Array<{
    affiliateId: string
    name: string
    revenueCents: number
    commissionCents: number
    conversions: number
  }>
  affiliateRevenueCents: number
  affiliateCommissionCents: number
}

export type ResellerProfile = {
  id?: string | null
  brandName: string
  domain: string
  logoUrl: string
  markupPercentage: number
  pricingOverrides: Record<string, number>
  createdAt?: string
  updatedAt?: string
}

export type AffiliateCommerceSummary = {
  referralCode: string | null
  referralLink: string | null
  loading: boolean
  error: string | null
  shares: number
  clicks: number
  conversions: number
  revenueCents: number
  commissionCents: number
  paidCommissionCents: number
  pendingCommissionCents: number
  conversionRate: number
  payoutStatus: string
  topProducts: Array<{
    name: string
    units: number
    revenueCents: number
  }>
  leaderboard: Array<{
    rank: number
    name: string
    revenueCents: number
    referrals: number
    isCurrentUser?: boolean
  }>
  shareLinks: Array<{
    productId: string
    title: string
    url: string
  }>
}

export type CommerceState = {
  activeTab: StorefrontTab
  selectedCategory: string
  searchQuery: string
  cart: CommerceCartLine[]
  selectedProduct: CommerceProduct | null
  productModalOpen: boolean
  checkoutOpen: boolean
}

export type CommerceReducerAction =
  | { type: 'set_tab'; tab: StorefrontTab }
  | { type: 'set_category'; category: string }
  | { type: 'set_search'; value: string }
  | { type: 'hydrate_cart'; cart: CommerceCartLine[] }
  | { type: 'open_product'; product: CommerceProduct }
  | { type: 'close_product' }
  | { type: 'open_checkout' }
  | { type: 'close_checkout' }
  | { type: 'add_to_cart'; line: CommerceCartLine }
  | { type: 'remove_from_cart'; variantId: string }
  | { type: 'set_quantity'; variantId: string; quantity: number }
  | { type: 'clear_cart' }
