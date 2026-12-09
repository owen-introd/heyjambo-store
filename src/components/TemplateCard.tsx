import { Check, Eye, LockKeyhole, ShoppingCart } from 'lucide-react'
import TemplateThumbnail from '@/components/TemplateThumbnail'
import { cn } from '@/lib/utils'
import { formatTemplatePrice, type StoreTemplate } from '@/lib/templateStore'

type TemplateCardProps = {
  template: StoreTemplate
  inCart: boolean
  onPreview: (template: StoreTemplate) => void
  onToggleCart: (template: StoreTemplate) => void
  onOpenTemplate: (template: StoreTemplate) => void
}

export default function TemplateCard({
  template,
  inCart,
  onPreview,
  onToggleCart,
  onOpenTemplate,
}: TemplateCardProps) {
  const tierBadge =
    template.tier === 'free'
      ? {
          label: 'Included',
          icon: '✓',
          className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        }
      : {
          label: 'Funded',
          icon: '⭐',
          className: 'border-[#e7d3a3] bg-[#fff7e9] text-[#9a7120]',
        }

  return (
    <article
      className={cn(
        'group overflow-hidden rounded-[24px] border bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(52,16,95,0.12)]',
        inCart
          ? 'border-[#34105f] shadow-[0_0_0_3px_rgba(52,16,95,0.08),0_24px_48px_rgba(52,16,95,0.12)]'
          : 'border-[#ddd1fb] hover:border-[#34105f]',
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#ede4ff] bg-[#faf7ff] px-5 py-3">
        <span className="font-['IBM_Plex_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-[#34105f]">
          {`Template ${String(template.n).padStart(2, '0')} / 10`}
        </span>
        <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold', tierBadge.className)}>
          <span>{tierBadge.icon}</span>
          <span>{tierBadge.label}</span>
        </span>
      </div>

      <button
        type="button"
        onClick={() => onOpenTemplate(template)}
        className="relative block h-[168px] w-full bg-[#eee8ff] px-4 py-4 text-left transition-colors group-hover:bg-[#e9e0ff]"
      >
        <TemplateThumbnail template={template} />
        {inCart ? (
          <span className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#34105f] text-white shadow-[0_10px_24px_rgba(52,16,95,0.18)]">
            <Check className="h-5 w-5" />
          </span>
        ) : null}
      </button>

      <div className="px-5 pb-5 pt-4">
        <div className="font-['IBM_Plex_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-[#7c70a1]">
          {template.section}
        </div>
        <button
          type="button"
          onClick={() => onOpenTemplate(template)}
          className="mt-2 text-left font-['Space_Grotesk',Inter,sans-serif] text-[24px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#34105f]"
        >
          {template.name}
        </button>
        <p className="mt-2 line-clamp-2 text-sm leading-7 text-[#625874]">{template.desc}</p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[#ede4ff] px-5 py-4">
        <div>
          <div className="font-['Space_Grotesk',Inter,sans-serif] text-[24px] font-semibold leading-none text-[#34105f]">
            {formatTemplatePrice(template.price)}
          </div>
          <div className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[#8a7fb1]">Single template</div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPreview(template)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#ddd1fb] bg-white px-4 py-2.5 text-sm font-medium text-[#4d3e69] transition-colors hover:border-[#b9a5f7] hover:bg-[#f8f4ff]"
          >
            <Eye className="h-4 w-4" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => onToggleCart(template)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all',
              inCart
                ? 'bg-[#ede4ff] text-[#34105f] hover:bg-[#e6dbff]'
                : 'bg-[#34105f] text-white shadow-[0_14px_28px_rgba(52,16,95,0.18)] hover:bg-[#22093f]',
            )}
          >
            {template.tier === 'pro' && !inCart ? <LockKeyhole className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            {inCart ? 'Added' : template.tier === 'pro' ? 'Unlock with Funded' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  )
}
