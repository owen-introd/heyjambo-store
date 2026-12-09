import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  buildAffiliateApplicationFingerprint,
  normalizeAffiliateApplicationPayload,
  validateAffiliateApplicationPayload,
} from '../_shared/affiliate-program.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

function parseBearerToken(req: Request): string {
  const header = req.headers.get('authorization') || req.headers.get('Authorization') || ''
  const [scheme, token] = header.split(' ')
  if (!scheme || !token || scheme.toLowerCase() !== 'bearer') return ''
  return token.trim()
}

function parseClientIp(req: Request): string {
  const candidates = [
    req.headers.get('cf-connecting-ip'),
    req.headers.get('x-real-ip'),
    req.headers.get('x-forwarded-for')?.split(',')[0] ?? '',
  ]
  for (const candidate of candidates) {
    const normalized = String(candidate || '').trim()
    if (normalized) return normalized
  }
  return ''
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

async function resolveAuthenticatedUser(
  admin: ReturnType<typeof createClient>,
  req: Request,
): Promise<{ userId: string | null; email: string | null }> {
  const token = parseBearerToken(req)
  if (!token) return { userId: null, email: null }
  try {
    const { data, error } = await admin.auth.getUser(token)
    if (error || !data.user) return { userId: null, email: null }
    return {
      userId: data.user.id,
      email: data.user.email ?? null,
    }
  } catch {
    return { userId: null, email: null }
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return jsonResponse(405, { success: false, error: 'Method not allowed' })

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse(500, { success: false, error: 'Server misconfigured' })
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = asString(body.action) || 'submit_application'
    if (action !== 'submit_application') {
      return jsonResponse(400, { success: false, error: 'Unsupported action' })
    }

    const normalized = normalizeAffiliateApplicationPayload(body as any)
    const validationError = validateAffiliateApplicationPayload(normalized)
    if (validationError) {
      return jsonResponse(400, { success: false, error: validationError })
    }

    const authUser = await resolveAuthenticatedUser(admin, req)
    const workspaceIdCandidate = asString(body.workspace_id)
    let workspaceId: string | null = null
    if (authUser.userId && workspaceIdCandidate) {
      const membershipRes = await (admin.from('workspace_memberships') as any)
        .select('workspace_id')
        .eq('workspace_id', workspaceIdCandidate)
        .eq('user_id', authUser.userId)
        .eq('status', 'active')
        .maybeSingle()
      if (!membershipRes.error && membershipRes.data?.workspace_id) {
        workspaceId = String(membershipRes.data.workspace_id)
      }
    }

    const ipAddress = parseClientIp(req)
    const ipHash = ipAddress ? await sha256Hex(ipAddress) : ''
    const userAgent = asString(req.headers.get('user-agent'))
    const fingerprint = await buildAffiliateApplicationFingerprint(normalized)

    if (ipHash) {
      const sinceHour = new Date(Date.now() - 60 * 60 * 1000).toISOString()
      const recentIpRes = await (admin.from('affiliate_applications') as any)
        .select('id', { count: 'exact', head: true })
        .eq('source_ip_hash', ipHash)
        .gte('created_at', sinceHour)
      const recentIpCount = Number(recentIpRes.count ?? 0)
      if (recentIpCount >= 5) {
        return jsonResponse(429, { success: false, error: 'Too many applications from this network. Try again later.' })
      }
    }

    const existingRes = await (admin.from('affiliate_applications') as any)
      .select('id,status,review_notes,user_id,workspace_id')
      .eq('email_normalized', normalized.email)
      .maybeSingle()

    if (existingRes.error) {
      throw new Error(existingRes.error.message)
    }

    if (existingRes.data?.id) {
      const existingStatus = asString(existingRes.data.status) || 'submitted'
      if (['submitted', 'reviewing', 'approved', 'waitlist'].includes(existingStatus)) {
        const patch: Record<string, unknown> = {}
        if (!existingRes.data.user_id && authUser.userId) patch.user_id = authUser.userId
        if (!existingRes.data.workspace_id && workspaceId) patch.workspace_id = workspaceId
        if (Object.keys(patch).length > 0) {
          await (admin.from('affiliate_applications') as any)
            .update(patch)
            .eq('id', existingRes.data.id)
        }
        return jsonResponse(200, {
          success: true,
          existing: true,
          applicationId: existingRes.data.id,
          status: existingStatus,
        })
      }

      const resetRes = await (admin.from('affiliate_applications') as any)
        .update({
          full_name: normalized.fullName,
          company_name: normalized.companyName,
          role_title: normalized.roleTitle,
          website: normalized.website,
          audience_size: normalized.audienceSize,
          expected_referrals: normalized.expectedReferrals,
          channels: normalized.channels,
          promo_plan: normalized.promoPlan,
          motivation: normalized.motivation,
          agreed_to_terms: normalized.agreedToTerms,
          source: normalized.source,
          user_id: authUser.userId ?? existingRes.data.user_id ?? null,
          workspace_id: workspaceId ?? existingRes.data.workspace_id ?? null,
          metadata: {
            ...normalized.metadata,
            last_submission_user_agent: userAgent,
          },
          source_ip_hash: ipHash,
          source_user_agent: userAgent,
          submission_fingerprint: fingerprint,
          review_notes: '',
          reviewed_at: null,
          reviewed_by: null,
          status: 'submitted',
        })
        .eq('id', existingRes.data.id)
        .select('id,status')
        .single()

      if (resetRes.error) throw new Error(resetRes.error.message)

      return jsonResponse(200, {
        success: true,
        resubmitted: true,
        applicationId: resetRes.data.id,
        status: resetRes.data.status,
      })
    }

    const duplicateFingerprintRes = await (admin.from('affiliate_applications') as any)
      .select('id,status')
      .eq('submission_fingerprint', fingerprint)
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .maybeSingle()

    if (!duplicateFingerprintRes.error && duplicateFingerprintRes.data?.id) {
      return jsonResponse(200, {
        success: true,
        existing: true,
        applicationId: duplicateFingerprintRes.data.id,
        status: duplicateFingerprintRes.data.status,
      })
    }

    const insertRes = await (admin.from('affiliate_applications') as any)
      .insert({
        full_name: normalized.fullName,
        email: normalized.email,
        company_name: normalized.companyName,
        role_title: normalized.roleTitle,
        website: normalized.website,
        audience_size: normalized.audienceSize,
        expected_referrals: normalized.expectedReferrals,
        channels: normalized.channels,
        promo_plan: normalized.promoPlan,
        motivation: normalized.motivation,
        agreed_to_terms: normalized.agreedToTerms,
        source: normalized.source,
        user_id: authUser.userId,
        workspace_id: workspaceId,
        metadata: normalized.metadata,
        source_ip_hash: ipHash,
        source_user_agent: userAgent,
        submission_fingerprint: fingerprint,
        status: 'submitted',
      })
      .select('id,status')
      .single()

    if (insertRes.error) throw new Error(insertRes.error.message)

    return jsonResponse(200, {
      success: true,
      applicationId: insertRes.data.id,
      status: insertRes.data.status,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return jsonResponse(500, { success: false, error: message })
  }
})
