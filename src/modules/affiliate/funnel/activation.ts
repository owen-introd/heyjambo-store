import type { FunnelStatsInput } from '../types'

export function shouldForceFirstShare(stats: FunnelStatsInput): boolean {
  return stats.shares === 0
}

export function getActivationMessage(): string {
  return 'Share your link to start earning'
}
