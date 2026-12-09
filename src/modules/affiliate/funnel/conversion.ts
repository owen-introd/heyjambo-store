import type { FunnelStatsInput } from '../types'

export function getNextMilestone(stats: FunnelStatsInput): string {
  if (stats.conversions === 0) return '1 conversion = your first payout'
  if (stats.conversions < 3) return 'Unlock higher commission tier'
  return 'Scale your affiliate network'
}
