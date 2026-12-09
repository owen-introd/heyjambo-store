import type { CommerceCartLine, CommerceClaimUsage, CommerceProduct, CommerceState } from './types'

function normalizeSearch(input: string): string {
  return input.trim().toLowerCase()
}

export function selectFeaturedProducts(products: CommerceProduct[]): CommerceProduct[] {
  return products.filter((product) => product.featured || product.access.featured)
}

export function selectCategories(products: CommerceProduct[]): string[] {
  const categories = Array.from(new Set(products.map((product) => product.category).filter(Boolean)))
  return ['All', ...categories]
}

export function selectVisibleProducts(
  products: CommerceProduct[],
  state: Pick<CommerceState, 'selectedCategory' | 'searchQuery'>,
): CommerceProduct[] {
  const search = normalizeSearch(state.searchQuery)
  return products.filter((product) => {
    if (state.selectedCategory !== 'All' && product.category !== state.selectedCategory) return false
    if (!search) return true
    return [
      product.title,
      product.description,
      product.category,
      product.tags.join(' '),
      product.collections.map((collection) => collection.title).join(' '),
    ]
      .join(' ')
      .toLowerCase()
      .includes(search)
  })
}

export function selectCartSubtotal(cart: CommerceCartLine[]): number {
  return cart.reduce((total, line) => total + line.amountCents * line.quantity, 0)
}

export function selectCartCount(cart: CommerceCartLine[]): number {
  return cart.reduce((total, line) => total + line.quantity, 0)
}

export function selectClaimEligibleCount(cart: CommerceCartLine[]): number {
  return cart.reduce((total, line) => total + (line.claimEligible ? line.quantity : 0), 0)
}

export function selectProjectedClaimUsage(
  cart: CommerceCartLine[],
  usage: CommerceClaimUsage | null,
): CommerceClaimUsage | null {
  if (!usage) return null
  const claimedUnits = selectClaimEligibleCount(cart)
  if (claimedUnits === 0) return usage

  return {
    ...usage,
    projectedUsed: usage.used + claimedUnits,
    projectedRemaining: usage.limit === null ? null : Math.max(0, usage.limit - usage.used - claimedUnits),
  }
}
