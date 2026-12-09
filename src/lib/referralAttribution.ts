export type StoredReferralAttribution = {
  referralCode: string
  source: string
  campaign: string
  landingPath: string
  visitorId: string
  capturedAt: string
  attributedAt?: string
  conversionId?: string
}

const REF_ATTR_KEY = 'fn_referral_attribution'
const REF_VISITOR_KEY = 'fn_referral_visitor'

function safeRead(key: string): string {
  try {
    return localStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

function safeWrite(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // ignore storage failures
  }
}

function normalizeCode(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '')
}

export function getOrCreateReferralVisitorId(): string {
  const existing = safeRead(REF_VISITOR_KEY).trim()
  if (existing) return existing
  const generated = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `visitor-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
  safeWrite(REF_VISITOR_KEY, generated)
  return generated
}

export function getStoredReferralAttribution(): StoredReferralAttribution | null {
  const raw = safeRead(REF_ATTR_KEY).trim()
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<StoredReferralAttribution>
    const referralCode = normalizeCode(String(parsed.referralCode || ''))
    if (!referralCode) return null
    return {
      referralCode,
      source: String(parsed.source || 'partner_share').trim() || 'partner_share',
      campaign: String(parsed.campaign || '').trim(),
      landingPath: String(parsed.landingPath || '/').trim() || '/',
      visitorId: String(parsed.visitorId || getOrCreateReferralVisitorId()).trim(),
      capturedAt: String(parsed.capturedAt || new Date().toISOString()),
      attributedAt: parsed.attributedAt ? String(parsed.attributedAt) : undefined,
      conversionId: parsed.conversionId ? String(parsed.conversionId) : undefined,
    }
  } catch {
    return null
  }
}

export function persistReferralAttribution(input: {
  referralCode: string
  source?: string
  campaign?: string
  landingPath?: string
}): StoredReferralAttribution | null {
  const referralCode = normalizeCode(input.referralCode)
  if (!referralCode) return null

  const visitorId = getOrCreateReferralVisitorId()
  const payload: StoredReferralAttribution = {
    referralCode,
    source: String(input.source || 'partner_share').trim() || 'partner_share',
    campaign: String(input.campaign || '').trim(),
    landingPath: String(input.landingPath || '/').trim() || '/',
    visitorId,
    capturedAt: new Date().toISOString(),
  }

  safeWrite(REF_ATTR_KEY, JSON.stringify(payload))
  return payload
}

export function captureReferralFromLocation(locationLike: Pick<Location, 'search' | 'pathname'> = window.location): StoredReferralAttribution | null {
  const params = new URLSearchParams(locationLike.search || '')
  const ref = normalizeCode(params.get('ref') || '')
  if (!ref) return null

  const source = String(params.get('src') || params.get('source') || 'partner_share').trim() || 'partner_share'
  const campaign = String(params.get('campaign') || params.get('utm_campaign') || '').trim()
  return persistReferralAttribution({
    referralCode: ref,
    source,
    campaign,
    landingPath: locationLike.pathname || '/',
  })
}

export function markStoredReferralAttributed(conversionId?: string): void {
  const current = getStoredReferralAttribution()
  if (!current) return
  const next: StoredReferralAttribution = {
    ...current,
    attributedAt: new Date().toISOString(),
    conversionId: conversionId || current.conversionId,
  }
  safeWrite(REF_ATTR_KEY, JSON.stringify(next))
}

export function isReferralAlreadyAttributed(ref: StoredReferralAttribution | null): boolean {
  return Boolean(ref?.attributedAt)
}
