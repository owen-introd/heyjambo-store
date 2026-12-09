import {
  getFreshSupabaseAccessToken,
  SUPABASE_ANON_PUBLISHABLE_KEY,
  SUPABASE_PROJECT_URL,
} from '@/integrations/supabase/client'
import type { PartnerPostEvent } from './types'

type RestMethod = 'GET' | 'POST'

async function authorizedRestRequest<T>(path: string, method: RestMethod, body?: unknown): Promise<T | null> {
  const accessToken = await getFreshSupabaseAccessToken()
  if (!accessToken) return null

  const response = await fetch(`${SUPABASE_PROJECT_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SUPABASE_ANON_PUBLISHABLE_KEY,
      Authorization: `Bearer ${accessToken}`,
      ...(body !== undefined ? { 'Content-Type': 'application/json', Prefer: 'return=representation' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) return null
  const text = await response.text()
  if (!text.trim()) return null
  return JSON.parse(text) as T
}

export async function fetchPartnerPostEvents(workspaceId: string, affiliateId: string): Promise<PartnerPostEvent[]> {
  const query = new URLSearchParams({
    select: 'id,workspace_id,affiliate_id,platform,event_type,created_at',
    workspace_id: `eq.${workspaceId}`,
    affiliate_id: `eq.${affiliateId}`,
    order: 'created_at.desc',
    limit: '500',
  })

  const rows = await authorizedRestRequest<PartnerPostEvent[]>(`partner_post_events?${query.toString()}`, 'GET')
  return Array.isArray(rows) ? rows : []
}

export async function recordPartnerPostEvent(input: {
  workspaceId: string
  affiliateId: string
  userId: string
  platform: PartnerPostEvent['platform']
  eventType: PartnerPostEvent['event_type']
  metadata?: Record<string, unknown>
}): Promise<void> {
  const payload = {
    workspace_id: input.workspaceId,
    affiliate_id: input.affiliateId,
    opportunity_id: '',
    platform: input.platform,
    event_type: input.eventType,
    metadata: input.metadata ?? {},
    created_by: input.userId,
  }

  await authorizedRestRequest<PartnerPostEvent[] | PartnerPostEvent>('partner_post_events', 'POST', payload)
}
