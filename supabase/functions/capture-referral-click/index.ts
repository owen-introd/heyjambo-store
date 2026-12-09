import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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

function getIpAddress(req: Request): string {
  const cfIp = toText(req.headers.get('cf-connecting-ip'))
  if (cfIp) return cfIp
  const forwarded = toText(req.headers.get('x-forwarded-for'))
  if (forwarded) return forwarded.split(',')[0].trim()
  return ''
}

async function sha256(input: string): Promise<string> {
  const payload = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', payload)
  const bytes = Array.from(new Uint8Array(digest))
  return bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (!SUPABASE_URL || !SERVICE_KEY) {
    return jsonResponse(500, { success: false, error: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured' })
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY)

  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const referralCode = toText(body.referralCode).toLowerCase()
    const source = toText(body.source, 'partner_share').slice(0, 80)
    const campaign = toText(body.campaign, '').slice(0, 120)
    const landingPath = toText(body.landingPath, '/').slice(0, 260)
    const rawVisitorId = toText(body.visitorId)
    const visitorId = rawVisitorId || crypto.randomUUID()
    const userAgent = toText(req.headers.get('user-agent')).slice(0, 500)

    if (!referralCode || referralCode.length < 2) {
      return jsonResponse(400, { success: false, error: 'referralCode is required' })
    }

    const affiliateRes = await (admin.from('affiliates') as any)
      .select('id,workspace_id,referral_code,status')
      .eq('referral_code', referralCode)
      .maybeSingle()

    if (affiliateRes.error || !affiliateRes.data || affiliateRes.data.status !== 'active') {
      return jsonResponse(404, { success: false, error: 'Referral code not found' })
    }

    const affiliateId = String(affiliateRes.data.id)
    const workspaceId = String(affiliateRes.data.workspace_id)

    const dedupeSince = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const existingRes = await (admin.from('referrals') as any)
      .select('id,clicked_at')
      .eq('affiliate_id', affiliateId)
      .eq('visitor_id', visitorId)
      .eq('landing_path', landingPath)
      .gte('clicked_at', dedupeSince)
      .order('clicked_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!existingRes.error && existingRes.data?.id) {
      return jsonResponse(200, {
        success: true,
        deduped: true,
        referralId: existingRes.data.id,
        visitorId,
        workspaceId,
      })
    }

    const ipAddress = getIpAddress(req)
    const ipHash = ipAddress ? await sha256(ipAddress) : ''

    const insertRes = await (admin.from('referrals') as any)
      .insert({
        workspace_id: workspaceId,
        affiliate_id: affiliateId,
        referral_code: referralCode,
        visitor_id: visitorId,
        source,
        campaign,
        landing_path: landingPath,
        ip_hash: ipHash,
        user_agent: userAgent,
      })
      .select('id')
      .single()

    if (insertRes.error) {
      throw new Error(insertRes.error.message)
    }

    return jsonResponse(200, {
      success: true,
      referralId: insertRes.data.id,
      visitorId,
      workspaceId,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return jsonResponse(500, { success: false, error: message })
  }
})
