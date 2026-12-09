import { invokeEdgeApi } from '@/lib/api'
import type { ApiFetchOptions } from '@/lib/api'
import type {
  CommerceCartLine,
  CommerceClaimUsage,
  CommerceCollection,
  CommerceProduct,
  CommerceProductAccess,
  CommerceVariant,
} from '../types'

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeAccess(value: unknown): CommerceProductAccess {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    canCheckout: Boolean(record.canCheckout),
    lockedReason: typeof record.lockedReason === 'string' ? record.lockedReason : null,
    claimEligible: Boolean(record.claimEligible),
    canClaimWithCredits: Boolean(record.canClaimWithCredits),
    claimLockedReason: typeof record.claimLockedReason === 'string' ? record.claimLockedReason : null,
    featured: Boolean(record.featured),
    premiumOnly: Boolean(record.premiumOnly),
    portfolioOnly: Boolean(record.portfolioOnly),
    ecosystemOnly: Boolean(record.ecosystemOnly),
  }
}

function normalizeVariant(value: unknown): CommerceVariant {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    id: toText(record.id),
    title: toText(record.title, 'Default title'),
    availableForSale: Boolean(record.availableForSale),
    quantityAvailable: typeof record.quantityAvailable === 'number' ? record.quantityAvailable : null,
    priceAmount: toText(record.priceAmount, '0'),
    priceCurrency: toText(record.priceCurrency, 'USD'),
    compareAtAmount: typeof record.compareAtAmount === 'string' ? record.compareAtAmount : null,
    options: Array.isArray(record.options)
      ? record.options.map((option) => {
          const optionRecord = option && typeof option === 'object' ? (option as Record<string, unknown>) : {}
          return {
            name: toText(optionRecord.name),
            value: toText(optionRecord.value),
          }
        })
      : [],
    imageUrl: typeof record.imageUrl === 'string' ? record.imageUrl : null,
    imageAlt: typeof record.imageAlt === 'string' ? record.imageAlt : null,
  }
}

function normalizeProduct(value: unknown): CommerceProduct {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    id: toText(record.id),
    handle: toText(record.handle),
    title: toText(record.title, 'Founder Gear'),
    description: toText(record.description),
    category: toText(record.category, 'T-shirt'),
    featured: Boolean(record.featured),
    tags: Array.isArray(record.tags) ? record.tags.map((tag) => toText(tag)).filter(Boolean) : [],
    onlineStoreUrl: typeof record.onlineStoreUrl === 'string' ? record.onlineStoreUrl : null,
    featuredImageUrl: typeof record.featuredImageUrl === 'string' ? record.featuredImageUrl : null,
    featuredImageAlt: typeof record.featuredImageAlt === 'string' ? record.featuredImageAlt : null,
    images: Array.isArray(record.images)
      ? record.images
          .map((image) => {
            const imageRecord = image && typeof image === 'object' ? (image as Record<string, unknown>) : {}
            return {
              url: toText(imageRecord.url),
              alt: typeof imageRecord.alt === 'string' ? imageRecord.alt : null,
            }
          })
          .filter((image) => image.url)
      : [],
    collections: Array.isArray(record.collections)
      ? record.collections.map((collection) => {
          const collectionRecord = collection && typeof collection === 'object' ? (collection as Record<string, unknown>) : {}
          return {
            id: toText(collectionRecord.id),
            title: toText(collectionRecord.title, 'Collection'),
            handle: toText(collectionRecord.handle),
          }
        })
      : [],
    variants: Array.isArray(record.variants) ? record.variants.map(normalizeVariant) : [],
    priceRange: {
      minAmount: toText((record.priceRange as Record<string, unknown> | undefined)?.minAmount, '0'),
      maxAmount: toText((record.priceRange as Record<string, unknown> | undefined)?.maxAmount, '0'),
      currency: toText((record.priceRange as Record<string, unknown> | undefined)?.currency, 'USD'),
    },
    access: normalizeAccess(record.access),
  }
}

function normalizeCollection(value: unknown): CommerceCollection {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    id: toText(record.id),
    title: toText(record.title, 'Collection'),
    handle: toText(record.handle),
    description: toText(record.description),
    imageUrl: typeof record.imageUrl === 'string' ? record.imageUrl : null,
    imageAlt: typeof record.imageAlt === 'string' ? record.imageAlt : null,
    productCount: toNumber(record.productCount),
  }
}

