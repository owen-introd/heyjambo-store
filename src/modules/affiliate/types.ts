import type { Database } from '@/integrations/supabase/types'

export type AffiliateRow = Database['public']['Tables']['affiliates']['Row']
export type AffiliateInsert = Database['public']['Tables']['affiliates']['Insert']
export type ReferralRow = Database['public']['Tables']['referrals']['Row']
export type ConversionRow = Database['public']['Tables']['conversions']['Row']
export type AffiliateApplicationRow = Database['public']['Tables']['affiliate_applications']['Row']

export type DashboardSectionId =
  | 'dashboard'
  | 'resources'
  | 'campaigns'
  | 'payouts'
  | 'leaderboard'

export type AffiliateTier = 'explorer' | 'builder' | 'ecosystem' | 'nest_elite'
export type FunnelStage =
  | 'new'
  | 'activated'
  | 'shared'
  | 'clicked'
  | 'converted'
  | 'scaled'

export type AffiliateStats = {
  shares: number
  clicks: number
  conversions: number
  revenueCents: number
  commissionCents: number
  paidCommissionCents: number
  pendingCommissionCents: number
}

export type FunnelStatsInput = Pick<AffiliateStats, 'shares' | 'clicks' | 'conversions'>

export type FunnelMetrics = {
  ctr: number
  conversionRate: number
}

export type ShareTemplate = {
  id: 'generic-1' | 'generic-2' | 'generic-3'
  label: string
  text: string
}

export type SourceLeaderboardRow = {
  rank: number
  source: string
  clicks: number
}

export type AffiliateLeaderboardRow = {
  rank: number
  name: string
  revenueCents: number
  referrals: number
  isCurrentUser?: boolean
}

export type RecentReferral = Pick<ReferralRow, 'id' | 'source' | 'campaign' | 'landing_path' | 'clicked_at'>

export type RecentConversion = Pick<
  ConversionRow,
  'id' | 'status' | 'revenue_cents' | 'commission_cents' | 'converted_at' | 'created_at'
>

export type PartnerPostEvent = {
  id: string
  workspace_id: string
  affiliate_id: string | null
  platform: 'linkedin' | 'x' | 'threads' | 'generic'
  event_type:
    | 'generated'
    | 'copied'
    | 'share_linkedin'
    | 'share_x'
    | 'share_threads'
    | 'click'
    | 'signup'
    | 'engagement'
    | 'conversion'
  created_at: string
}

export type AffiliateDashboardMode = 'full' | 'summary'

export type AffiliateHookResult = {
  affiliate: AffiliateRow | null
  application: AffiliateApplicationRow | null
  link: string | null
  referralCode: string | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export type AffiliateStatsResult = {
  stats: AffiliateStats
  leaderboard: AffiliateLeaderboardRow[]
  sourceLeaderboard: SourceLeaderboardRow[]
  recentReferrals: RecentReferral[]
  recentConversions: RecentConversion[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export type AffiliateProgramProof = {
  foundersJoined: number
  totalPaidCents: number
  topPartnerLastMonthCents: number
  leaderboard: AffiliateLeaderboardRow[]
}
