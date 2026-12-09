import { invokeEdgeApi } from '@/lib/api'

export function buildAffiliateInviteMessage(name: string, link: string): string {
  const safeName = String(name || '').trim() || 'there'
  const safeLink = String(link || '').trim()
  return `Hey ${safeName}, I've been using FoundersNest to unlock startup credits and funding opportunities - thought you'd love this. Here's my invite: ${safeLink}`
}

type SendAffiliateInviteEmailParams = {
  workspaceId: string
  inviterUserId: string
  inviterName: string
  inviterEmail?: string | null
  inviteeName: string
  inviteeEmail: string
  personalMessage: string
  referralLink: string
  rewardContext?: {
    rewardId?: string
    rewardName?: string
  } | null
  source?: 'partners' | 'rewards'
}

type SendAffiliateInviteEmailResult = {
  success: boolean
  deliveryMode?: 'transactional' | 'event'
  skipped?: boolean
  error?: string | null
}

export async function sendAffiliateInviteEmail(
  params: SendAffiliateInviteEmailParams,
): Promise<SendAffiliateInviteEmailResult> {
  const response = await invokeEdgeApi<SendAffiliateInviteEmailResult>('messaging-bus', {
    action: 'affiliate_invite',
    workspaceId: params.workspaceId,
    inviterUserId: params.inviterUserId,
    inviterName: params.inviterName,
    inviterEmail: params.inviterEmail ?? null,
    inviteeName: params.inviteeName,
    inviteeEmail: params.inviteeEmail,
    personalMessage: params.personalMessage,
    referralLink: params.referralLink,
    rewardContext: params.rewardContext ?? null,
    source: params.source ?? (params.rewardContext ? 'rewards' : 'partners'),
    module: 'affiliate',
  })

  return {
    success: Boolean(response?.success),
    deliveryMode: response?.deliveryMode,
    skipped: Boolean(response?.skipped),
    error: response?.error ?? null,
  }
}
