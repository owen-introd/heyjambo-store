import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearPendingCheckout,
  clearStoredCart,
  markPendingCheckoutAbandonedTracked,
  readPendingCheckout,
  readStoredCart,
  writePendingCheckout,
  writeStoredCart,
} from './storage'
import type { CommerceCartLine } from './types'

const WORKSPACE_ID = 'workspace-test'

const CART: CommerceCartLine[] = [
  {
    productId: 'prod_1',
    variantId: 'var_1',
    quantity: 2,
    title: 'Founder Tee',
    variantTitle: 'Large',
    amountCents: 2800,
    currency: 'USD',
    imageUrl: null,
    claimEligible: true,
  },
]

beforeEach(() => {
  window.localStorage.clear()
})

describe('commerce storage', () => {
  it('persists and restores cart lines', () => {
    writeStoredCart(WORKSPACE_ID, CART)

    expect(readStoredCart(WORKSPACE_ID)).toEqual(CART)

    clearStoredCart(WORKSPACE_ID)
    expect(readStoredCart(WORKSPACE_ID)).toEqual([])
  })

  it('persists pending checkout state and marks abandoned tracking', () => {
    writePendingCheckout(WORKSPACE_ID, {
      clientCheckoutId: 'client_1',
      checkoutSessionId: 'session_1',
      checkoutUrl: 'https://checkout.example.com',
      orderId: 'order_1',
      createdAt: '2026-03-25T12:00:00.000Z',
      customerEmail: 'founder@example.com',
      referralCode: 'partner-01',
      cart: CART,
      usedCredits: true,
      abandonedTrackedAt: null,
    })

    expect(readPendingCheckout(WORKSPACE_ID)).toMatchObject({
      clientCheckoutId: 'client_1',
      checkoutSessionId: 'session_1',
      usedCredits: true,
      abandonedTrackedAt: null,
    })

    markPendingCheckoutAbandonedTracked(WORKSPACE_ID)
    expect(readPendingCheckout(WORKSPACE_ID)?.abandonedTrackedAt).toBeTruthy()

    clearPendingCheckout(WORKSPACE_ID)
    expect(readPendingCheckout(WORKSPACE_ID)).toBeNull()
  })
})
