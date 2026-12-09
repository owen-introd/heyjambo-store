import { useEffect, useMemo, useState } from 'react'
import { Lock, Package2, Shirt } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import {
  formatCommerceCurrency,
  resolveProductLockLabel,
  resolveVariantPrice,
} from '../services/pricingService'
import type { CommerceCartLine, CommerceProduct, CommerceVariant, ResellerProfile } from '../types'

type ProductDetailModalProps = {
  product: CommerceProduct | null
  open: boolean
  resellerProfile: ResellerProfile | null
  isTrending?: boolean
  onOpenChange: (open: boolean) => void
  onAddToCart: (line: CommerceCartLine) => void
}

function fallbackVariant(product: CommerceProduct | null): CommerceVariant | null {
  if (!product) return null
  return product.variants.find((variant) => variant.availableForSale) ?? product.variants[0] ?? null
}

export default function ProductDetailModal({
  product,
  open,
  resellerProfile,
  isTrending = false,
  onOpenChange,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('')

  useEffect(() => {
    setSelectedVariantId(fallbackVariant(product)?.id ?? '')
  }, [product])

  const selectedVariant = useMemo(() => {
    if (!product) return null
    return product.variants.find((variant) => variant.id === selectedVariantId) ?? fallbackVariant(product)
  }, [product, selectedVariantId])

  const priceLabel = product && selectedVariant
    ? formatCommerceCurrency(resolveVariantPrice(product, selectedVariant, resellerProfile), selectedVariant.priceCurrency)
    : ''
  const imageUrl = selectedVariant?.imageUrl || product?.featuredImageUrl || product?.images[0]?.url || ''
  const lockLabel = product ? resolveProductLockLabel(product) : null
  const selectedQuantityAvailable =
    typeof selectedVariant?.quantityAvailable === 'number' && selectedVariant.quantityAvailable > 0
      ? selectedVariant.quantityAvailable
      : null
  const urgencyLabel =
    selectedQuantityAvailable !== null && selectedQuantityAvailable <= 10
      ? `Only ${selectedQuantityAvailable} left in this run`
      : null
  const socialProofLabel = isTrending
    ? 'Top drop this week'
    : product?.featured || product?.access.featured
      ? 'Popular among founders'
      : null

  const addCurrentVariant = () => {
    if (!product || !selectedVariant) return
    onAddToCart({
      productId: product.id,
      variantId: selectedVariant.id,
      quantity: 1,
      title: product.title,
      variantTitle: selectedVariant.title,
      amountCents: resolveVariantPrice(product, selectedVariant, resellerProfile),
      currency: selectedVariant.priceCurrency,
      imageUrl: selectedVariant.imageUrl || product.featuredImageUrl,
      claimEligible: product.access.claimEligible,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="max-w-[980px] overflow-hidden rounded-[28px] border-[color:var(--border)] bg-[color:var(--surface)] p-0">
        <div className="grid max-h-[82vh] min-h-[540px] grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative overflow-hidden bg-[linear-gradient(160deg,rgba(155,48,255,0.18),rgba(248,249,250,0.92))]">
            {imageUrl ? (
              <img src={imageUrl} alt={product?.title || 'Founder Gear'} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full min-h-[320px] items-center justify-center text-[color:var(--text-muted)]">
                <Shirt className="h-12 w-12" />
              </div>
            )}
            <div className="absolute left-6 top-6 flex flex-wrap gap-2">
              {product?.access.claimEligible ? (
                <Badge className="border-0 bg-[color:var(--purple)] text-white">Claimable</Badge>
              ) : null}
              {urgencyLabel ? (
                <Badge className="border-0 bg-[color:var(--surface)] text-[color:var(--red)]">{urgencyLabel}</Badge>
              ) : null}
              {product?.category ? (
                <Badge variant="secondary" className="border-0 bg-white text-[color:var(--text-dark)]">
                  {product.category}
                </Badge>
              ) : null}
            </div>
          </div>

          <ScrollArea className="h-full">
            <div className="space-y-6 p-7">
              <div className="space-y-3">
                <DialogTitle className="text-3xl font-semibold leading-tight text-[color:var(--text-dark)]">
                  {product?.title || 'Founder Gear'}
                </DialogTitle>
                <DialogDescription className="text-sm leading-7 text-[color:var(--text-mid)]">
                  {product?.description || 'Print-on-demand founder merch, synced live from Shopify and fulfilled through Printful.'}
                </DialogDescription>
                {priceLabel ? (
                  <div className="text-2xl font-semibold text-[color:var(--text-dark)]">{priceLabel}</div>
                ) : null}
                {lockLabel ? (
                  <div className="flex items-center gap-2 rounded-2xl bg-[color:var(--red-bg)] px-4 py-3 text-sm text-[color:var(--red)]">
                    <Lock className="h-4 w-4" />
                    <span>{lockLabel}</span>
                  </div>
                ) : null}
                {socialProofLabel ? (
                  <div className="inline-flex items-center rounded-full bg-[color:var(--teal-light)] px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[color:var(--purple)]">
                    {socialProofLabel}
                  </div>
                ) : null}
              </div>

              <div className="space-y-3">
                <div className="text-sm font-medium uppercase tracking-[0.16em] text-[color:var(--text-muted)]">
                  Variants
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {product?.variants.map((variant) => {
                    const active = selectedVariant?.id === variant.id
                    const variantPrice = formatCommerceCurrency(resolveVariantPrice(product, variant, resellerProfile), variant.priceCurrency)
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={cn(
                          'rounded-[18px] border px-4 py-4 text-left transition-colors',
                          active
                            ? 'border-[color:var(--purple)] bg-[color:var(--teal-light)]'
                            : 'border-[color:var(--border)] bg-[color:var(--surface2)] hover:border-[color:var(--purple)]/40',
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="font-medium text-[color:var(--text-dark)]">{variant.title}</div>
                            <div className="mt-1 text-sm text-[color:var(--text-mid)]">
                              {variant.options.map((option) => `${option.name}: ${option.value}`).join(' · ') || 'Default fit'}
                            </div>
                          </div>
                          <div className="text-sm font-semibold text-[color:var(--text-dark)]">{variantPrice}</div>
                        </div>
                        {!variant.availableForSale ? (
                          <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-black px-3 py-1 text-xs text-white">
                            <Package2 className="h-3.5 w-3.5" />
                            Sold out
                          </div>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-3 rounded-[20px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-5">
                <div className="text-sm font-medium uppercase tracking-[0.16em] text-[color:var(--text-muted)]">
                  Sizes & details
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedVariant?.options.length ? (
                    selectedVariant.options.map((option) => (
                      <Badge key={`${option.name}-${option.value}`} variant="secondary" className="border-0 bg-white text-[color:var(--text-dark)]">
                        {option.name}: {option.value}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="secondary" className="border-0 bg-white text-[color:var(--text-dark)]">
                      One-size founder standard
                    </Badge>
                  )}
                </div>
                <p className="text-sm leading-7 text-[color:var(--text-mid)]">
                  Checkout stays inside the dashboard until payment. After that, Shopify handles the transaction and Printful handles fulfillment.
                </p>
                {product?.access.claimLockedReason ? (
                  <p className="text-sm text-[color:var(--text-mid)]">
                    {product.access.claimLockedReason}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  onClick={addCurrentVariant}
                  disabled={!product?.access.canCheckout || !selectedVariant?.availableForSale}
                  className="rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
                >
                  {product?.access.canCheckout ? 'Add to cart' : 'Plan locked'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="rounded-full border-[color:var(--border)] bg-white text-[color:var(--text-dark)]"
                >
                  Keep browsing
                </Button>
              </div>
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  )
}
