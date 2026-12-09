import type { CommerceProduct, CommerceVariant, ResellerProfile } from '../types'

export function currencyAmountToCents(amount: string | number | null | undefined): number {
  const parsed = typeof amount === 'number' ? amount : Number(amount || 0)
  if (!Number.isFinite(parsed)) return 0
  return Math.max(0, Math.round(parsed * 100))
}

export function formatCommerceCurrency(cents: number, currency = 'USD'): string {
  const normalizedCurrency = String(currency || 'USD').trim().toUpperCase() || 'USD'
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: normalizedCurrency,
      maximumFractionDigits: 2,
    }).format(cents / 100)
  } catch {
    return `${normalizedCurrency} ${(cents / 100).toFixed(2)}`
  }
}

function applyMarkup(baseCents: number, markupPercentage: number): number {
  if (!markupPercentage) return baseCents
  return Math.round(baseCents * (1 + markupPercentage / 100))
}

function overrideForProduct(productId: string, resellerProfile: ResellerProfile | null): number | null {
  if (!resellerProfile) return null
  const value = resellerProfile.pricingOverrides?.[productId]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function resolveVariantBasePrice(variant: CommerceVariant): number {
  return currencyAmountToCents(variant.priceAmount)
}

export function resolveVariantPrice(
  product: CommerceProduct,
  variant: CommerceVariant,
  resellerProfile: ResellerProfile | null,
): number {
  const override = overrideForProduct(product.id, resellerProfile)
  if (override !== null) return override
  return applyMarkup(resolveVariantBasePrice(variant), resellerProfile?.markupPercentage ?? 0)
}

export function resolveProductFromPrice(product: CommerceProduct, resellerProfile: ResellerProfile | null): number {
  if (product.variants.length === 0) return 0
  return Math.min(...product.variants.map((variant) => resolveVariantPrice(product, variant, resellerProfile)))
}

export function resolveProductToPrice(product: CommerceProduct, resellerProfile: ResellerProfile | null): number {
  if (product.variants.length === 0) return 0
  return Math.max(...product.variants.map((variant) => resolveVariantPrice(product, variant, resellerProfile)))
}

export function resolveProductCurrency(product: CommerceProduct): string {
  return product.variants[0]?.priceCurrency || product.priceRange.currency || 'USD'
}

export function resolveProductPriceLabel(product: CommerceProduct, resellerProfile: ResellerProfile | null): string {
  const fromPrice = resolveProductFromPrice(product, resellerProfile)
  const toPrice = resolveProductToPrice(product, resellerProfile)
  const currency = resolveProductCurrency(product)

  if (fromPrice === toPrice) {
    return formatCommerceCurrency(fromPrice, currency)
  }

  return `${formatCommerceCurrency(fromPrice, currency)} - ${formatCommerceCurrency(toPrice, currency)}`
}

export function resolveProductCta(product: CommerceProduct): string {
  return product.access.claimEligible ? 'Claim / Buy' : 'Buy'
}

export function resolveProductLockLabel(product: CommerceProduct): string | null {
  return product.access.canCheckout ? null : product.access.lockedReason
}
