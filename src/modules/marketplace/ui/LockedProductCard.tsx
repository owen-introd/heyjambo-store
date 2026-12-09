import type { MarketplaceProduct } from '../types'

type LockedProductCardProps = {
  product: MarketplaceProduct
  label: string
}

export default function LockedProductCard({ product, label }: LockedProductCardProps) {
  return (
    <div className="rounded-[24px] border border-[#ede4ff] bg-[#faf8ff] p-5">
      <div className="font-['IBM_Plex_Mono',monospace] text-[11px] uppercase tracking-[0.16em] text-[#6d28d9]">
        {product.productType}
      </div>
      <div className="mt-2 font-['Playfair_Display',serif] text-[24px] text-[#24123f]">{product.title}</div>
      <p className="mt-2 text-sm leading-7 text-[#625874]">{product.description}</p>
      <div className="mt-4 inline-flex rounded-full bg-[#ede4ff] px-3 py-1 text-xs font-semibold text-[#6d28d9]">
        {label}
      </div>
    </div>
  )
}
