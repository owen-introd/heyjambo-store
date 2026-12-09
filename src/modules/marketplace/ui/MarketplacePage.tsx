import { listMarketplaceProducts } from '../catalog'
import BundleCard from './BundleCard'
import ProductCard from './ProductCard'

export default function MarketplacePage() {
  const products = listMarketplaceProducts()

  return (
    <section className="grid gap-4">
      {products.map((product) =>
        product.productType === 'bundle' ? (
          <BundleCard key={product.slug} product={product} itemCount={product.bundleItems?.length ?? 0} />
        ) : (
          <ProductCard key={product.slug} product={product} />
        ),
      )}
    </section>
  )
}
