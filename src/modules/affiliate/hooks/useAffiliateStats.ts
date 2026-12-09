import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useWorkspace } from '@/modules/auth'
import { fetchPartnerPostEvents } from '../rest'
import type {
  AffiliateLeaderboardRow,
  AffiliateRow,
  AffiliateStats,
  AffiliateStatsResult,
  ConversionRow,
  RecentConversion,
  RecentReferral,
  ReferralRow,
  SourceLeaderboardRow,
} from '../types'

const EMPTY_STATS: AffiliateStats = {
  shares: 0,
  clicks: 0,
  conversions: 0,
  revenueCents: 0,
  commissionCents: 0,
  paidCommissionCents: 0,
  pendingCommissionCents: 0,
}

type UseAffiliateStatsOptions = {
  affiliate: AffiliateRow | null
  enabled?: boolean
}

function sumBy<T>(rows: T[], selector: (row: T) => number): number {
  return rows.reduce((total, row) => total + selector(row), 0)
}

export function useAffiliateStats({ affiliate, enabled = true }: UseAffiliateStatsOptions): AffiliateStatsResult {
  const { workspace } = useWorkspace()
  const [stats, setStats] = useState<AffiliateStats>(EMPTY_STATS)
  const [leaderboard, setLeaderboard] = useState<AffiliateLeaderboardRow[]>([])
  const [sourceLeaderboard, setSourceLeaderboard] = useState<SourceLeaderboardRow[]>([])
  const [recentReferrals, setRecentReferrals] = useState<RecentReferral[]>([])
  const [recentConversions, setRecentConversions] = useState<RecentConversion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!enabled || !workspace?.id || !affiliate?.id) {
      setStats(EMPTY_STATS)
      setLeaderboard([])
      setSourceLeaderboard([])
      setRecentReferrals([])
      setRecentConversions([])
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [
        clickCountRes,
        conversionsRes,
        recentReferralsRes,
        activeAffiliatesRes,
        workspaceConversionsRes,
        partnerEvents,
      ] = await Promise.all([
        supabase
          .from('referrals')
          .select('id', { count: 'exact', head: true })
          .eq('workspace_id', workspace.id)
          .eq('affiliate_id', affiliate.id),
        supabase
          .from('conversions')
          .select('id, revenue_cents, commission_cents, status, converted_at, created_at')
          .eq('workspace_id', workspace.id)
          .eq('affiliate_id', affiliate.id)
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('referrals')
          .select('id, source, campaign, landing_path, clicked_at')
          .eq('workspace_id', workspace.id)
          .eq('affiliate_id', affiliate.id)
          .order('clicked_at', { ascending: false })
          .limit(100),
        supabase
          .from('affiliates')
          .select('id, display_name, referral_code')
          .eq('workspace_id', workspace.id)
          .eq('status', 'active')
          .limit(50),
        supabase
          .from('conversions')
          .select('affiliate_id, commission_cents')
          .eq('workspace_id', workspace.id)
          .limit(5000),
        fetchPartnerPostEvents(workspace.id, affiliate.id),
      ])

      if (clickCountRes.error) throw clickCountRes.error
      if (conversionsRes.error) throw conversionsRes.error
      if (recentReferralsRes.error) throw recentReferralsRes.error
      if (activeAffiliatesRes.error) throw activeAffiliatesRes.error
      if (workspaceConversionsRes.error) throw workspaceConversionsRes.error

      const conversions = (conversionsRes.data ?? []) as Pick<
        ConversionRow,
        'id' | 'revenue_cents' | 'commission_cents' | 'status' | 'converted_at' | 'created_at'
      >[]
      const referrals = (recentReferralsRes.data ?? []) as Pick<
        ReferralRow,
        'id' | 'source' | 'campaign' | 'landing_path' | 'clicked_at'
      >[]
      const shareEvents = partnerEvents.filter((event) =>
        ['copied', 'share_linkedin', 'share_x', 'share_threads'].includes(event.event_type),
      )

      const revenueCents = sumBy(conversions, (row) => Number(row.revenue_cents || 0))
      const commissionCents = sumBy(conversions, (row) => Number(row.commission_cents || 0))
      const paidCommissionCents = sumBy(
        conversions.filter((row) => row.status === 'paid'),
        (row) => Number(row.commission_cents || 0),
      )
      const pendingCommissionCents = sumBy(
        conversions.filter((row) => row.status !== 'paid'),
        (row) => Number(row.commission_cents || 0),
      )

      setStats({
        shares: shareEvents.length,
        clicks: Number(clickCountRes.count || 0),
        conversions: conversions.length,
        revenueCents,
        commissionCents,
        paidCommissionCents,
        pendingCommissionCents,
      })
      setRecentReferrals(referrals.slice(0, 8))
      setRecentConversions(conversions.slice(0, 8))

      const sourceCounts = new Map<string, number>()
      for (const row of referrals) {
        const source = String(row.source || 'direct').trim() || 'direct'
        sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1)
      }
      const rankedSources = [...sourceCounts.entries()]
        .sort((left, right) => right[1] - left[1])
        .slice(0, 6)
        .map(([source, clicks], index) => ({ rank: index + 1, source, clicks }))
      setSourceLeaderboard(rankedSources)

      const revenueByAffiliate = new Map<string, { revenueCents: number; referrals: number }>()
      for (const row of workspaceConversionsRes.data ?? []) {
        const affiliateId = String(row.affiliate_id || '').trim()
        if (!affiliateId) continue
        const current = revenueByAffiliate.get(affiliateId) ?? { revenueCents: 0, referrals: 0 }
        current.revenueCents += Number(row.commission_cents || 0)
        current.referrals += 1
        revenueByAffiliate.set(affiliateId, current)
      }

      const leaderboardRows = (activeAffiliatesRes.data ?? [])
        .map((row) => {
          const totals = revenueByAffiliate.get(row.id) ?? { revenueCents: 0, referrals: 0 }
          const fallbackName = String(row.display_name || row.referral_code || 'Partner').trim() || 'Partner'
          return {
            name: fallbackName,
            revenueCents: totals.revenueCents,
            referrals: totals.referrals,
            isCurrentUser: row.id === affiliate.id,
          }
        })
        .sort((left, right) => {
          if (right.revenueCents !== left.revenueCents) return right.revenueCents - left.revenueCents
          return right.referrals - left.referrals
        })
        .slice(0, 6)
        .map((row, index) => ({ ...row, rank: index + 1 }))

      setLeaderboard(leaderboardRows)
    } catch (refreshError) {
      setStats(EMPTY_STATS)
      setLeaderboard([])
      setSourceLeaderboard([])
      setRecentReferrals([])
      setRecentConversions([])
      setError(refreshError instanceof Error ? refreshError.message : 'Unable to load affiliate analytics.')
    } finally {
      setLoading(false)
    }
  }, [affiliate?.id, enabled, workspace?.id])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return {
    stats,
    leaderboard,
    sourceLeaderboard,
    recentReferrals,
    recentConversions,
    loading,
    error,
    refresh,
  }
}
