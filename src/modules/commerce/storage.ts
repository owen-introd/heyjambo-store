import type { CommerceCartLine } from './types'

export type StoredPendingCheckout = {
  clientCheckoutId: string
  checkoutSessionId: string
  checkoutUrl: string
  orderId: string
  createdAt: string
  customerEmail: string
  referralCode: string | null
  cart: CommerceCartLine[]
  usedCredits: boolean
  abandonedTrackedAt?: string | null
}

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
    // Ignore storage failures.
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Ignore storage failures.
  }
}

function cartKey(workspaceId: string): string {
  return `fn_commerce_cart:${workspaceId}`
}

function pendingKey(workspaceId: string): string {
  return `fn_commerce_pending:${workspaceId}`
}

export function createClientCheckoutId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `commerce-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function readStoredCart(workspaceId: string): CommerceCartLine[] {
  const raw = safeRead(cartKey(workspaceId)).trim()
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((entry) => (entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : null))
      .filter((entry): entry is Record<string, unknown> => Boolean(entry))
      .map((entry) => ({
        productId: String(entry.productId || '').trim(),
        variantId: String(entry.variantId || '').trim(),
        quantity: Math.max(1, Number(entry.quantity || 1)),
        title: String(entry.title || 'Founder Gear').trim() || 'Founder Gear',
        variantTitle: String(entry.variantTitle || 'Default title').trim() || 'Default title',
        amountCents: Math.max(0, Number(entry.amountCents || 0)),
        currency: String(entry.currency || 'USD').trim() || 'USD',
        imageUrl: typeof entry.imageUrl === 'string' ? entry.imageUrl : null,
        claimEligible: Boolean(entry.claimEligible),
      }))
      .filter((entry) => entry.productId && entry.variantId)
  } catch {
    return []
  }
}

export function writeStoredCart(workspaceId: string, cart: CommerceCartLine[]): void {
  if (!workspaceId) return
  if (cart.length === 0) {
    safeRemove(cartKey(workspaceId))
    return
  }
  safeWrite(cartKey(workspaceId), JSON.stringify(cart))
}

export function clearStoredCart(workspaceId: string): void {
  if (!workspaceId) return
  safeRemove(cartKey(workspaceId))
}

export function readPendingCheckout(workspaceId: string): StoredPendingCheckout | null {
  const raw = safeRead(pendingKey(workspaceId)).trim()
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as Partial<StoredPendingCheckout>
    if (!parsed.clientCheckoutId || !parsed.checkoutSessionId || !parsed.checkoutUrl || !parsed.orderId) {
      return null
    }
    const cart = Array.isArray(parsed.cart)
      ? parsed.cart
          .map((entry) => (entry && typeof entry === 'object' ? (entry as CommerceCartLine) : null))
          .filter((entry): entry is CommerceCartLine => Boolean(entry))
      : []
    return {
      clientCheckoutId: String(parsed.clientCheckoutId),
      checkoutSessionId: String(parsed.checkoutSessionId),
      checkoutUrl: String(parsed.checkoutUrl),
      orderId: String(parsed.orderId),
      createdAt: String(parsed.createdAt || new Date().toISOString()),
      customerEmail: String(parsed.customerEmail || ''),
      referralCode: parsed.referralCode ? String(parsed.referralCode) : null,
      cart,
      usedCredits: Boolean(parsed.usedCredits),
      abandonedTrackedAt: parsed.abandonedTrackedAt ? String(parsed.abandonedTrackedAt) : null,
    }
  } catch {
    return null
  }
}

export function writePendingCheckout(workspaceId: string, pending: StoredPendingCheckout): void {
  if (!workspaceId) return
  safeWrite(pendingKey(workspaceId), JSON.stringify(pending))
}

export function clearPendingCheckout(workspaceId: string): void {
  if (!workspaceId) return
  safeRemove(pendingKey(workspaceId))
}

export function markPendingCheckoutAbandonedTracked(workspaceId: string): void {
  const current = readPendingCheckout(workspaceId)
  if (!current) return
  writePendingCheckout(workspaceId, {
    ...current,
    abandonedTrackedAt: new Date().toISOString(),
  })
}
