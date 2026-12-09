import { invokeEdgeApi } from '@/lib/api'
import type { CommerceAnalytics, CommerceOrder, CommerceOrderLineItem } from '../types'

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

function normalizeOrder(value: unknown): CommerceOrder {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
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

function normalizeAnalytics(value: unknown): CommerceAnalytics {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    revenueCents: toNumber(record.revenueCents),
    orders: toNumber(record.orders),
    paidOrders: toNumber(record.paidOrders),
    checkoutSessions: toNumber(record.checkoutSessions),
    activeCheckoutSessions: toNumber(record.activeCheckoutSessions),
    abandonedCheckouts: toNumber(record.abandonedCheckouts),
    conversionRate: typeof record.conversionRate === 'number' ? record.conversionRate : Number(record.conversionRate || 0),
    views: toNumber(record.views),
    addToCartEvents: toNumber(record.addToCartEvents),
    checkoutStartedEvents: toNumber(record.checkoutStartedEvents),
    purchaseEvents: toNumber(record.purchaseEvents),
    fulfilledEvents: toNumber(record.fulfilledEvents),
    unitsSold: toNumber(record.unitsSold),
    averageOrderValueCents: toNumber(record.averageOrderValueCents),
    repeatCustomers: toNumber(record.repeatCustomers),
    repeatPurchases: toNumber(record.repeatPurchases),
    uniqueCustomers: toNumber(record.uniqueCustomers),
    topProducts: Array.isArray(record.topProducts)
      ? record.topProducts.map((entry) => {
          const product = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
          return {
            name: toText(product.name, 'Founder Gear'),
            units: toNumber(product.units),
            revenueCents: toNumber(product.revenueCents),
          }
        })
      : [],
    topAffiliates: Array.isArray(record.topAffiliates)
      ? record.topAffiliates.map((entry) => {
          const affiliate = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
          return {
            affiliateId: toText(affiliate.affiliateId),
            name: toText(affiliate.name, 'Partner'),
            revenueCents: toNumber(affiliate.revenueCents),
            commissionCents: toNumber(affiliate.commissionCents),
            conversions: toNumber(affiliate.conversions),
          }
        })
      : [],
    affiliateRevenueCents: toNumber(record.affiliateRevenueCents),
    affiliateCommissionCents: toNumber(record.affiliateCommissionCents),
  }
}

export async function getOrders(workspaceId: string): Promise<CommerceOrder[]> {
  const payload = await invokeEdgeApi<{ orders?: unknown[] }>('commerce-hub', {
    action: 'list_orders',
    workspaceId,
  })
  return Array.isArray(payload.orders) ? payload.orders.map(normalizeOrder) : []
}

export async function getOrderStatus(workspaceId: string, orderId: string): Promise<CommerceOrder> {
  const payload = await invokeEdgeApi<{ order?: unknown }>('commerce-hub', {
    action: 'get_order_status',
    workspaceId,
    orderId,
  })
  return normalizeOrder(payload.order)
}

export async function getCommerceAnalytics(workspaceId: string): Promise<CommerceAnalytics> {
  const payload = await invokeEdgeApi<{ analytics?: unknown }>('commerce-hub', {
    action: 'get_analytics',
    workspaceId,
  })
  return normalizeAnalytics(payload.analytics)
}

export async function cancelOrder(workspaceId: string, orderId: string): Promise<CommerceOrder> {
  const payload = await invokeEdgeApi<{ order?: unknown }>('commerce-hub', {
    action: 'cancel_order',
    workspaceId,
    orderId,
  })
  return normalizeOrder(payload.order)
}
