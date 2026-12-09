import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAffiliate, useAffiliateStats } from '@/modules/affiliate'
import {
  buildProductShareLinks,
  buildStoreReferralLink,
  createEmptyAffiliateSummary,
  getResellerProfile,
  saveResellerProfile,
} from '../services/affiliateService'
import type { AffiliateCommerceSummary, CommerceProduct, ResellerProfile } from '../types'

type UseAffiliateTrackingResult = {
  summary: AffiliateCommerceSummary
  resellerProfile: ResellerProfile | null
  resellerLoading: boolean
  resellerError: string | null
  saveProfile: (profile: ResellerProfile) => Promise<ResellerProfile | null>
  refreshProfile: () => Promise<void>
}

export function useAffiliateTracking(workspaceId: string | null | undefined, products: CommerceProduct[] = []): UseAffiliateTrackingResult {
  const affiliateState = useAffiliate()
  const affiliateStats = useAffiliateStats({
    affiliate: affiliateState.affiliate,
    enabled: Boolean(workspaceId),
  })

  const [resellerProfile, setResellerProfile] = useState<ResellerProfile | null>(null)
  const [resellerLoading, setResellerLoading] = useState(true)
  const [resellerError, setResellerError] = useState<string | null>(null)
  const [topProducts, setTopProducts] = useState<AffiliateCommerceSummary['topProducts']>([])

  const refreshProfile = useCallback(async () => {
    if (!workspaceId) {
      setResellerProfile(null)
      setResellerLoading(false)
      setResellerError(null)
      return
    }

    setResellerLoading(true)
    setResellerError(null)

    try {
      const profile = await getResellerProfile(workspaceId)
      setResellerProfile(profile)
    } catch (refreshError) {
      setResellerProfile(null)
      setResellerError(refreshError instanceof Error ? refreshError.message : 'Unable to load reseller settings.')
    } finally {
      setResellerLoading(false)
    }
  }, [workspaceId])

  const saveProfile = useCallback(async (profile: ResellerProfile) => {
    if (!workspaceId) {
      throw new Error('Workspace context is missing.')
    }

    setResellerLoading(true)
    setResellerError(null)

    try {
      const saved = await saveResellerProfile(workspaceId, profile)
      setResellerProfile(saved)
      return saved
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Unable to save reseller settings.'
      setResellerError(message)
      throw saveError
    } finally {
      setResellerLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    void refreshProfile()
  }, [refreshProfile])

  useEffect(() => {
    if (!workspaceId || !affiliateState.affiliate?.id) {
      setTopProducts([])
      return
    }

    let cancelled = false

    const loadTopProducts = async () => {
      const { data, error } = await (supabase as any)
        .from('commerce_orders')
        .select('line_items,status')
        .eq('workspace_id', workspaceId)
        .eq('affiliate_id', affiliateState.affiliate.id)
        .in('status', ['paid', 'fulfilled', 'partially_fulfilled'])
        .limit(200)

      if (error) {
        if (!cancelled) setTopProducts([])
        return
      }

      const ranked = new Map<string, { units: number; revenueCents: number }>()
      for (const row of Array.isArray(data) ? data : []) {
        const lineItems = Array.isArray((row as { line_items?: unknown[] }).line_items) ? (row as { line_items: unknown[] }).line_items : []
        for (const line of lineItems) {
          const record = line && typeof line === 'object' ? (line as Record<string, unknown>) : {}
          const name = String(record.title || 'Founder Gear').trim() || 'Founder Gear'
          const units = Math.max(1, Number(record.quantity || 1))
          const revenueCents = Math.max(0, Number(record.totalAmountCents || record.amountCents || 0))
          const current = ranked.get(name) ?? { units: 0, revenueCents: 0 }
          current.units += units
          current.revenueCents += revenueCents
          ranked.set(name, current)
        }
      }

      if (cancelled) return
      setTopProducts(
        [...ranked.entries()]
          .sort((left, right) => right[1].revenueCents - left[1].revenueCents)
          .slice(0, 4)
          .map(([name, metrics]) => ({
            name,
            units: metrics.units,
            revenueCents: metrics.revenueCents,
          })),
      )
    }

    void loadTopProducts()
    return () => {
      cancelled = true
    }
  }, [affiliateState.affiliate?.id, workspaceId])

  const summary = useMemo<AffiliateCommerceSummary>(() => {
    const base = createEmptyAffiliateSummary()
    const conversionRate = affiliateStats.stats.clicks > 0
      ? Number((affiliateStats.stats.conversions / affiliateStats.stats.clicks).toFixed(4))
      : 0
    const payoutStatus = affiliateStats.stats.pendingCommissionCents > 0
      ? 'Pending payout approval'
      : affiliateStats.stats.paidCommissionCents > 0
        ? 'Approved payouts recorded'
        : 'No payouts yet'

    return {
      ...base,
      referralCode: affiliateState.referralCode,
      referralLink: buildStoreReferralLink(affiliateState.referralCode),
      loading: affiliateState.loading || affiliateStats.loading,
      error: affiliateState.error || affiliateStats.error,
      shares: affiliateStats.stats.shares,
      clicks: affiliateStats.stats.clicks,
      conversions: affiliateStats.stats.conversions,
      revenueCents: affiliateStats.stats.revenueCents,
      commissionCents: affiliateStats.stats.commissionCents,
      paidCommissionCents: affiliateStats.stats.paidCommissionCents,
      pendingCommissionCents: affiliateStats.stats.pendingCommissionCents,
      conversionRate,
      payoutStatus,
      topProducts,
      leaderboard: affiliateStats.leaderboard,
      shareLinks: buildProductShareLinks(affiliateState.referralCode, products),
    }
  }, [
    affiliateState.error,
    affiliateState.loading,
    affiliateState.referralCode,
    affiliateStats.error,
    affiliateStats.leaderboard,
    affiliateStats.loading,
    affiliateStats.stats,
    products,
    topProducts,
  ])

  return {
    summary,
    resellerProfile,
    resellerLoading,
    resellerError,
    saveProfile,
    refreshProfile,
  }
}
