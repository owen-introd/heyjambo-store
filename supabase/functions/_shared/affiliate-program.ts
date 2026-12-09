export type AffiliateTier = 'explorer' | 'builder' | 'ecosystem' | 'nest_elite'
export type AffiliatePayoutType = 'flat' | 'recurring_percent'

export type AffiliateApplicationInput = {
  full_name: string
  email: string
  company_name?: string
  role_title?: string
  website?: string
  audience_size?: number
  expected_referrals?: number
  channels?: string[]
  promo_plan?: string
  motivation?: string
  agreed_to_terms?: boolean
  source?: string
  metadata?: Record<string, unknown>
}

export type NormalizedAffiliateApplication = {
  fullName: string
  email: string
  companyName: string
  roleTitle: string
  website: string
  audienceSize: number
  expectedReferrals: number
  channels: string[]
  promoPlan: string
  motivation: string
  agreedToTerms: boolean
  source: string
  metadata: Record<string, unknown>
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeWebsite(value: string): string {
  const raw = asString(value)
  if (!raw) return ''
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  try {
    const parsed = new URL(withProtocol)
    if (!['http:', 'https:'].includes(parsed.protocol)) return ''
    return parsed.toString()
  } catch {
    return ''
  }
}

function uniqueStrings(values: unknown): string[] {
  if (!Array.isArray(values)) return []
  return Array.from(
    new Set(
      values
        .map((value) => asString(value))
        .filter(Boolean)
        .slice(0, 8),
    ),
  )
}

function toNonNegativeInteger(value: unknown): number {
  const normalized = Number(value)
  if (!Number.isFinite(normalized) || normalized < 0) return 0
  return Math.round(normalized)
}

export function normalizeAffiliateApplicationPayload(input: AffiliateApplicationInput): NormalizedAffiliateApplication {
  return {
    fullName: asString(input.full_name),
    email: asString(input.email).toLowerCase(),
    companyName: asString(input.company_name),
    roleTitle: asString(input.role_title),
    website: normalizeWebsite(asString(input.website)),
    audienceSize: toNonNegativeInteger(input.audience_size),
    expectedReferrals: toNonNegativeInteger(input.expected_referrals),
    channels: uniqueStrings(input.channels),
    promoPlan: asString(input.promo_plan),
    motivation: asString(input.motivation),
    agreedToTerms: Boolean(input.agreed_to_terms),
    source: asString(input.source) || 'partner.foundersnest.io',
    metadata: input.metadata && typeof input.metadata === 'object' && !Array.isArray(input.metadata)
      ? { ...(input.metadata as Record<string, unknown>) }
      : {},
  }
}

export function validateAffiliateApplicationPayload(input: NormalizedAffiliateApplication): string | null {
  if (input.fullName.length < 2) return 'Full name is required.'
  if (!input.email.includes('@')) return 'Valid email is required.'
  if (!input.agreedToTerms) return 'Terms must be accepted.'
  if (input.website && !/^https?:\/\//i.test(input.website)) return 'Website must be a valid URL.'
  if (input.expectedReferrals > 100000) return 'Expected referrals is too high.'
  if (input.audienceSize > 100000000) return 'Audience size is too high.'
  return null
}

export function buildAffiliateReferralCodeCandidates(input: {
  email?: string
  workspaceId?: string
  userId?: string
  fullName?: string
}): string[] {
  const emailBase = asString(input.email).split('@')[0]
  const nameBase = asString(input.fullName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const base = (emailBase || nameBase || 'partner')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28) || 'partner'
  const workspace = asString(input.workspaceId).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 10)
  const user = asString(input.userId).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(-6)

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

export function payoutConfigForTier(tier: AffiliateTier): { payoutType: AffiliatePayoutType; payoutValue: number } {
  switch (tier) {
    case 'builder':
      return { payoutType: 'recurring_percent', payoutValue: 25 }
    case 'ecosystem':
      return { payoutType: 'recurring_percent', payoutValue: 30 }
    case 'nest_elite':
      return { payoutType: 'recurring_percent', payoutValue: 35 }
    case 'explorer':
    default:
      return { payoutType: 'recurring_percent', payoutValue: 20 }
  }
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function buildAffiliateApplicationFingerprint(input: NormalizedAffiliateApplication): Promise<string> {
  const fingerprintSource = [
    input.fullName.toLowerCase(),
    input.email,
    input.website.toLowerCase(),
    input.companyName.toLowerCase(),
  ].join('|')
  return sha256Hex(fingerprintSource)
}
