import { describe, expect, it } from 'vitest'
import { buildProductShareLinks, buildStoreReferralLink, createEmptyAffiliateSummary } from './affiliateService'
import type { CommerceProduct } from '../types'

function makeProduct(id: string, title: string, handle: string): CommerceProduct {
  return {
    id,
    handle,
    title,
    description: `${title} description`,
    category: 'T-shirt',
    featured: false,
    tags: [],
    onlineStoreUrl: null,
    featuredImageUrl: null,
    featuredImageAlt: null,
    images: [],
    collections: [],
    variants: [],
    priceRange: {
      minAmount: '28.00',
      maxAmount: '28.00',
      currency: 'USD',
    },
    access: {
      canCheckout: true,
      lockedReason: null,
      claimEligible: false,
      canClaimWithCredits: false,
      claimLockedReason: null,
      featured: false,
      premiumOnly: false,
      portfolioOnly: false,
      ecosystemOnly: false,
    },
  }
}

describe('affiliateService', () => {
  it('builds store referral links with product and campaign context', () => {
    expect(
      buildStoreReferralLink('partner-01', {
        productId: 'prod_1',
        campaign: 'commerce-drop',
      }),
    ).toContain('/store?ref=partner-01&product=prod_1&campaign=commerce-drop')
  })

  it('creates product-level share links from the catalog', () => {
    const links = buildProductShareLinks('partner-01', [
      makeProduct('prod_1', 'Founder Tee', 'founder-tee'),
      makeProduct('prod_2', 'Signal Hoodie', 'signal-hoodie'),
    ])

    expect(links).toHaveLength(2)
    expect(links[0]).toMatchObject({
      productId: 'prod_1',
      title: 'Founder Tee',
    })
    expect(links[0].url).toContain('campaign=commerce-founder-tee')
  })

  it('returns a predictable empty affiliate summary baseline', () => {
    expect(createEmptyAffiliateSummary()).toMatchObject({
      referralCode: null,
      conversionRate: 0,
      payoutStatus: 'No payouts yet',
      shareLinks: [],
      topProducts: [],
    })
  })
})
