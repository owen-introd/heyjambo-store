import { getMarketplaceProductBySlug } from './catalog'
import type { MarketplaceProduct } from './types'

export function resolveBundleProducts(product: MarketplaceProduct): MarketplaceProduct[] {
  if (product.productType !== 'bundle' || !product.bundleItems?.length) return []
  return product.bundleItems
    .map((entitlementKey) => {
      const [, slug] = String(entitlementKey || '').split(':')
      return getMarketplaceProductBySlug(slug)
    })
    .filter(Boolean) as MarketplaceProduct[]
}
