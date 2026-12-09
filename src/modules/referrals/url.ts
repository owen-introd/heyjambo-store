export function normalizeReferrerId(value: unknown): string {
  return String(value ?? '').trim().slice(0, 160)
}

export function getReferrerIdFromSearch(search: string): string | null {
  const params = new URLSearchParams(search || '')
  const referrerId = normalizeReferrerId(params.get('r'))
  if (referrerId) return referrerId

  const legacyReferrerId = normalizeReferrerId(params.get('ref'))
  return legacyReferrerId || null
}

export function buildSignupReferralPath(
  referrerId: unknown,
  search: string | URLSearchParams | null = null,
): string {
  const params = new URLSearchParams(
    search instanceof URLSearchParams
      ? search.toString()
      : typeof search === 'string'
        ? search
        : '',
  )

  params.delete('mode')
  params.delete('ref')
  params.delete('r')

  const normalizedReferrerId = normalizeReferrerId(referrerId)
  if (normalizedReferrerId) {
    params.set('r', normalizedReferrerId)
  }

  const query = params.toString()
  return `/signup${query ? `?${query}` : ''}`
}

export function buildSignupReferralUrl(
  appUrl: string,
  referrerId: unknown,
  search: string | URLSearchParams | null = null,
): string {
  return new URL(buildSignupReferralPath(referrerId, search), appUrl).toString()
}
