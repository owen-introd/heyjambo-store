import type { MouseEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import TemplateThumbnail from '@/components/TemplateThumbnail'
import { navigateWithinApp } from '@/lib/spaNavigation'
import { TEMPLATES as STORE_TEMPLATES } from '@/lib/templateStore'

type TemplateStoreProps = {
  onGetExecutionBundle?: () => void
  onBrowseTemplates?: () => void
  onNavigate?: (path: string) => void
}

// Curated selection shown on the playbooks page — included templates that cover
// three different sections: Pipeline, Applications (roadmap), Applications (mission)
const FEATURED_TEMPLATE_NUMBERS = [1, 2, 5] as const

const FEATURED_TEMPLATES = FEATURED_TEMPLATE_NUMBERS
  .map((n) => STORE_TEMPLATES.find((t) => t.n === n))
  .filter(Boolean)

const PALETTE = {
  purple: '#34105f',
  purpleDark: '#22093f',
  purpleSoft: '#f6f0ff',
  purpleBorder: '#d9caef',
  gold: '#b88a1f',
  goldDark: '#8f6712',
  goldSoft: '#fbf2dd',
  muted: '#5d5673',
  slate: '#9990b0',
} as const

export default function TemplateStore({ onGetExecutionBundle, onBrowseTemplates, onNavigate }: TemplateStoreProps) {
  const handleGetExecutionBundle = () => {
    if (onGetExecutionBundle) {
      onGetExecutionBundle()
    }
  }

  const handleSeeAllTemplates = (e: MouseEvent) => {
    e.preventDefault()
    if (onBrowseTemplates) {
      onBrowseTemplates()
    } else if (onNavigate) {
      onNavigate('/playbooks')
    } else if (typeof window !== 'undefined') {
      navigateWithinApp('/playbooks')
    }
  }

  return (
    <section
      className="border-t px-5 py-20"
      style={{ borderColor: PALETTE.purpleBorder, background: `linear-gradient(180deg, ${PALETTE.purpleSoft} 0%, #ffffff 100%)` }}
    >
      <div className="mx-auto max-w-[1140px]">
        {/* Header */}
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div
              className="mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em]"
              style={{ borderColor: PALETTE.purpleBorder, background: `linear-gradient(135deg, ${PALETTE.purpleSoft}, ${PALETTE.goldSoft})`, color: PALETTE.purple }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: PALETTE.gold }} />
              10 Templates Included
            </div>
            <h2 className="font-['Space_Grotesk',Inter,sans-serif] text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-[#0f0a1e] sm:text-[42px]">
              Built for startup grant applications.
              <br />
              Not generic business tools.
            </h2>
            <p className="mt-3 max-w-[600px] text-[17px] leading-8" style={{ color: PALETTE.muted }}>
              Every template maps to a real founder workflow: grant shortlisting,
              narrative building, application readiness, post-award compliance, and
              accelerator preparation.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSeeAllTemplates}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-5 py-2.5 text-[13px] font-bold transition-colors hover:bg-[#f5f0ff]"
            style={{ borderColor: PALETTE.purple, color: PALETTE.purple }}
          >
            Browse templates
            <ArrowRight size={14} />
          </button>
        </div>

        {/* Template cards */}
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {FEATURED_TEMPLATES.map((template) => {
            if (!template) return null
            const isIncluded = template.tier === 'free'
            return (
              <article
                key={template.n}
                className="flex flex-col overflow-hidden rounded-[20px] border bg-white transition-all hover:-translate-y-0.5"
                style={{ borderColor: PALETTE.purpleBorder, boxShadow: '0 8px 24px rgba(52,16,95,0.08)' }}
              >
                {/* Top bar */}
                <div className="flex items-center justify-between px-4 py-2.5" style={{ background: `linear-gradient(90deg, ${PALETTE.purpleDark} 0%, ${PALETTE.purple} 70%, ${PALETTE.goldDark} 100%)` }}>
                  <span className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-white/50">
                    Template {String(template.n).padStart(2, '0')} / 10
                  </span>
                  <span
                    className="rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.04em]"
                    style={isIncluded
                      ? { background: '#dcfce7', color: '#15803d' }
                      : { background: PALETTE.goldSoft, color: PALETTE.goldDark }}
                  >
                    {isIncluded ? '✓ Included' : '⭐ Funded'}
                  </span>
                </div>

                {/* SVG preview */}
                <div className="flex items-center justify-center bg-[#f6f0ff] p-4" style={{ height: 160 }}>
                  <TemplateThumbnail template={template} />
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-5">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.08em]" style={{ color: PALETTE.purple }}>
                    {template.section}
                  </p>
                  <h3 className="mb-2 font-['Space_Grotesk',Inter,sans-serif] text-[16px] font-bold leading-snug text-[#0f0a1e]">
                    {template.name}
                  </h3>
                  <p className="mb-4 text-[13px] leading-7" style={{ color: PALETTE.muted }}>
                    {template.desc}
                  </p>

                  <div className="mt-auto flex items-center justify-between border-t pt-4" style={{ borderColor: PALETTE.purpleBorder }}>
                    <span className="font-['Space_Grotesk',Inter,sans-serif] text-[22px] font-bold" style={{ color: PALETTE.purpleDark }}>
                      ${template.price.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={handleGetExecutionBundle}
                      className="rounded-lg px-4 py-2 text-[13px] font-bold text-white transition-colors"
                      style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)` }}
                    >
                      Get bundle
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        {/* Footer CTA */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-center">
          <p className="w-full text-[14px]" style={{ color: PALETTE.slate }}>
            All 10 templates are included in the playbook bundle and the execution system.
          </p>
          <button
            type="button"
            onClick={handleGetExecutionBundle}
            className="inline-flex items-center gap-2 rounded-xl px-8 py-4 text-[15px] font-bold text-white transition-all hover:-translate-y-0.5"
            style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)`, boxShadow: '0 12px 30px rgba(52,16,95,0.24)' }}
          >
            Get the execution bundle →
          </button>
          <button
            type="button"
            onClick={handleSeeAllTemplates}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 px-8 py-4 text-[15px] font-bold transition-colors hover:bg-[#f5f0ff]"
            style={{ borderColor: PALETTE.purple, color: PALETTE.purple }}
          >
            Browse templates
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </section>
  )
}
