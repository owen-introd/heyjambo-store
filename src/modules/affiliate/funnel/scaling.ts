import type { FunnelStatsInput } from '../types'

export function getScalingMessage(stats: FunnelStatsInput): string {
  if (stats.conversions >= 10) return 'You have a repeatable referral engine. Double down on top channels.'
  if (stats.conversions >= 3) return 'You are converting consistently. Package your best message and share cadence.'
  if (stats.clicks > 0) return 'Traffic is coming in. Tighten your call-to-action and proof.'
  return 'Your next unlock is consistent sharing across the channels you already own.'
}
