import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Shield,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react'
import { ApiError, invokePublicEdgeApi } from '@/lib/api'
import { track } from '@/lib/analytics'
import { hardNavigate } from '@/lib/navigationGuard'

export type CheckoutProduct = {
  slug: string
  title: string
  priceLabel: string
  priceCents: number
}

type PreCheckoutModalProps = {
  isOpen: boolean
  product: CheckoutProduct
  onClose: () => void
  buildSuccessUrl: () => string
  buildCancelUrl: () => string
}

type Step = 'email' | 'bump' | 'redirecting'

const VALUE_BULLETS = [
  '80+ active grants, accelerators & government programmes',
  'Funding math worksheet — complete once, reuse everywhere',
  'Go/no-go scorecards so you never waste a submission',
  'Narrative prompts, scripts, and application checklists',
]

const URGENCY_ITEMS = [
  { label: '3 grants inside close in the next 14 days', Icon: Clock },
  { label: '$400M+ in startup funding tracked', Icon: TrendingUp },
  { label: 'Used in live $100K+ applications', Icon: Zap },
]

const PRO_BUMPS = [
  'Daily briefings — new grants matched to your startup',
  'Deadline nudges before opportunities close',
  'Application drafting inside your dashboard',
  'All future playbooks included on Funded',
]

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export default function PreCheckoutModal({
  isOpen,
  product,
  onClose,
  buildSuccessUrl,
  buildCancelUrl,
}: PreCheckoutModalProps) {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [promoCode, setPromoCode] = useState('')
  const [emailError, setEmailError] = useState('')
  const [globalError, setGlobalError] = useState('')
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isOpen) return
    setStep('email')
    setEmailError('')
    setGlobalError('')
    setPromoCode('')
    track('view_playbook_page', { page: 'pre_checkout_modal', product: product.slug })
    setTimeout(() => emailRef.current?.focus(), 80)
  }, [isOpen, product.slug])

  if (!isOpen) return null

  const handleEmailContinue = () => {
    const normalized = email.trim().toLowerCase()
    if (!isValidEmail(normalized)) {
      setEmailError('Enter a valid email so we can attach your purchase.')
      return
    }

    setEmailError('')
    track('click_checkout', { product: product.slug, step: 'email_complete' }, normalized)
    setStep('bump')
  }

  const startCheckout = async (withPro: boolean) => {
    const normalized = email.trim().toLowerCase()
    setStep('redirecting')
    setGlobalError('')

    try {
      track('checkout_started', { product: product.slug, withPro }, normalized)

      const payload = await invokePublicEdgeApi<{ success?: boolean; url?: string }>(
        'playbook-checkout',
        {
          action: withPro ? 'create_checkout_session_with_bump' : 'create_checkout_session',
          slug: product.slug,
          email: normalized,
          customerName: customerName.trim(),
          promoCode: promoCode.trim(),
          successUrl: buildSuccessUrl(),
          cancelUrl: buildCancelUrl(),
          source: 'pre_checkout_modal',
        },
      )

      if (!payload.url) throw new Error('Stripe checkout URL not returned.')
      hardNavigate(payload.url)
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Unable to start checkout right now.'
      setGlobalError(message)
      setStep('bump')
    }
  }

  const handleAcceptBump = () => {
    track('order_bump_accepted', { product: product.slug }, email.trim().toLowerCase())
    startCheckout(true)
  }

  const handleDeclineBump = () => {
    track('order_bump_declined', { product: product.slug }, email.trim().toLowerCase())
    startCheckout(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={step !== 'redirecting' ? onClose : undefined}
      />

      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[28px] border border-[#ede9fe] bg-white shadow-[0_-20px_60px_rgba(0,0,0,0.2)] sm:rounded-[28px] sm:shadow-[0_40px_80px_rgba(0,0,0,0.25)]">
        {step !== 'redirecting' && (
          <button
            onClick={onClose}
            className="absolute right-4 top-4 z-10 rounded-full p-1.5 text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {step === 'email' && (
          <div className="min-h-0 flex-1 overflow-y-auto p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5">
              <Clock className="h-4 w-4 shrink-0 text-amber-600" />
              <p className="text-sm font-semibold text-amber-800">
                3 grants inside close in the next 14 days
              </p>
            </div>

            <h2 className="text-balance text-[26px] font-bold tracking-[-0.03em] text-[#0f0a2e]">
              Unlock access to <span className="text-[#5b21b6]">$400M+ in startup funding</span>
            </h2>
            <p className="mt-2 text-sm leading-7 text-[#6b7280]">
              {product.title} gives founders the exact system used to find, qualify, and act on
              non-dilutive capital.
            </p>

            <ul className="mt-4 space-y-2.5">
              {VALUE_BULLETS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#5b21b6]" />
                  <span className="text-sm text-[#374151]">{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap gap-2">
              {URGENCY_ITEMS.map(({ label, Icon }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#ede9fe] bg-[#faf7ff] px-3 py-1.5 text-xs font-medium text-[#5b21b6]"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </span>
              ))}
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9ca3af]">
                  Continue to payment
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="text-xs text-[#9ca3af] line-through">$97</span>
                  <span className="text-xl font-bold text-[#111827]">{product.priceLabel}</span>
                  <span className="text-xs text-[#6b7280]">one-time</span>
                </div>
              </div>

              <div className="mt-3 space-y-3">
                <div>
                  <input
                    ref={emailRef}
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      setEmailError('')
                    }}
                    onKeyDown={(event) => event.key === 'Enter' && handleEmailContinue()}
                    placeholder="your@startup.com"
                    className="w-full rounded-2xl border border-[#d1d5db] px-4 py-3 text-sm text-[#111827] outline-none transition focus:border-[#8b5cf6] focus:ring-2 focus:ring-[#e9d5ff]"
                  />
                  {emailError && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {emailError}
                    </p>
                  )}
                </div>

                <input
                  type="text"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Your name (optional)"
                  className="w-full rounded-2xl border border-[#d1d5db] px-4 py-3 text-sm text-[#111827] outline-none transition focus:border-[#8b5cf6] focus:ring-2 focus:ring-[#e9d5ff]"
                />

                <input
                  type="text"
                  value={promoCode}
                  onChange={(event) => setPromoCode(event.target.value)}
                  placeholder="Coupon code (optional)"
                  className="w-full rounded-2xl border border-[#d1d5db] px-4 py-3 text-sm uppercase tracking-[0.08em] text-[#111827] outline-none transition focus:border-[#8b5cf6] focus:ring-2 focus:ring-[#e9d5ff]"
                />
              </div>

              <button
                onClick={handleEmailContinue}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5b21b6] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(91,33,182,0.28)] transition-all hover:-translate-y-0.5 hover:bg-[#4c1d95]"
              >
                Unlock Access
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#9ca3af]">
                <Shield className="h-3.5 w-3.5" />
                Secured by Stripe · No account required · Instant access
              </div>
            </div>
          </div>
        )}

        {(step === 'bump' || step === 'redirecting') && (
          <div className="min-h-0 flex-1 overflow-y-auto p-6 sm:p-8">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-[#5b21b6]">
              <Zap className="h-3.5 w-3.5" />
              One-time offer — only shown here
            </div>

            <h3 className="text-[22px] font-bold tracking-[-0.03em] text-[#0f0a2e]">
              Add monthly funding intelligence for <span className="text-[#5b21b6]">$99.99/month?</span>
            </h3>
            <p className="mt-2 text-sm leading-7 text-[#6b7280]">
              FoundersNest Funded automatically finds new grants, tracks deadlines, and sends daily
              funding briefs. Cancel anytime.
            </p>

            <ul className="mt-4 space-y-2.5">
              {PRO_BUMPS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#374151]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#5b21b6]" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-5 rounded-2xl border border-[#ddd6fe] bg-[#faf5ff] px-4 py-3.5 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#111827]">{product.title}</p>
                  <p className="text-xs text-[#6b7280]">one-time</p>
                </div>
                <p className="font-bold text-[#111827]">{product.priceLabel}</p>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-[#ede9fe] pt-2">
                <div>
                  <p className="font-semibold text-[#5b21b6]">+ FoundersNest Funded</p>
                  <p className="text-xs text-[#6b7280]">monthly · cancel anytime</p>
                </div>
                <p className="font-bold text-[#5b21b6]">$99.99/mo</p>
              </div>
            </div>

            {globalError && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {globalError}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3">
              <button
                onClick={handleAcceptBump}
                disabled={step === 'redirecting'}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#5b21b6] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(91,33,182,0.28)] transition-all hover:-translate-y-0.5 hover:bg-[#4c1d95] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {step === 'redirecting' ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Opening Stripe…
                  </>
                ) : (
                  <>
                    Yes — add Funded for $99.99/month
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <button
                onClick={handleDeclineBump}
                disabled={step === 'redirecting'}
                className="text-sm text-[#9ca3af] transition-colors hover:text-[#6b7280] disabled:cursor-not-allowed disabled:opacity-50"
              >
                No thanks, just the playbook
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
