import { invokeEdgeApi } from '@/lib/api'
import type {
  CommerceCheckoutRecovery,
  CommerceCheckoutSession,
  CommerceOrder,
  CommerceOrderLineItem,
} from '../types'

type StoreLifecycleEventName = 'product_viewed' | 'product_added_to_cart' | 'checkout_abandoned'

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeLineItem(value: unknown): CommerceOrderLineItem {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    productId: typeof record.productId === 'string' ? record.productId : null,
    variantId: typeof record.variantId === 'string' ? record.variantId : null,
    title: toText(record.title, 'Founder Gear'),
    variantTitle: toText(record.variantTitle, 'Default title'),
    quantity: toNumber(record.quantity, 1),
    amountCents: toNumber(record.amountCents),
    totalAmountCents: toNumber(record.totalAmountCents),
    currency: toText(record.currency, 'USD'),
    imageUrl: typeof record.imageUrl === 'string' ? record.imageUrl : null,
  }
}

function normalizeOrder(value: unknown): CommerceOrder | null {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : null
  if (!record) return null
  return {
    id: toText(record.id),
    productId: typeof record.productId === 'string' ? record.productId : null,
    amountCents: toNumber(record.amountCents),
    currency: toText(record.currency, 'USD'),
    status: toText(record.status, 'draft'),
    affiliateId: typeof record.affiliateId === 'string' ? record.affiliateId : null,
    referralId: typeof record.referralId === 'string' ? record.referralId : null,
    shopifyOrderId: typeof record.shopifyOrderId === 'string' ? record.shopifyOrderId : null,
    printfulOrderId: typeof record.printfulOrderId === 'string' ? record.printfulOrderId : null,
    fulfillmentStatus: typeof record.fulfillmentStatus === 'string' ? record.fulfillmentStatus : null,
    checkoutUrl: typeof record.checkoutUrl === 'string' ? record.checkoutUrl : null,
    customerEmail: typeof record.customerEmail === 'string' ? record.customerEmail : null,
    lineItems: Array.isArray(record.lineItems) ? record.lineItems.map(normalizeLineItem) : [],
    metadata: record.metadata && typeof record.metadata === 'object' ? (record.metadata as Record<string, unknown>) : {},
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : null,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : null,
    vaultDocumentId: typeof record.vaultDocumentId === 'string' ? record.vaultDocumentId : null,
  }
}

function normalizeCheckoutSession(value: unknown): CommerceCheckoutSession | null {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : null
  if (!record) return null
  return {
    id: toText(record.id),
    clientCheckoutId: typeof record.clientCheckoutId === 'string' ? record.clientCheckoutId : null,
    status: toText(record.status, 'pending'),
    shopifyCartId: typeof record.shopifyCartId === 'string' ? record.shopifyCartId : null,
    checkoutUrl: typeof record.checkoutUrl === 'string' ? record.checkoutUrl : null,
    claimUnits: toNumber(record.claimUnits),
    affiliateId: typeof record.affiliateId === 'string' ? record.affiliateId : null,
    referralId: typeof record.referralId === 'string' ? record.referralId : null,
    referralCode: typeof record.referralCode === 'string' ? record.referralCode : null,
    lineItems: Array.isArray(record.lineItems) ? record.lineItems.map(normalizeLineItem) : [],
    metadata: record.metadata && typeof record.metadata === 'object' ? (record.metadata as Record<string, unknown>) : {},
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : null,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : null,
    lastRecoveredAt: typeof record.lastRecoveredAt === 'string' ? record.lastRecoveredAt : null,
  }
}

export async function getCheckoutRecovery(params: {
  workspaceId: string
  checkoutSessionId?: string | null
  clientCheckoutId?: string | null
}): Promise<CommerceCheckoutRecovery> {
  const payload = await invokeEdgeApi<{
    checkoutSession?: unknown
    order?: unknown
    canResume?: boolean
    isTerminal?: boolean
    stale?: boolean
  }>('commerce-hub', {
    action: 'get_checkout_recovery',
    workspaceId: params.workspaceId,
    checkoutSessionId: params.checkoutSessionId ?? undefined,
    clientCheckoutId: params.clientCheckoutId ?? undefined,
  })

  return {
    checkoutSession: normalizeCheckoutSession(payload.checkoutSession),
    order: normalizeOrder(payload.order),
    canResume: Boolean(payload.canResume),
    isTerminal: Boolean(payload.isTerminal),
    stale: Boolean(payload.stale),
  }
}

export async function trackStoreEvent(params: {
  workspaceId: string
  eventName: StoreLifecycleEventName
  productId?: string | null
  productTitle?: string | null
  priceCents?: number
  quantity?: number
  referralCode?: string | null
  checkoutSessionId?: string | null
}): Promise<void> {
  await invokeEdgeApi('commerce-hub', {
    action: 'track_store_event',
    workspaceId: params.workspaceId,
    eventName: params.eventName,
    productId: params.productId ?? undefined,
    productTitle: params.productTitle ?? undefined,
    priceCents: params.priceCents ?? 0,
    quantity: params.quantity ?? 1,
    referralCode: params.referralCode ?? undefined,
    checkoutSessionId: params.checkoutSessionId ?? undefined,
  })
}
