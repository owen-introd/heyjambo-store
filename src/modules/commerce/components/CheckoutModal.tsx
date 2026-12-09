import { AlertCircle, Minus, Plus, RefreshCcw, ShieldCheck, ShoppingBag, Ticket } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { formatCommerceCurrency } from '../services/pricingService'
import { selectCartCount, selectCartSubtotal, selectClaimEligibleCount, selectProjectedClaimUsage } from '../selectors'
import type { CommerceCartLine, CommerceClaimUsage } from '../types'

type CheckoutModalProps = {
  open: boolean
  cart: CommerceCartLine[]
  claimUsage: CommerceClaimUsage | null
  customerEmail: string
  busy: boolean
  recovering: boolean
  error: string | null
  useCredits: boolean
  canUseCredits: boolean
  claimLimitReached: boolean
  pendingCheckoutUrl: string | null
  onOpenChange: (open: boolean) => void
  onCustomerEmailChange: (value: string) => void
  onUseCreditsChange: (value: boolean) => void
  onSetQuantity: (variantId: string, quantity: number) => void
  onRemoveLine: (variantId: string) => void
  onCheckout: () => void
  onResumeCheckout: () => void
}

export default function CheckoutModal({
  open,
  cart,
  claimUsage,
  customerEmail,
  busy,
  recovering,
  error,
  useCredits,
  canUseCredits,
  claimLimitReached,
  pendingCheckoutUrl,
  onOpenChange,
  onCustomerEmailChange,
  onUseCreditsChange,
  onSetQuantity,
  onRemoveLine,
  onCheckout,
  onResumeCheckout,
}: CheckoutModalProps) {
  const subtotalCents = selectCartSubtotal(cart)
  const totalCount = selectCartCount(cart)
  const creditEligibleCount = selectClaimEligibleCount(cart)
  const projectedUsage = selectProjectedClaimUsage(cart, claimUsage)
  const currency = cart[0]?.currency || 'USD'
  const creditsRemaining =
    claimUsage?.remaining ?? (claimUsage && claimUsage.limit !== null ? Math.max(0, claimUsage.limit - claimUsage.used) : null)
  const claimStatusMessage = !creditEligibleCount
    ? null
    : claimLimitReached
      ? 'Monthly claim credits are exhausted. Continue with payment or upgrade for more claim capacity.'
      : useCredits
        ? `Applying credits to ${creditEligibleCount} eligible item${creditEligibleCount === 1 ? '' : 's'} in this cart.`
        : 'Credits are available, but this checkout will continue as a paid order.'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="max-w-[780px] rounded-[28px] border-[color:var(--border)] bg-[color:var(--surface)] p-0">
        <div className="grid min-h-[560px] grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="border-b border-[color:var(--border)] lg:border-b-0 lg:border-r">
            <div className="border-b border-[color:var(--border)] px-6 py-5">
              <DialogTitle className="text-2xl font-semibold text-[color:var(--text-dark)]">
                Checkout
              </DialogTitle>
              <DialogDescription className="mt-2 text-sm text-[color:var(--text-mid)]">
                Shopify takes over only for the payment step. Everything else stays inside FoundersNest.
              </DialogDescription>
            </div>

            <ScrollArea className="h-[420px]">
              <div className="space-y-4 p-6">
                {cart.length === 0 ? (
                  <div className="rounded-[22px] border border-dashed border-[color:var(--border)] bg-[color:var(--surface2)] px-5 py-10 text-center">
                    <ShoppingBag className="mx-auto h-8 w-8 text-[color:var(--text-muted)]" />
                    <p className="mt-3 text-sm text-[color:var(--text-mid)]">
                      Your cart is empty.
                    </p>
                  </div>
                ) : (
                  cart.map((line) => (
                    <div key={line.variantId} className="rounded-[22px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-4">
                      <div className="flex gap-4">
                        {line.imageUrl ? (
                          <img src={line.imageUrl} alt={line.title} className="h-20 w-20 rounded-[18px] object-cover" />
                        ) : (
                          <div className="flex h-20 w-20 items-center justify-center rounded-[18px] bg-white text-[color:var(--text-muted)]">
                            <ShoppingBag className="h-5 w-5" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="truncate font-medium text-[color:var(--text-dark)]">{line.title}</div>
                              <div className="mt-1 text-sm text-[color:var(--text-mid)]">{line.variantTitle}</div>
                              {line.claimEligible ? (
                                <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-[color:var(--teal-light)] px-3 py-1 text-xs text-[color:var(--purple)]">
                                  <Ticket className="h-3.5 w-3.5" />
                                  Credit-eligible
                                </div>
                              ) : null}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveLine(line.variantId)}
                              className="text-sm text-[color:var(--text-muted)] hover:text-[color:var(--red)]"
                            >
                              Remove
                            </button>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-3">
                            <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-white px-2 py-1">
                              <button
                                type="button"
                                onClick={() => onSetQuantity(line.variantId, Math.max(1, line.quantity - 1))}
                                className="rounded-full p-1 text-[color:var(--text-dark)] hover:bg-[color:var(--surface2)]"
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <span className="min-w-8 text-center text-sm font-medium text-[color:var(--text-dark)]">
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSetQuantity(line.variantId, line.quantity + 1)}
                                className="rounded-full p-1 text-[color:var(--text-dark)] hover:bg-[color:var(--surface2)]"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="text-sm font-semibold text-[color:var(--text-dark)]">
                              {formatCommerceCurrency(line.amountCents * line.quantity, line.currency)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="space-y-5 p-6">
            <div className="rounded-[24px] bg-[linear-gradient(135deg,rgba(155,48,255,0.95),rgba(123,0,212,0.92))] p-5 text-white shadow-[var(--shadow-md)]">
              <div className="text-sm uppercase tracking-[0.16em] text-white/70">Founder Gear</div>
              <div className="mt-3 text-3xl font-semibold">{formatCommerceCurrency(subtotalCents, currency)}</div>
              <p className="mt-2 text-sm text-white/80">
                {totalCount} item{totalCount === 1 ? '' : 's'} ready for secure checkout.
              </p>
              {pendingCheckoutUrl ? (
                <p className="mt-3 text-xs uppercase tracking-[0.16em] text-white/70">
                  Resume-safe checkout is active for this cart.
                </p>
              ) : null}
            </div>

            <div className="space-y-3 rounded-[22px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-5">
              <label className="text-sm font-medium text-[color:var(--text-dark)]" htmlFor="commerce-checkout-email">
                Order email
              </label>
              <Input
                id="commerce-checkout-email"
                type="email"
                value={customerEmail}
                onChange={(event) => onCustomerEmailChange(event.target.value)}
                placeholder="founder@company.com"
                className="rounded-full border-[color:var(--border)] bg-white"
              />
              <p className="text-xs text-[color:var(--text-muted)]">
                Used for Shopify checkout and Vault order attribution.
              </p>
            </div>

            {creditEligibleCount > 0 ? (
              <div className="space-y-3 rounded-[22px] border border-[color:var(--border)] bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-[color:var(--text-dark)]">
                      <Ticket className="h-4 w-4 text-[color:var(--purple)]" />
                      Use monthly claim credits
                    </div>
                    <p className="text-sm text-[color:var(--text-mid)]">
                      {claimStatusMessage}
                    </p>
                    {typeof creditsRemaining === 'number' ? (
                      <p className="text-xs text-[color:var(--text-muted)]">
                        {creditsRemaining} credit{creditsRemaining === 1 ? '' : 's'} remaining this month.
                      </p>
                    ) : (
                      <p className="text-xs text-[color:var(--text-muted)]">
                        Unlimited claim credits on this plan.
                      </p>
                    )}
                  </div>
                  <Switch
                    checked={useCredits}
                    onCheckedChange={onUseCreditsChange}
                    disabled={!canUseCredits || claimLimitReached}
                    aria-label="Use monthly claim credits"
                  />
                </div>
              </div>
            ) : null}

            {projectedUsage ? (
              <div className="space-y-2 rounded-[22px] border border-[color:var(--border)] bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-medium text-[color:var(--text-dark)]">
                  <ShieldCheck className="h-4 w-4 text-[color:var(--purple)]" />
                  Monthly claim credits
                </div>
                <p className="text-sm text-[color:var(--text-mid)]">
                  Used {projectedUsage.used}
                  {typeof projectedUsage.projectedUsed === 'number' ? `, projected ${projectedUsage.projectedUsed}` : ''}
                  {projectedUsage.limit === null ? ' with unlimited credits on this plan.' : ` of ${projectedUsage.limit} this month.`}
                </p>
                {typeof projectedUsage.projectedRemaining === 'number' ? (
                  <p className="text-xs text-[color:var(--text-muted)]">
                    Remaining after this checkout: {projectedUsage.projectedRemaining}
                  </p>
                ) : null}
              </div>
            ) : null}

            {pendingCheckoutUrl ? (
              <div className="space-y-3 rounded-[22px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-5">
                <div className="flex items-start gap-3">
                  <RefreshCcw className="mt-0.5 h-4 w-4 text-[color:var(--purple)]" />
                  <div>
                    <div className="text-sm font-medium text-[color:var(--text-dark)]">Resume interrupted payment</div>
                    <p className="mt-1 text-sm text-[color:var(--text-mid)]">
                      FoundersNest kept your checkout session. If payment was interrupted, resume the existing Shopify payment step instead of starting over.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onResumeCheckout}
                  disabled={recovering}
                  className="w-full rounded-full border-[color:var(--border)] bg-white text-[color:var(--text-dark)]"
                >
                  {recovering ? 'Recovering checkout...' : 'Resume payment'}
                </Button>
              </div>
            ) : null}

            {error ? (
              <div className="space-y-3 rounded-[20px] bg-[color:var(--red-bg)] px-4 py-3 text-sm text-[color:var(--red)]">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4" />
                  <span>{error}</span>
                </div>
                {cart.length > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onCheckout}
                    disabled={busy}
                    className="rounded-full border-[color:var(--red)]/20 bg-white text-[color:var(--text-dark)]"
                  >
                    Retry checkout
                  </Button>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-3">
              <Button
                type="button"
                onClick={onCheckout}
                disabled={busy || recovering || cart.length === 0}
                className="w-full rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
              >
                {busy ? 'Opening Shopify checkout...' : useCredits && creditEligibleCount > 0 ? 'Claim / continue to payment' : 'Continue to payment'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="w-full rounded-full border-[color:var(--border)] bg-white text-[color:var(--text-dark)]"
              >
                Back to store
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
