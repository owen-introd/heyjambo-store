import { useMemo } from 'react'
import { getActivationMessage, shouldForceFirstShare } from '../funnel/activation'
import { getNextMilestone } from '../funnel/conversion'
import { getShareTemplates } from '../funnel/messaging'
import { getFunnelStats } from '../funnel/metrics'
import { getScalingMessage } from '../funnel/scaling'
import { computeStage } from '../funnel/stages'
import type { FunnelStatsInput } from '../types'

export function useAffiliateFunnel(stats: FunnelStatsInput, link: string | null) {
  return useMemo(() => {
    const resolvedLink = link ?? ''
    return {
      stage: computeStage(stats),
      forceShare: shouldForceFirstShare(stats),
      activationMessage: getActivationMessage(),
      milestone: getNextMilestone(stats),
      scalingMessage: getScalingMessage(stats),
      templates: getShareTemplates(resolvedLink),
      metrics: getFunnelStats(stats),
    }
  }, [link, stats])
}
