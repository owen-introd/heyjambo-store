import type { FunnelMetrics, FunnelStatsInput } from '../types'

export function getFunnelStats(stats: FunnelStatsInput): FunnelMetrics {
  return {
    ctr: stats.shares > 0 ? stats.clicks / stats.shares : 0,
    conversionRate: stats.clicks > 0 ? stats.conversions / stats.clicks : 0,
  }
}
