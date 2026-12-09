import { describe, expect, it } from 'vitest'
import {
  selectCartSubtotal,
  selectCategories,
  selectClaimEligibleCount,
  selectFeaturedProducts,
  selectProjectedClaimUsage,
  selectVisibleProducts,
} from './selectors'
import type { CommerceCartLine, CommerceProduct } from './types'

function makeProduct(overrides: Partial<CommerceProduct>): CommerceProduct {
  return {
    id: 'gid://shopify/Product/1',
    handle: 'uniform-tee',
    title: 'Uniform Tee',
    description: 'Signature founder tee',
    category: 'T-shirt',
    featured: false,
    tags: [],
    onlineStoreUrl: null,
    featuredImageUrl: null,
    featuredImageAlt: null,
    images: [],
    collections: [],
    variants: [],
    priceRange: { minAmount: '28.00', maxAmount: '28.00', currency: 'USD' },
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
    ...overrides,
  }
}

describe('commerce selectors', () => {
  it('derives categories and featured products', () => {
    const products = [
      makeProduct({ id: '1', category: 'T-shirt', featured: true }),
      makeProduct({ id: '2', title: 'Founder Hoodie', category: 'Hoodie' }),
    ]

    expect(selectCategories(products)).toEqual(['All', 'T-shirt', 'Hoodie'])
    expect(selectFeaturedProducts(products)).toHaveLength(1)
  })

  it('filters visible products by category and search', () => {
    const products = [
      makeProduct({ id: '1', title: 'Founder Tee', category: 'T-shirt', description: 'Signature founder tee' }),
      makeProduct({ id: '2', title: 'Signal Hoodie', category: 'Hoodie', description: 'Warm layer for launch week' }),
    ]

    expect(
      selectVisibleProducts(products, {
        selectedCategory: 'Hoodie',
        searchQuery: '',
      }),
    ).toHaveLength(1)

    expect(
      selectVisibleProducts(products, {
        selectedCategory: 'All',
        searchQuery: 'tee',
      }),
    ).toHaveLength(1)
  })

  it('computes cart totals and projected claim usage', () => {
    const cart: CommerceCartLine[] = [
      {
        productId: '1',
        variantId: 'v1',
        quantity: 2,
        title: 'Founder Tee',
        variantTitle: 'Large',
        amountCents: 2800,
        currency: 'USD',
        imageUrl: null,
        claimEligible: true,
      },
      {
        productId: '2',
        variantId: 'v2',
        quantity: 1,
        title: 'Signal Hoodie',
        variantTitle: 'XL',
        amountCents: 6200,
        currency: 'USD',
        imageUrl: null,
        claimEligible: false,
      },
    ]

    expect(selectCartSubtotal(cart)).toBe(11800)
    expect(selectClaimEligibleCount(cart)).toBe(2)
    expect(
      selectProjectedClaimUsage(cart, {
        month: '2026-03-01',
        used: 1,
        limit: 5,
        remaining: 4,
        unlimited: false,
      }),
    ).toMatchObject({
      projectedUsed: 3,
      projectedRemaining: 2,
    })
  })
})
