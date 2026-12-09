import { Lock, Shirt, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { resolveProductCta, resolveProductLockLabel, resolveProductPriceLabel } from '../services/pricingService'
import type { CommerceProduct, ResellerProfile } from '../types'

type ProductCardProps = {
  product: CommerceProduct
  resellerProfile: ResellerProfile | null
  isTrending?: boolean
  onOpen: (product: CommerceProduct) => void
}

export default function ProductCard({ product, resellerProfile, isTrending = false, onOpen }: ProductCardProps) {
  const priceLabel = resolveProductPriceLabel(product, resellerProfile)
  const lockLabel = resolveProductLockLabel(product)
  const imageUrl = product.featuredImageUrl || product.images[0]?.url || ''
  const lowestAvailable = product.variants
    .map((variant) => variant.quantityAvailable)
    .filter((quantity): quantity is number => typeof quantity === 'number' && quantity > 0)
    .sort((left, right) => left - right)[0] ?? null
  const lowStockLabel = lowestAvailable !== null && lowestAvailable <= 10 ? `Only ${lowestAvailable} left` : null
  const socialProofLabel = isTrending
    ? 'Top drop this week'
    : product.featured || product.access.featured
      ? 'Popular among founders'
      : null

  return (
    <Card className="overflow-hidden rounded-[22px] border-[color:var(--border)] bg-[color:var(--surface)] shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-1">
      <div className="relative aspect-[4/3] overflow-hidden bg-[linear-gradient(160deg,rgba(155,48,255,0.16),rgba(248,249,250,0.96))]">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.featuredImageAlt || product.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[color:var(--text-muted)]">
            <Shirt className="h-10 w-10" />
          </div>
        )}

        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <Badge variant="secondary" className="border-0 bg-[color:var(--surface)] text-[color:var(--text-dark)]">
            {product.category}
          </Badge>
          {product.access.claimEligible ? (
            <Badge className="border-0 bg-[color:var(--purple)] text-white">
              Claimable
            </Badge>
          ) : null}
          {product.featured || product.access.featured ? (
            <Badge className="border-0 bg-black text-white">
              <Sparkles className="mr-1 h-3 w-3" />
              Featured Drop
            </Badge>
          ) : null}
          {lowStockLabel ? (
            <Badge className="border-0 bg-[color:var(--surface)] text-[color:var(--red)]">
              {lowStockLabel}
            </Badge>
          ) : null}
        </div>
      </div>

      <CardContent className="space-y-4 p-5">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-[color:var(--text-dark)]">{product.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-[color:var(--text-mid)]">
                {product.description || 'Uniform for founders building in public.'}
              </p>
            </div>
            {lockLabel ? (
              <span className="rounded-full bg-[color:var(--red-bg)] p-2 text-[color:var(--red)]">
                <Lock className="h-4 w-4" />
              </span>
            ) : null}
          </div>

          <div className="text-xl font-semibold text-[color:var(--text-dark)]">{priceLabel}</div>
          {lockLabel ? (
            <p className="text-xs text-[color:var(--red)]">{lockLabel}</p>
          ) : (
            <p className="text-xs text-[color:var(--text-muted)]">
              Dynamic Shopify pricing. No static merch data.
            </p>
          )}
          {socialProofLabel ? (
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[color:var(--purple)]">
              {socialProofLabel}
            </p>
          ) : null}
        </div>

        <Button
          type="button"
          onClick={() => onOpen(product)}
          className={cn(
            'w-full rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]',
            !product.access.canCheckout && 'bg-black hover:bg-black',
          )}
        >
          {product.access.canCheckout ? resolveProductCta(product) : 'View Access'}
        </Button>
      </CardContent>
    </Card>
  )
}
