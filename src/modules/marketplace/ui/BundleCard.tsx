import ProductCard from './ProductCard'
import type { MarketplaceProduct } from '../types'

type BundleCardProps = {
  product: MarketplaceProduct
  itemCount: number
}

export default function BundleCard({ product, itemCount }: BundleCardProps) {
  return (
    <ProductCard
      product={product}
      actions={
        <div className="rounded-[18px] bg-[#faf8ff] px-4 py-3 text-sm text-[#4f4564]">
          Includes {itemCount} entitlement-backed items.
        </div>
      }
    />
  )
}
