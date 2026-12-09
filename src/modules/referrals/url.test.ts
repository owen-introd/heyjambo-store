import { describe, expect, it } from 'vitest'
import {
  buildSignupReferralPath,
  buildSignupReferralUrl,
  getReferrerIdFromSearch,
  normalizeReferrerId,
} from './url'

describe('referral url helpers', () => {
  it('reads the canonical referral query param', () => {
    expect(getReferrerIdFromSearch('?r=test123')).toBe('test123')
  })

  it('supports legacy ref params while normalizing to r', () => {
    expect(getReferrerIdFromSearch('?ref=legacy-partner')).toBe('legacy-partner')
    expect(buildSignupReferralPath('legacy-partner', '?ref=legacy-partner&utm_source=partner')).toBe(
      '/signup?utm_source=partner&r=legacy-partner',
    )
  })

  it('drops auth mode noise while preserving other query params', () => {
    expect(buildSignupReferralPath('test123', '?mode=signup&utm_campaign=launch')).toBe(
      '/signup?utm_campaign=launch&r=test123',
    )
  })

  it('builds canonical signup urls on the app domain', () => {
    expect(buildSignupReferralUrl('https://app.foundersnest.io', 'test123')).toBe(
      'https://app.foundersnest.io/signup?r=test123',
    )
  })

  it('trims invalid whitespace from referrer ids', () => {
    expect(normalizeReferrerId('  founder-42  ')).toBe('founder-42')
  })
})
