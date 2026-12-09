import type { ReactNode } from 'react'
import type { MarketplaceProduct } from '../types'

type ProductCardProps = {
  product: MarketplaceProduct
  actions?: ReactNode
}

export default function ProductCard({ product, actions }: ProductCardProps) {
  return (
    <article className="rounded-[24px] border border-[#ddd1fb] bg-white p-5 shadow-[0_18px_40px_rgba(109,40,217,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <div className="font-['IBM_Plex_Mono',monospace] text-[11px] uppercase tracking-[0.16em] text-[#6d28d9]">
          {product.productType}
        </div>
        {product.marketingBadge ? (
          <div className="rounded-full bg-[#fff8ec] px-3 py-1 text-[11px] font-semibold text-[#9a7120]">
            {product.marketingBadge}
          </div>
        ) : null}
      </div>
      <div className="mt-3 font-['Playfair_Display',serif] text-[28px] leading-[1.08] text-[#24123f]">
        {product.title}
      </div>
      <p className="mt-3 text-sm leading-7 text-[#625874]">{product.description}</p>
      <div className="mt-4 text-[22px] font-semibold text-[#b8944a]">{product.priceLabel}</div>
      {actions ? <div className="mt-5">{actions}</div> : null}
    </article>
  )
}
