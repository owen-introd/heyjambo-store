import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import TemplateThumbnail from '@/components/TemplateThumbnail'
import { cn } from '@/lib/utils'
import { formatTemplatePrice, type StoreTemplate } from '@/lib/templateStore'

type TemplateModalProps = {
  template: StoreTemplate | null
  open: boolean
  inCart: boolean
  onOpenChange: (open: boolean) => void
  onToggleCart: (template: StoreTemplate) => void
  onOpenTemplate: (template: StoreTemplate) => void
}

export default function TemplateModal({
  template,
  open,
  inCart,
  onOpenChange,
  onToggleCart,
  onOpenTemplate,
}: TemplateModalProps) {
  if (!template) return null

  const tierBadge =
    template.tier === 'free'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : 'border-[#e7d3a3] bg-[#fff7e9] text-[#9a7120]'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="max-w-[760px] overflow-hidden border-[#d9ccff] bg-white p-0">
        <div className="h-[220px] bg-[#eee8ff] px-6 py-6">
          <TemplateThumbnail template={template} />
        </div>

        <div className="px-6 pb-6 pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-['IBM_Plex_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-[#7c70a1]">
              {template.section}
            </span>
            <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold', tierBadge)}>
              <span>{template.tier === 'free' ? '✓ Included' : '⭐ Funded'}</span>
            </span>
          </div>

          <DialogTitle className="mt-4 font-['Space_Grotesk',Inter,sans-serif] text-[32px] font-semibold leading-[1.04] tracking-[-0.03em] text-[#34105f]">
            {template.name}
          </DialogTitle>
          <DialogDescription className="mt-3 max-w-[620px] text-[15px] leading-8 text-[#625874]">
            {template.desc}
          </DialogDescription>

          <button
            type="button"
            onClick={() => {
              onOpenChange(false)
              onOpenTemplate(template)
            }}
            className="mt-3 text-sm font-medium text-[#6d28d9] transition-colors hover:text-[#5b21b6]"
          >
            Open full preview page
          </button>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {template.features.map((feature) => (
              <div key={feature} className="flex items-start gap-3 rounded-[18px] bg-[#faf8ff] px-4 py-4">
                <span className="mt-0.5 text-sm text-emerald-600">✓</span>
                <span className="text-sm leading-7 text-[#4f4564]">{feature}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-[#ede4ff] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-['Space_Grotesk',Inter,sans-serif] text-[28px] font-semibold leading-none text-[#34105f]">
                {formatTemplatePrice(template.price)}
              </div>
              <div className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[#7c70a1]">Single template</div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="rounded-xl border border-[#ddd1fb] bg-white px-5 py-3 text-sm font-medium text-[#4d3e69] transition-colors hover:border-[#cbb6ff] hover:bg-[#f8f4ff]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => onToggleCart(template)}
                className={cn(
                  'rounded-xl px-5 py-3 text-sm font-semibold transition-all',
                  inCart
                    ? 'bg-[#ede4ff] text-[#34105f] hover:bg-[#e7dcff]'
                    : 'bg-[#34105f] text-white shadow-[0_16px_28px_rgba(52,16,95,0.16)] hover:bg-[#22093f]',
                )}
              >
                {inCart ? 'Added to Cart' : template.tier === 'pro' ? 'Unlock with Funded' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
