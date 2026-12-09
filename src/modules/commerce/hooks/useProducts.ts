import { useCallback, useEffect, useState } from 'react'
import { getProducts } from '../services/shopifyService'
import type { CommerceClaimUsage, CommerceCollection, CommerceProduct } from '../types'

type UseProductsResult = {
  products: CommerceProduct[]
  collections: CommerceCollection[]
  claimUsage: CommerceClaimUsage | null
  plan: string | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useProducts(workspaceId: string | null | undefined): UseProductsResult {
  const [products, setProducts] = useState<CommerceProduct[]>([])
  const [collections, setCollections] = useState<CommerceCollection[]>([])
  const [claimUsage, setClaimUsage] = useState<CommerceClaimUsage | null>(null)
  const [plan, setPlan] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!workspaceId) {
      setProducts([])
      setCollections([])
      setClaimUsage(null)
      setPlan(null)
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const payload = await getProducts(workspaceId)
      setProducts(payload.products)
      setCollections(payload.collections)
      setClaimUsage(payload.claimUsage)
      setPlan(payload.plan)
    } catch (refreshError) {
      setProducts([])
      setCollections([])
      setClaimUsage(null)
      setPlan(null)
      setError(refreshError instanceof Error ? refreshError.message : 'Unable to load founder gear.')
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return {
    products,
    collections,
    claimUsage,
    plan,
    loading,
    error,
    refresh,
  }
}
