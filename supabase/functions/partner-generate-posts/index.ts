import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { requireUserOrServiceRole, requireWorkspaceAccess } from '../_shared/edge-auth.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type Platform = 'linkedin' | 'x' | 'threads'

type OpportunityPayload = {
  id?: string
  title?: string
  category?: string
  organization?: string
  fundingAmount?: string
  deadline?: string
  link?: string
}

type ScoreBreakdown = {
  hookStrength: number
  emotionalTrigger: number
  clarity: number
  shareability: number
  platformOptimization: number
  ctaStrength: number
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

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)))
}

function scorePost(content: string, platform: Platform): { score: number; breakdown: ScoreBreakdown } {
  const lower = content.toLowerCase()
  const length = content.length
  const hasNumber = /\d|\$|%/.test(content)
  const hasUrgency = /today|now|deadline|closing|last|urgent|fast|live/i.test(content)
  const hasOpportunity = /grant|accelerator|competition|conference|fellowship|funding/i.test(content)
  const hasCallToAction = /apply|join|get access|track|start|discover|sign up/i.test(content)
  const hasQuestionHook = /\?/.test(content.split('\n')[0] || content)

  const hookStrength = clamp((hasQuestionHook ? 24 : 16) + (hasNumber ? 22 : 12) + (length >= 120 && length <= 360 ? 18 : 10))
  const emotionalTrigger = clamp((hasUrgency ? 38 : 20) + (/founders|startup|builder|operator/i.test(lower) ? 30 : 20))
  const clarity = clamp(90 - Math.abs(220 - length) / 3)
  const shareability = clamp((/\n/.test(content) ? 22 : 14) + (hasOpportunity ? 28 : 16) + (hasCallToAction ? 20 : 10))
  const platformOptimization = clamp(
    platform === 'x'
      ? (length <= 270 ? 88 : 56)
      : platform === 'threads'
        ? (length <= 380 ? 84 : 60)
        : (length <= 600 ? 86 : 62)
  )
  const ctaStrength = clamp((hasCallToAction ? 56 : 26) + (content.includes('http') ? 24 : 10))

  const score = clamp(
    hookStrength * 0.24 +
    emotionalTrigger * 0.14 +
    clarity * 0.18 +
    shareability * 0.16 +
    platformOptimization * 0.14 +
    ctaStrength * 0.14
  )

  return {
    score,
    breakdown: {
      hookStrength,
      emotionalTrigger,
      clarity,
      shareability,
      platformOptimization,
      ctaStrength,
    },
  }
}

function buildVariations(platform: Platform, opportunity: OpportunityPayload, referralLink: string): string[] {
  const title = toText(opportunity.title, 'high-value startup opportunity')
  const org = toText(opportunity.organization, 'a top program')
  const amount = toText(opportunity.fundingAmount)
  const deadline = toText(opportunity.deadline)
  const category = toText(opportunity.category, 'opportunity')

  const fundingLine = amount ? `Funding: ${amount}.` : ''
  const deadlineLine = deadline ? `Deadline: ${deadline}.` : ''

  const base = [
    `Founders building right now: ${title} from ${org} is open. ${fundingLine} ${deadlineLine} FoundersNest tracks opportunities like this daily. Apply here: ${referralLink}`,
    `If you are a startup founder, this ${category} is worth a look: ${title}. ${fundingLine} ${deadlineLine} FoundersNest tracks grants, accelerators, and conferences in one feed. Access it here: ${referralLink}`,
    `Most founders hear about opportunities too late. ${title} from ${org} is currently open. ${fundingLine} ${deadlineLine} Track this and more with FoundersNest: ${referralLink}`,
    `Quick founder heads-up: ${title} is live now. ${fundingLine} ${deadlineLine} FoundersNest is where we track these opportunities before deadlines hit. See it here: ${referralLink}`,
    `Founder operators: this one is active now — ${title} (${org}). ${fundingLine} ${deadlineLine} FoundersNest tracks these opportunities in real time. Jump in: ${referralLink}`,
  ]

  if (platform === 'x') {
    return base.map((line) => line.replace('FoundersNest tracks opportunities like this daily. ', '').replace('FoundersNest tracks these opportunities in real time. ', ''))
  }

  if (platform === 'threads') {
    return base.map((line) => `${line}\n\nSharing because founder deadlines move fast.`)
  }

  return base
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
    const workspaceId = toText(body.workspaceId)
    const platform = (toText(body.platform, 'linkedin').toLowerCase() as Platform)
    const referralLink = toText(body.referralLink)
    const opportunity = (body.opportunity ?? {}) as OpportunityPayload

    if (!workspaceId) return jsonResponse(400, { success: false, error: 'workspaceId is required' })
    if (!referralLink) return jsonResponse(400, { success: false, error: 'referralLink is required' })
    if (!['linkedin', 'x', 'threads'].includes(platform)) {
      return jsonResponse(400, { success: false, error: 'platform must be linkedin, x, or threads' })
    }

    const accessError = await requireWorkspaceAccess(authResult.auth, workspaceId, corsHeaders, SUPABASE_URL, SERVICE_KEY)
    if (accessError) return accessError

    const affiliateRes = await (admin.from('affiliates') as any)
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', authResult.auth.userId)
      .maybeSingle()

    const affiliateId = !affiliateRes.error && affiliateRes.data?.id ? String(affiliateRes.data.id) : null

    const variants = buildVariations(platform, opportunity, referralLink)
      .slice(0, 5)
      .map((content, index) => {
        const scored = scorePost(content, platform)
        return {
          variationLabel: `Post ${String.fromCharCode(65 + index)}`,
          content,
          viralScore: scored.score,
          scoreBreakdown: scored.breakdown,
          generatedByAI: true,
        }
      })
      .sort((a, b) => b.viralScore - a.viralScore)

    const rows = variants.map((variant) => ({
      workspace_id: workspaceId,
      affiliate_id: affiliateId,
      opportunity_id: toText(opportunity.id),
      opportunity_title: toText(opportunity.title),
      opportunity_category: toText(opportunity.category),
      opportunity_link: toText(opportunity.link),
      referral_link: referralLink,
      platform,
      variation_label: variant.variationLabel,
      content: variant.content,
      viral_score: variant.viralScore,
      score_breakdown: variant.scoreBreakdown,
      generated_by_ai: variant.generatedByAI,
      created_by: authResult.auth.userId,
      metadata: {
        organization: toText(opportunity.organization),
        fundingAmount: toText(opportunity.fundingAmount),
        deadline: toText(opportunity.deadline),
      },
    }))

    const insertRes = await (admin.from('partner_post_generations') as any)
      .insert(rows)
      .select('id,variation_label,content,viral_score,score_breakdown,platform,created_at')

    if (insertRes.error) {
      throw new Error(insertRes.error.message)
    }

    await (admin.from('partner_post_events') as any).insert({
      workspace_id: workspaceId,
      affiliate_id: affiliateId,
      opportunity_id: toText(opportunity.id),
      platform,
      event_type: 'generated',
      event_value: variants.length,
      created_by: authResult.auth.userId,
      metadata: {
        opportunityTitle: toText(opportunity.title),
      },
    })

    return jsonResponse(200, {
      success: true,
      platform,
      variations: (insertRes.data ?? []).map((row: any) => ({
        id: row.id,
        variationLabel: row.variation_label,
        content: row.content,
        viralScore: Number(row.viral_score ?? 0),
        scoreBreakdown: row.score_breakdown ?? {},
        platform: row.platform,
        createdAt: row.created_at,
      })),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return jsonResponse(500, { success: false, error: message })
  }
})
