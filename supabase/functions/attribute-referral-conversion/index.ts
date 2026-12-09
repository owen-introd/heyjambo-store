import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { requireUserOrServiceRole } from '../_shared/edge-auth.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const authResult = await requireUserOrServiceRole(req, corsHeaders)
  if (!authResult.ok) return authResult.response

  if (!SUPABASE_URL || !SERVICE_KEY) {
    return jsonResponse(500, { success: false, error: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured' })
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY)

  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const referralCode = toText(body.referralCode).toLowerCase()
    const visitorId = toText(body.visitorId)
    const forcedUserId = toText(body.userId)

    const userId = authResult.auth.userId || forcedUserId
    if (!userId) {
      return jsonResponse(401, { success: false, error: 'User identity required' })
    }

    if (!referralCode || referralCode.length < 2) {
      return jsonResponse(400, { success: false, error: 'referralCode is required' })
    }

    const affiliateRes = await (admin.from('affiliates') as any)
      .select('id,workspace_id,user_id,referral_code,status')
      .eq('referral_code', referralCode)
      .maybeSingle()

    if (affiliateRes.error || !affiliateRes.data || affiliateRes.data.status !== 'active') {
      return jsonResponse(404, { success: false, error: 'Referral code not found' })
    }

    const affiliateId = String(affiliateRes.data.id)
    const workspaceId = String(affiliateRes.data.workspace_id)
    const affiliateUserId = toText(affiliateRes.data.user_id)

    if (affiliateUserId && affiliateUserId === userId) {
      return jsonResponse(200, { success: true, skipped: 'self_referral' })
    }

    const subscriptionId = `signup:${userId}`
    const existingRes = await (admin.from('conversions') as any)
      .select('id,status')
      .eq('affiliate_id', affiliateId)
      .eq('subscription_id', subscriptionId)
      .limit(1)
      .maybeSingle()

    if (!existingRes.error && existingRes.data?.id) {
      return jsonResponse(200, { success: true, existing: true, conversionId: existingRes.data.id, status: existingRes.data.status })
    }

    let referralId: string | null = null
    if (visitorId) {
      const referralRes = await (admin.from('referrals') as any)
        .select('id')
        .eq('affiliate_id', affiliateId)
        .eq('visitor_id', visitorId)
        .order('clicked_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (!referralRes.error && referralRes.data?.id) referralId = String(referralRes.data.id)
    }

    if (!referralId) {
      const referralRes = await (admin.from('referrals') as any)
        .select('id')
        .eq('affiliate_id', affiliateId)
        .eq('referral_code', referralCode)
        .order('clicked_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (!referralRes.error && referralRes.data?.id) referralId = String(referralRes.data.id)
    }

    const insertRes = await (admin.from('conversions') as any)
      .insert({
        workspace_id: workspaceId,
        referral_id: referralId,
        affiliate_id: affiliateId,
        user_id: userId,
        subscription_id: subscriptionId,
        revenue_cents: 0,
        commission_cents: 0,
        status: 'pending',
      })
      .select('id,status')
      .single()

    if (insertRes.error) {
      throw new Error(insertRes.error.message)
    }

    return jsonResponse(200, {
      success: true,
      conversionId: insertRes.data.id,
      status: insertRes.data.status,
      workspaceId,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return jsonResponse(500, { success: false, error: message })
  }
})
