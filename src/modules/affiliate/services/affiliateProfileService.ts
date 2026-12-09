import { brand } from '@/config/brand'
import { supabase } from '@/integrations/supabase/client'
import { invokeEdgeApi } from '@/lib/api'
import { buildSignupReferralUrl } from '@/modules/referrals/url'
import type { AffiliateRow } from '../types'

type EnsureAffiliateProfileResponse = {
  success: boolean
  affiliate: AffiliateRow | null
  referralLink: string | null
  error?: string | null
}

function text(value: unknown, max = 500): string {
  return String(value ?? '').trim().slice(0, max)
}

function errorMessage(error: unknown, fallback = ''): string {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    return text((error as { message?: unknown }).message, 1000) || fallback
  }
  return text(error, 1000) || fallback
}

function isPolicyError(message: string): boolean {
  const normalized = message.toLowerCase()
  return (
    normalized.includes('row-level security policy') ||
    normalized.includes('permission denied') ||
    normalized.includes('not allowed') ||
    normalized.includes('forbidden')
  )
}

function buildReferralCodeCandidates(input: {
  email?: string
  workspaceId?: string
  userId?: string
  fullName?: string
}): string[] {
  const emailBase = text(input.email).split('@')[0]
  const nameBase = text(input.fullName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const base = (emailBase || nameBase || 'partner')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28) || 'partner'
  const workspace = text(input.workspaceId).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 10)
  const user = text(input.userId).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(-6)

  return Array.from(
    new Set(
      [
        base,
        workspace ? `${base}-${workspace}` : '',
        user ? `${base}-${user}` : '',
        workspace && user ? `${base}-${workspace}-${user}` : '',
      ].filter(Boolean),
    ),
  )
}

function buildReferralLink(referralCode: string | null | undefined): string | null {
  const safeCode = text(referralCode, 160).toLowerCase()
  if (!safeCode) return null
  return buildSignupReferralUrl(brand.appUrl, safeCode)
}

async function ensureAffiliateProfileDirect(workspaceId: string): Promise<EnsureAffiliateProfileResponse> {
  const authResult = await supabase.auth.getUser()
  if (authResult.error || !authResult.data.user) {
    throw new Error(authResult.error?.message || 'Unable to load your user profile.')
  }

  const user = authResult.data.user
  const requestedDisplayName = text(
    user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Founder',
    200,
  )

  const existing = await supabase
    .from('affiliates')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (existing.error) {
    throw existing.error
  }

  if (existing.data) {
    const patch: Record<string, unknown> = {}
    if (!text(existing.data.display_name, 200) && requestedDisplayName) patch.display_name = requestedDisplayName
    if (text(existing.data.status, 60).toLowerCase() !== 'active') patch.status = 'active'
    if (!text(existing.data.tier, 60)) patch.tier = 'explorer'
    if (!text(existing.data.payout_type, 60)) patch.payout_type = 'recurring_percent'
    if (!Number.isFinite(Number(existing.data.payout_value)) || Number(existing.data.payout_value) <= 0) {
      patch.payout_value = 20
    }

    if (Object.keys(patch).length === 0) {
      return {
        success: true,
        affiliate: existing.data,
        referralLink: buildReferralLink(existing.data.referral_code),
      }
    }

    const updated = await supabase
      .from('affiliates')
      .update(patch)
      .eq('id', existing.data.id)
      .select('*')
      .single()

    if (updated.error || !updated.data) {
      throw updated.error || new Error('Unable to update your affiliate profile.')
    }

    return {
      success: true,
      affiliate: updated.data,
      referralLink: buildReferralLink(updated.data.referral_code),
    }
  }

  const candidates = buildReferralCodeCandidates({
    email: user.email,
    workspaceId,
    userId: user.id,
    fullName: requestedDisplayName,
  })

  let lastError = 'Unable to provision your affiliate profile.'
  for (const referralCode of candidates) {
    const created = await supabase
      .from('affiliates')
      .insert({
        workspace_id: workspaceId,
        user_id: user.id,
        referral_code: referralCode,
        display_name: requestedDisplayName,
        tier: 'explorer',
        payout_type: 'recurring_percent',
        payout_value: 20,
        status: 'active',
      })
      .select('*')
      .single()

    if (!created.error && created.data) {
      return {
        success: true,
        affiliate: created.data,
        referralLink: buildReferralLink(created.data.referral_code),
      }
    }

    lastError = created.error?.message || lastError
    if (String(created.error?.code || '') !== '23505') break
  }

  throw new Error(lastError)
}

export async function ensureAffiliateProfile(workspaceId: string): Promise<EnsureAffiliateProfileResponse> {
  const safeWorkspaceId = String(workspaceId || '').trim()
  if (!safeWorkspaceId) {
    return {
      success: false,
      affiliate: null,
      referralLink: null,
      error: 'workspaceId is required',
    }
  }

  try {
    return await ensureAffiliateProfileDirect(safeWorkspaceId)
  } catch (error) {
    const message = errorMessage(error)
    if (!isPolicyError(message)) {
      throw error
    }

    return invokeEdgeApi<EnsureAffiliateProfileResponse>('messaging-bus', {
      action: 'ensure_affiliate_profile',
      workspaceId: safeWorkspaceId,
      source: 'partners',
      module: 'affiliate',
    })
  }
}