function normalizeClaimUsage(value: unknown): CommerceClaimUsage | null {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : null
  if (!record) return null
  return {
    month: toText(record.month),
    used: toNumber(record.used),
    limit: record.limit === null ? null : toNumber(record.limit),
    remaining: record.remaining === null ? null : toNumber(record.remaining),
    unlimited: Boolean(record.unlimited),
    projectedUsed: typeof record.projectedUsed === 'number' ? record.projectedUsed : undefined,
    projectedRemaining: record.projectedRemaining === null
      ? null
      : typeof record.projectedRemaining === 'number'
        ? record.projectedRemaining
        : undefined,
  }
}

export async function getProducts(
  workspaceId: string,
  requestOptions: Pick<ApiFetchOptions, 'requireAuth' | 'retryAuth' | 'suppressAuthExpiryEvent'> = {},
): Promise<{
  products: CommerceProduct[]
  collections: CommerceCollection[]
  claimUsage: CommerceClaimUsage | null
  plan: string | null
}> {
  const payload = await invokeEdgeApi<{
    products?: unknown[]
    collections?: unknown[]
    claimUsage?: unknown
    plan?: string
  }>('commerce-hub', {
    action: 'list_products',
    workspaceId,
  }, requestOptions)

  return {
    products: Array.isArray(payload.products) ? payload.products.map(normalizeProduct) : [],
    collections: Array.isArray(payload.collections) ? payload.collections.map(normalizeCollection) : [],
    claimUsage: normalizeClaimUsage(payload.claimUsage),
    plan: typeof payload.plan === 'string' ? payload.plan : null,
  }
}

export async function getProductById(workspaceId: string, productId: string): Promise<{
  product: CommerceProduct | null
  claimUsage: CommerceClaimUsage | null
}> {
  const payload = await invokeEdgeApi<{
    product?: unknown
    claimUsage?: unknown
  }>('commerce-hub', {
    action: 'get_product',
    workspaceId,
    productId,
  })

  return {
    product: payload.product ? normalizeProduct(payload.product) : null,
    claimUsage: normalizeClaimUsage(payload.claimUsage),
  }
}

export async function createCheckout(params: {
  workspaceId: string
  lines: CommerceCartLine[]
  referralCode?: string | null
  customerEmail?: string | null
  returnPath?: string
  clientCheckoutId?: string | null
  useCredits?: boolean
}): Promise<{
  checkoutUrl: string
  checkoutSessionId: string
  clientCheckoutId: string
  order: { id: string; status: string; amountCents: number; currency: string; vaultDocumentId: string | null }
  claimUsage: CommerceClaimUsage | null
  usedCredits: boolean
}> {
  const payload = await invokeEdgeApi<{
    checkoutUrl: string
    checkoutSessionId: string
    clientCheckoutId: string
    order: { id: string; status: string; amountCents: number; currency: string; vaultDocumentId: string | null }
    claimUsage?: unknown
    usedCredits?: boolean
  }>('commerce-hub', {
    action: 'create_checkout',
    workspaceId: params.workspaceId,
    lines: params.lines.map((line) => ({
      productId: line.productId,
      variantId: line.variantId,
      quantity: line.quantity,
    })),
    referralCode: params.referralCode ?? undefined,
    customerEmail: params.customerEmail ?? undefined,
    returnPath: params.returnPath ?? '/store',
    clientCheckoutId: params.clientCheckoutId ?? undefined,
    useCredits: params.useCredits ?? true,
  })

  return {
    checkoutUrl: payload.checkoutUrl,
    checkoutSessionId: payload.checkoutSessionId,
    clientCheckoutId: payload.clientCheckoutId,
    order: payload.order,
    claimUsage: normalizeClaimUsage(payload.claimUsage),
    usedCredits: Boolean(payload.usedCredits),
  }
}

export async function getCollections(workspaceId: string): Promise<CommerceCollection[]> {
  const payload = await invokeEdgeApi<{ collections?: unknown[] }>('commerce-hub', {
    action: 'list_collections',
    workspaceId,
  })
  return Array.isArray(payload.collections) ? payload.collections.map(normalizeCollection) : []
}
