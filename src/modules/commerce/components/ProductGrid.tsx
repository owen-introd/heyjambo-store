import ProductCard from './ProductCard'
import type { CommerceProduct, ResellerProfile } from '../types'

type ProductGridProps = {
  products: CommerceProduct[]
  resellerProfile: ResellerProfile | null
  topProductNames?: string[]
  onOpenProduct: (product: CommerceProduct) => void
  emptyTitle?: string
  emptyDescription?: string
}

export default function ProductGrid({
  products,
  resellerProfile,
  topProductNames = [],
  onOpenProduct,
  emptyTitle = 'No products match this view.',
  emptyDescription = 'Try a different category or clear the current search.',
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-12 text-center">
        <h3 className="text-lg font-semibold text-[color:var(--text-dark)]">{emptyTitle}</h3>
        <p className="mt-2 text-sm text-[color:var(--text-mid)]">{emptyDescription}</p>
      </div>
    )
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          resellerProfile={resellerProfile}
          isTrending={topProductNames.includes(product.title)}
          onOpen={onOpenProduct}
        />
      ))}
    </div>
  )
}
