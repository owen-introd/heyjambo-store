import { useCallback, useEffect, useState } from 'react'
import { createCheckout } from '../services/shopifyService'
import { getCheckoutRecovery } from '../services/lifecycleService'
import { clearPendingCheckout, createClientCheckoutId, readPendingCheckout, writePendingCheckout, type StoredPendingCheckout } from '../storage'
import type { CommerceCartLine, CommerceCheckoutRecovery, CommerceClaimUsage } from '../types'

type CheckoutPayload = {
  lines: CommerceCartLine[]
  referralCode?: string | null
  customerEmail?: string | null
  returnPath?: string
  useCredits?: boolean
}

type CheckoutResult = {
  checkoutUrl: string
  checkoutSessionId: string
  clientCheckoutId: string
  order: { id: string; status: string; amountCents: number; currency: string; vaultDocumentId: string | null }
  claimUsage: CommerceClaimUsage | null
  usedCredits: boolean
}

type UseCheckoutResult = {
  busy: boolean
  recovering: boolean
  error: string | null
  recovery: CommerceCheckoutRecovery | null
  pendingCheckout: StoredPendingCheckout | null
  beginCheckout: (payload: CheckoutPayload) => Promise<CheckoutResult>
  recoverPending: () => Promise<CommerceCheckoutRecovery | null>
  clearPending: () => void
}

export function useCheckout(workspaceId: string | null | undefined): UseCheckoutResult {
  const [busy, setBusy] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recovery, setRecovery] = useState<CommerceCheckoutRecovery | null>(null)
  const [pendingCheckout, setPendingCheckout] = useState<StoredPendingCheckout | null>(null)

  useEffect(() => {
    if (!workspaceId) {
      setPendingCheckout(null)
      setRecovery(null)
      return
    }
    setPendingCheckout(readPendingCheckout(workspaceId))
  }, [workspaceId])

  const beginCheckout = useCallback(async (payload: CheckoutPayload) => {
    if (!workspaceId) {
      throw new Error('Workspace context is missing.')
    }

    setBusy(true)
    setError(null)

    try {
      const clientCheckoutId = pendingCheckout?.clientCheckoutId || createClientCheckoutId()
      const result = await createCheckout({
        workspaceId,
        lines: payload.lines,
        referralCode: payload.referralCode,
        customerEmail: payload.customerEmail,
        returnPath: payload.returnPath ?? '/store',
        clientCheckoutId,
        useCredits: payload.useCredits ?? true,
      })
      const nextPending: StoredPendingCheckout = {
        clientCheckoutId: result.clientCheckoutId,
        checkoutSessionId: result.checkoutSessionId,
        checkoutUrl: result.checkoutUrl,
        orderId: result.order.id,
        createdAt: new Date().toISOString(),
        customerEmail: payload.customerEmail || '',
        referralCode: payload.referralCode ?? null,
        cart: payload.lines,
        usedCredits: result.usedCredits,
        abandonedTrackedAt: null,
      }
      writePendingCheckout(workspaceId, nextPending)
      setPendingCheckout(nextPending)
      return result
    } catch (checkoutError) {
      const message = checkoutError instanceof Error ? checkoutError.message : 'Unable to start checkout.'
      setError(message)
      throw checkoutError
    } finally {
      setBusy(false)
    }
  }, [pendingCheckout?.clientCheckoutId, workspaceId])

  const recoverPending = useCallback(async () => {
    if (!workspaceId) {
      setPendingCheckout(null)
      setRecovery(null)
      return null
    }

    const pending = readPendingCheckout(workspaceId)
    setPendingCheckout(pending)
    if (!pending) {
      setRecovery(null)
      return null
    }

    setRecovering(true)
    setError(null)

    try {
      const nextRecovery = await getCheckoutRecovery({
        workspaceId,
        checkoutSessionId: pending.checkoutSessionId,
        clientCheckoutId: pending.clientCheckoutId,
      })
      setRecovery(nextRecovery)
      if (nextRecovery.isTerminal) {
        clearPendingCheckout(workspaceId)
        setPendingCheckout(null)
      }
      return nextRecovery
    } catch (recoveryError) {
      const message = recoveryError instanceof Error ? recoveryError.message : 'Unable to recover checkout state.'
      setError(message)
      throw recoveryError
    } finally {
      setRecovering(false)
    }
  }, [workspaceId])

  const clearPending = useCallback(() => {
    if (!workspaceId) return
    clearPendingCheckout(workspaceId)
    setPendingCheckout(null)
    setRecovery(null)
  }, [workspaceId])

  return {
    busy,
    recovering,
    error,
    recovery,
    pendingCheckout,
    beginCheckout,
    recoverPending,
    clearPending,
  }
}
