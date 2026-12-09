import { useCallback, useEffect, useMemo, useState } from 'react'
import { brand } from '@/config/brand'
import { supabase } from '@/integrations/supabase/client'
import { useAuth, useWorkspace } from '@/modules/auth'
import { buildSignupReferralUrl } from '@/modules/referrals/url'
import { ensureAffiliateProfile } from '../services/affiliateProfileService'
import type { AffiliateApplicationRow, AffiliateHookResult, AffiliateRow } from '../types'

function isAffiliatePolicyError(message: string): boolean {
  const normalized = String(message || '').toLowerCase()
  return (
    normalized.includes('row-level security policy') ||
    normalized.includes('permission denied') ||
    normalized.includes('not allowed') ||
    normalized.includes('forbidden')
  )
}

export function useAffiliate(): AffiliateHookResult {
  const { user } = useAuth()
  const { workspace } = useWorkspace()
  const [affiliate, setAffiliate] = useState<AffiliateRow | null>(null)
  const [application, setApplication] = useState<AffiliateApplicationRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!workspace?.id || !user?.id) {
      setAffiliate(null)
      setApplication(null)
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const existing = await supabase
        .from('affiliates')
        .select('*')
        .eq('workspace_id', workspace.id)
        .eq('user_id', user.id)
        .maybeSingle()

      let affiliateRow: AffiliateRow | null = null

      if (existing.error) {
        if (!isAffiliatePolicyError(existing.error.message || '')) {
          throw existing.error
        }

        const ensured = await ensureAffiliateProfile(workspace.id)
        if (!ensured.success || !ensured.affiliate) {
          throw new Error(ensured.error || 'Unable to provision your affiliate profile.')
        }
        affiliateRow = ensured.affiliate
      } else if (existing.data) {
        affiliateRow = existing.data
      } else {
        const ensured = await ensureAffiliateProfile(workspace.id)
        if (!ensured.success || !ensured.affiliate) {
          throw new Error(ensured.error || 'Unable to provision your affiliate profile.')
        }
        affiliateRow = ensured.affiliate
      }

      const applicationRes = await supabase
        .from('affiliate_applications')
        .select('*')
        .eq('workspace_id', workspace.id)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)

      if (applicationRes.error && String(applicationRes.error.code ?? '').toUpperCase() !== 'PGRST116') {
        throw applicationRes.error
      }

      setAffiliate(affiliateRow)
      setApplication(Array.isArray(applicationRes.data) && applicationRes.data.length > 0 ? applicationRes.data[0] : null)
    } catch (refreshError) {
      setAffiliate(null)
      setApplication(null)
      const message = refreshError instanceof Error ? refreshError.message : 'Unable to load affiliate profile.'
      setError(
        isAffiliatePolicyError(message)
          ? 'Unable to provision your affiliate profile right now.'
          : message,
      )
    } finally {
      setLoading(false)
    }
  }, [user, workspace?.id])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const link = useMemo(() => {
    if (!affiliate?.referral_code) return null
    return buildSignupReferralUrl(brand.appUrl, affiliate.referral_code)
  }, [affiliate?.referral_code])

  return {
    affiliate,
    application,
    link,
    referralCode: affiliate?.referral_code ?? null,
    loading,
    error,
    refresh,
  }
}
