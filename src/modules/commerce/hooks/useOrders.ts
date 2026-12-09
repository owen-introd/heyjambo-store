import { useCallback, useEffect, useState } from 'react'
import { getCommerceAnalytics, getOrderStatus, getOrders } from '../services/orderService'
import type { CommerceAnalytics, CommerceOrder } from '../types'

const EMPTY_ANALYTICS: CommerceAnalytics = {
  revenueCents: 0,
  orders: 0,
  paidOrders: 0,
  checkoutSessions: 0,
  activeCheckoutSessions: 0,
  abandonedCheckouts: 0,
  conversionRate: 0,
  views: 0,
  addToCartEvents: 0,
  checkoutStartedEvents: 0,
  purchaseEvents: 0,
  fulfilledEvents: 0,
  unitsSold: 0,
  averageOrderValueCents: 0,
  repeatCustomers: 0,
  repeatPurchases: 0,
  uniqueCustomers: 0,
  topProducts: [],
  topAffiliates: [],
  affiliateRevenueCents: 0,
  affiliateCommissionCents: 0,
}

type UseOrdersResult = {
  orders: CommerceOrder[]
  analytics: CommerceAnalytics
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  refreshOrderStatus: (orderId: string) => Promise<void>
}

export function useOrders(workspaceId: string | null | undefined): UseOrdersResult {
  const [orders, setOrders] = useState<CommerceOrder[]>([])
  const [analytics, setAnalytics] = useState<CommerceAnalytics>(EMPTY_ANALYTICS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!workspaceId) {
      setOrders([])
      setAnalytics(EMPTY_ANALYTICS)
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [nextOrders, nextAnalytics] = await Promise.all([
        getOrders(workspaceId),
        getCommerceAnalytics(workspaceId),
      ])
      setOrders(nextOrders)
      setAnalytics(nextAnalytics)
    } catch (refreshError) {
      setOrders([])
      setAnalytics(EMPTY_ANALYTICS)
      setError(refreshError instanceof Error ? refreshError.message : 'Unable to load commerce orders.')
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  const refreshOrderStatus = useCallback(async (orderId: string) => {
    if (!workspaceId || !orderId) return

    try {
      const [updatedOrder, nextAnalytics] = await Promise.all([
        getOrderStatus(workspaceId, orderId),
        getCommerceAnalytics(workspaceId),
      ])
      setOrders((current) => current.map((order) => (order.id === orderId ? updatedOrder : order)))
      setAnalytics(nextAnalytics)
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : 'Unable to refresh order status.')
    }
  }, [workspaceId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return {
    orders,
    analytics,
    loading,
    error,
    refresh,
    refreshOrderStatus,
  }
}
