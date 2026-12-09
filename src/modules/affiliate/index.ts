export type {
  AffiliateDashboardMode,
  AffiliateLeaderboardRow,
  AffiliateProgramProof,
  AffiliateRow,
  AffiliateStats,
  DashboardSectionId,
  FunnelStage,
  ShareTemplate,
} from './types'
export { useAffiliate } from './hooks/useAffiliate'
export { useAffiliateStats } from './hooks/useAffiliateStats'
export { useAffiliateFunnel } from './hooks/useAffiliateFunnel'
export { AffiliateLanding } from './external/AffiliateLanding'
export { AffiliatePortal } from './external/AffiliatePortal'
export { AffiliateSignup } from './external/AffiliateSignup'
export { AffiliateLeaderboard } from './components/AffiliateLeaderboard'
export { SharePanel } from './components/SharePanel'
export { computeStage } from './funnel/stages'
export { shouldForceFirstShare, getActivationMessage } from './funnel/activation'
export { getNextMilestone } from './funnel/conversion'
export { getScalingMessage } from './funnel/scaling'
export { getShareTemplates } from './funnel/messaging'
export { getFunnelStats } from './funnel/metrics'
