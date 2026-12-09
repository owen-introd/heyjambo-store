import { Check, Layers3, Star, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatTemplatePrice, type StoreTemplate, type TemplatePlan } from '@/lib/templateStore'

type TemplatePricingCardProps = {
  plan: TemplatePlan
  cartTemplates: StoreTemplate[]
  total: number
  checkout: {
    disabled: boolean
    note: string
    label: string
    url: string
  }
  onSelectPlan: (plan: TemplatePlan) => void
  onCheckout: () => void
  onRemoveTemplate: (template: StoreTemplate) => void
  className?: string
}

type PlanOption = {
  key: TemplatePlan
  label: string
  price: string
  hint: string
  badge?: string
}

const PLAN_OPTIONS: PlanOption[] = [
  { key: 'individual', label: 'Individual', price: '$9.99 each', hint: 'Pick a template and check out one at a time.' },
  { key: 'bundle', label: 'Bundle All 10', price: '$89.99', hint: 'Instantly add all 10 templates.', badge: 'Save $9.90' },
  { key: 'pro', label: 'Funded Subscription', price: '$99.99/mo', hint: 'Unlock the templates library plus the live FoundersNest layer.' },
]

export default function TemplatePricingCard({
  plan,
  cartTemplates,
  total,
  checkout,
  onSelectPlan,
  onCheckout,
  onRemoveTemplate,
  className,
}: TemplatePricingCardProps) {
  return (
    <aside
      className={cn(
        'sticky top-28 overflow-hidden rounded-[28px] border border-[#cdb7ff] bg-white shadow-[0_28px_60px_rgba(52,16,95,0.1)]',
        className,
      )}
    >
      <div className="h-1.5 bg-[linear-gradient(90deg,#34105f_0%,#5b2ca8_56%,#b88a1f_100%)]" />
      <div className="p-6">
        <div className="font-['IBM_Plex_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-[#34105f]">
          Choose a plan
        </div>

        <div className="mt-4 space-y-3">
          {PLAN_OPTIONS.map((option) => {
            const isActive = option.key === plan
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => onSelectPlan(option.key)}
                className={cn(
                  'w-full rounded-[22px] border p-4 text-left transition-all',
                  isActive
                    ? 'border-[#34105f] bg-[#f7f2ff] shadow-[0_12px_24px_rgba(52,16,95,0.08)]'
                    : 'border-[#ede4ff] bg-white hover:border-[#cbb6ff] hover:bg-[#fbf9ff]',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex h-5 w-5 items-center justify-center rounded-full border text-[11px]',
                          isActive ? 'border-[#34105f] bg-[#34105f] text-white' : 'border-[#d5c2ff] text-[#34105f]',
                        )}
                      >
                        {isActive ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                      <span className="text-sm font-semibold text-[#24123f]">{option.label}</span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[#6b607e]">{option.hint}</p>
                  </div>
                  <div className="text-right">
                    <div className="font-['Space_Grotesk',Inter,sans-serif] text-[24px] font-semibold leading-none text-[#34105f]">{option.price}</div>
                    {option.badge ? (
                      <span className="mt-2 inline-flex rounded-full bg-[#fff7e9] px-2.5 py-0.5 text-[10px] font-semibold text-[#9a7120]">
                        {option.badge}
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <div className="mt-6 rounded-[24px] border border-[#ede4ff] bg-[#faf8ff] p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-['IBM_Plex_Mono',monospace] text-[11px] uppercase tracking-[0.18em] text-[#7c70a1]">
                Live total
              </div>
              <div className="mt-2 font-['Space_Grotesk',Inter,sans-serif] text-[32px] font-semibold leading-none text-[#34105f]">
                {formatTemplatePrice(total)}
              </div>
            </div>
            <div className="rounded-full bg-white p-3 text-[#34105f] shadow-[0_12px_22px_rgba(52,16,95,0.08)]">
              {plan === 'pro' ? <Star className="h-5 w-5" /> : <Layers3 className="h-5 w-5" />}
            </div>
          </div>

          <div className="mt-4 max-h-[232px] overflow-y-auto rounded-[18px] border border-[#ede4ff] bg-white p-3">
            {plan === 'pro' ? (
              <div className="rounded-[16px] bg-[#f7f2ff] px-4 py-4">
                <div className="text-sm font-semibold text-[#24123f]">FoundersNest Funded</div>
                <p className="mt-1 text-sm leading-6 text-[#6b607e]">Monthly access to the templates store plus the live funding engine.</p>
              </div>
            ) : cartTemplates.length > 0 ? (
              <div className="space-y-3">
                {cartTemplates.map((template) => (
                  <div key={template.slug} className="flex items-start justify-between gap-3 rounded-[16px] bg-[#faf8ff] px-4 py-3">
                    <div>
                      <div className="text-sm font-semibold text-[#24123f]">{template.name}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.12em] text-[#7c70a1]">{template.section}</div>
                    </div>
                    {plan === 'individual' ? (
                      <button
                        type="button"
                        onClick={() => onRemoveTemplate(template)}
                        className="rounded-full border border-[#ddd1fb] p-1.5 text-[#7c70a1] transition-colors hover:border-[#c5b2ff] hover:text-[#34105f]"
                        aria-label={`Remove ${template.name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#34105f]">
                        Included
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[16px] bg-[#f7f2ff] px-4 py-4">
                <div className="text-sm font-semibold text-[#24123f]">Your cart is empty</div>
                <p className="mt-1 text-sm leading-6 text-[#6b607e]">Choose a template below, switch to the bundle, or unlock everything with Funded.</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onCheckout}
            disabled={checkout.disabled}
            className={cn(
              'mt-4 inline-flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm font-semibold transition-all',
              checkout.disabled
                ? 'cursor-not-allowed bg-[#e9dfff] text-[#8a7fb1]'
                : 'bg-[#34105f] text-white shadow-[0_18px_30px_rgba(52,16,95,0.18)] hover:bg-[#22093f]',
            )}
          >
            {checkout.label}
          </button>
          <p className="mt-3 text-center text-xs leading-6 text-[#7c70a1]">{checkout.note}</p>
          <p className="mt-1 text-center text-xs text-[#8b809e]">Secure checkout via FoundersNest + Stripe</p>
        </div>
      </div>
    </aside>
  )
}
