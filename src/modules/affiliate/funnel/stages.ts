import type { FunnelStage, FunnelStatsInput } from '../types'

export function computeStage(stats: FunnelStatsInput): FunnelStage {
  if (stats.conversions > 3) return 'scaled'
  if (stats.conversions > 0) return 'converted'
  if (stats.clicks > 0) return 'clicked'
  if (stats.shares > 0) return 'shared'
  return 'new'
}
