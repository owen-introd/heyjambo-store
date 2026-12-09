import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { track } from '@/lib/analytics'

type PaywallGateProps = {
  /** When true, content is blurred and unlock UI is shown */
  isLocked: boolean
  children: ReactNode
  /** Called when the user clicks any unlock CTA — open checkout modal */
  onUnlock: () => void
  ctaLabel?: string
  email?: string
}

export default function PaywallGate({
  isLocked,
  children,
  onUnlock,
  ctaLabel = 'Unlock Full Access',
  email = '',
}: PaywallGateProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const triggered = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!isLocked) return

    const handleScroll = () => {
      if (triggered.current) return
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      if (docHeight > 0 && window.scrollY / docHeight > 0.5) {
        triggerPaywall('scroll_50pct')
      }
    }

    timerRef.current = setTimeout(() => {
      if (!triggered.current) triggerPaywall('time_30s')
    }, 30_000)

    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [isLocked]) // eslint-disable-line react-hooks/exhaustive-deps

  const triggerPaywall = (reason: string) => {
    if (triggered.current) return
    triggered.current = true
    track('paywall_triggered', { reason }, email)
    setModalOpen(true)
  }

  const handleOverlayClick = () => {
    triggerPaywall('locked_click')
  }

  const handleUnlock = () => {
    setModalOpen(false)
    track('click_checkout', { trigger: 'paywall_gate' }, email)
    onUnlock()
  }

  if (!isLocked) return <>{children}</>

  return (
    <>
      {/* Blurred preview */}
      <div className="relative">
        <div
          className="pointer-events-none select-none blur-[5px] [mask-image:linear-gradient(to_bottom,black_0%,transparent_85%)]"
          aria-hidden
        >
          {children}
        </div>

        {/* Lock overlay */}
        <div
          className="absolute inset-0 flex cursor-pointer flex-col items-center justify-end pb-10"
          onClick={handleOverlayClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && handleOverlayClick()}
          aria-label="Unlock full access"
        >
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#ede9fe] bg-white px-7 py-5 text-center shadow-[0_14px_34px_rgba(91,33,182,0.14)]">
            <LockKeyhole className="h-6 w-6 text-[#5b21b6]" />
            <div>
              <p className="text-sm font-semibold text-[#111827]">You're seeing a preview</p>
              <p className="mt-1 max-w-[260px] text-xs leading-5 text-[#6b7280]">
                Unlock the full system to access templates, scorecards, and calculators.
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleUnlock()
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5b21b6] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#4c1d95]"
            >
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Mid-session paywall modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-[440px] rounded-[24px] border border-[#ede9fe] bg-white p-7 shadow-[0_40px_80px_rgba(0,0,0,0.25)]">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7c3aed]">
              You're close
            </p>
            <h3 className="mt-2 text-[22px] font-bold tracking-[-0.03em] text-[#0f0a2e]">
              You're 1 step away from funding your startup.
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#6b7280]">
              3 grants inside this playbook close in the next 14 days. Unlock full access to get
              the shortlist, scorecards, and application templates now.
            </p>

            <button
              onClick={handleUnlock}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5b21b6] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(91,33,182,0.28)] transition-all hover:bg-[#4c1d95]"
            >
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => setModalOpen(false)}
              className="mt-3 w-full text-center text-sm text-[#9ca3af] transition-colors hover:text-[#6b7280]"
            >
              Keep browsing for free
            </button>
          </div>
        </div>
      )}
    </>
  )
}
