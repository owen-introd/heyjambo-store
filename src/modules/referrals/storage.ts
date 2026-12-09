import { getReferrerIdFromSearch, normalizeReferrerId } from './url'

export const REFERRER_ID_STORAGE_KEY = 'referrer_id'

function safeRead(key: string): string {
  try {
    return window.localStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

function safeWrite(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // ignore storage failures
  }
}

export function getStoredReferrerId(): string | null {
  const referrerId = normalizeReferrerId(safeRead(REFERRER_ID_STORAGE_KEY))
  return referrerId || null
}

export function persistReferrerId(referrerId: unknown): string | null {
  const normalizedReferrerId = normalizeReferrerId(referrerId)
  if (!normalizedReferrerId) return null

  safeWrite(REFERRER_ID_STORAGE_KEY, normalizedReferrerId)
  return normalizedReferrerId
}

export function captureReferrerIdFromLocation(
  locationLike: Pick<Location, 'search'> = window.location,
): string | null {
  const referrerId = getReferrerIdFromSearch(locationLike.search || '')
  if (!referrerId) return null

  return persistReferrerId(referrerId)
}
