import { RotateCcw, ShoppingBag, Ticket } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatCommerceCurrency } from '../services/pricingService'

type StickyCheckoutBarProps = {
  cartCount: number
  subtotalCents: number
  currency: string
  claimEligibleCount: number
  busy: boolean
  canResume: boolean
  onOpenCheckout: () => void
  onResumeCheckout: () => void
}

export default function StickyCheckoutBar({
  cartCount,
  subtotalCents,
  currency,
  claimEligibleCount,
  busy,
  canResume,
  onOpenCheckout,
  onResumeCheckout,
}: StickyCheckoutBarProps) {
  if (cartCount === 0 && !canResume) return null

  return (
    <div className="sticky bottom-4 z-20 pt-2">
      <div className="flex flex-col gap-4 rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)]/95 px-5 py-4 shadow-[var(--shadow-lg)] backdrop-blur lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--teal-light)] text-[color:var(--purple)]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[color:var(--text-dark)]">
              {cartCount > 0 ? `${cartCount} item${cartCount === 1 ? '' : 's'} ready to buy` : 'Payment is ready to resume'}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[color:var(--text-mid)]">
              {cartCount > 0 ? <span>{formatCommerceCurrency(subtotalCents, currency)}</span> : null}
              {claimEligibleCount > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--teal-light)] px-3 py-1 text-xs font-medium text-[color:var(--purple)]">
                  <Ticket className="h-3.5 w-3.5" />
                  {claimEligibleCount} credit-eligible
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          {canResume ? (
            <Button
              type="button"
              variant="outline"
              onClick={onResumeCheckout}
              className="rounded-full border-[color:var(--border)] bg-white text-[color:var(--text-dark)]"
            >
              <RotateCcw className="h-4 w-4" />
              Resume payment
            </Button>
          ) : null}
          <Button
            type="button"
            onClick={onOpenCheckout}
            disabled={busy || cartCount === 0}
            className="rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
          >
            {busy ? 'Preparing checkout...' : claimEligibleCount > 0 ? 'Claim / Buy now' : 'Buy now'}
          </Button>
        </div>
      </div>
    </div>
  )
}
