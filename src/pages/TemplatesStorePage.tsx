import { useDeferredValue, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { ArrowRight, CheckCircle2, Search, Star } from 'lucide-react'
import MarketingChrome from '@/components/MarketingChrome'
import SeoHead from '@/components/SeoHead'
import TemplateCard from '@/components/TemplateCard'
import TemplateModal from '@/components/TemplateModal'
import TemplatePricingCard from '@/components/TemplatePricingCard'
import { useTemplateStore } from '@/hooks/useTemplateStore'
import {
  TEMPLATE_COUNT,
  TEMPLATE_FILTERS,
  TEMPLATE_SORT_OPTIONS,
  TEMPLATES,
  filterTemplates,
  formatTemplatePrice,
  type StoreTemplate,
  type TemplateFilterKey,
  type TemplateSortKey,
} from '@/lib/templateStore'

type TemplatesStorePageProps = {
  onGetStarted: () => void
  onNavigate: (path: string) => void
}

type TemplatesStoreSurfaceProps = {
  onNavigate: (path: string) => void
  templateStoreOverride?: ReturnType<typeof useTemplateStore>
  pricingRefOverride?: RefObject<HTMLDivElement | null>
}

const SEO_TITLE = 'FoundersNest Playbooks & Funding Templates'
const SEO_DESCRIPTION =
  'Fillable templates for KPI tracking, roadmaps, compliance, mission building, UVP and investor applications. From $9.99 each or $89.99 for all 10.'

const HERO_STATS = [
  { label: '10 templates', value: '10' },
  { label: '2,400+ founders', value: '2,400+' },
  { label: '$9.99 each', value: '$9.99' },
  { label: '$89.99 all 10', value: '$89.99' },
]

const PALETTE = {
  purple: '#34105f',
  purpleDark: '#22093f',
  purpleSoft: '#f6f0ff',
  purpleBorder: '#d9caef',
  gold: '#b88a1f',
  goldDark: '#8f6712',
  goldSoft: '#fbf2dd',
  muted: '#5d5673',
} as const

const collectionSchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: SEO_TITLE,
  description: SEO_DESCRIPTION,
  url: 'https://foundersnest.io/playbooks',
}

const itemListSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'FoundersNest Startup Funding Templates',
  itemListElement: TEMPLATES.map((template, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    item: {
      '@type': 'Product',
      name: template.name,
      description: template.desc,
      offers: {
        '@type': 'Offer',
        price: template.price.toFixed(2),
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
    },
  })),
}

function useTemplateFonts() {
  useEffect(() => {
    const fontId = 'templates-google-fonts'
    if (document.getElementById(fontId)) return
    const link = document.createElement('link')
    link.id = fontId
    link.rel = 'stylesheet'
    link.href =
      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap'
    document.head.appendChild(link)
  }, [])
}

export function TemplatesStoreSurface({
  onNavigate,
  templateStoreOverride,
  pricingRefOverride,
}: TemplatesStoreSurfaceProps) {
  useTemplateFonts()

  const localPricingRef = useRef<HTMLDivElement | null>(null)
  const [activeFilter, setActiveFilter] = useState<TemplateFilterKey>('all')
  const [sortKey, setSortKey] = useState<TemplateSortKey>('default')
  const [query, setQuery] = useState('')
  const [previewedTemplate, setPreviewedTemplate] = useState<StoreTemplate | null>(null)
  const deferredQuery = useDeferredValue(query)
  const localTemplateStore = useTemplateStore()
  const templateStore = templateStoreOverride ?? localTemplateStore
  const pricingRef = pricingRefOverride ?? localPricingRef

  const visibleTemplates = useMemo(
    () => filterTemplates(TEMPLATES, activeFilter, deferredQuery, sortKey),
    [activeFilter, deferredQuery, sortKey],
  )

  const scrollPricingIntoView = () => {
    pricingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const openTemplatePage = (template: StoreTemplate) => {
    onNavigate(`/playbooks/${template.slug}`)
  }

  const handleCheckout = () => {
    if (templateStore.checkout.disabled || !templateStore.checkout.url) return
    onNavigate(templateStore.checkout.url)
  }

  const handlePlanChange = (plan: 'individual' | 'bundle' | 'pro') => {
    if (plan === 'bundle') {
      templateStore.selectBundle()
      return
    }
    if (plan === 'pro') {
      templateStore.selectPro()
      return
    }
    templateStore.selectIndividual()
  }

  const handleBundleCta = () => {
    templateStore.selectBundle()
    scrollPricingIntoView()
  }

  const handleProCta = () => {
    templateStore.selectPro()
    scrollPricingIntoView()
  }

  return (
    <>
      <section
        className="px-5 pb-20 pt-14"
        style={{ background: `linear-gradient(180deg, ${PALETTE.purpleSoft} 0%, #ffffff 56%, ${PALETTE.goldSoft} 100%)` }}
      >
        <div className="mx-auto max-w-[1320px] lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
          <div className="lg:pr-2">
            <div
              className="rounded-[30px] border px-6 py-8 shadow-[0_28px_60px_rgba(52,16,95,0.08)] sm:px-8 sm:py-10"
              style={{
                borderColor: PALETTE.purpleBorder,
                background: `radial-gradient(circle at top left, rgba(52,16,95,0.1), transparent 32%), linear-gradient(180deg, #ffffff 0%, #fbf8ff 100%)`,
              }}
            >
              <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
                <div>
                  <div
                    className="inline-flex items-center gap-2 rounded-full border bg-white px-3.5 py-1.5 font-['IBM_Plex_Mono',monospace] text-[10px] font-medium uppercase tracking-[0.12em]"
                    style={{ borderColor: PALETTE.purpleBorder, color: PALETTE.purple }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: PALETTE.gold }} />
                    FoundersNest template store
                  </div>

                  <h1
                    className="mt-6 max-w-[760px] font-['Space_Grotesk',Inter,sans-serif] text-[42px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[58px]"
                    style={{ color: PALETTE.purple }}
                  >
                    10 Startup Funding Templates
                  </h1>
                  <p className="mt-5 max-w-[700px] text-lg leading-8" style={{ color: PALETTE.muted }}>
                    Fillable worksheets for KPI tracking, funding roadmaps, compliance, mission
                    building, post-award reporting, and accelerator applications. Start with one
                    template or unlock the entire library in one move.
                  </p>

                  <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {HERO_STATS.map((stat, index) => (
                      <div
                        key={stat.label}
                        className="rounded-[22px] border px-4 py-4 shadow-[0_14px_28px_rgba(52,16,95,0.06)]"
                        style={{
                          borderColor: index > 1 ? '#ecdcb5' : PALETTE.purpleBorder,
                          background: index > 1 ? `linear-gradient(180deg, ${PALETTE.goldSoft} 0%, #ffffff 100%)` : 'white',
                        }}
                      >
                        <div className="font-['Space_Grotesk',Inter,sans-serif] text-[30px] font-semibold leading-none" style={{ color: PALETTE.purple }}>
                          {stat.value}
                        </div>
                        <div className="mt-2 font-['IBM_Plex_Mono',monospace] text-[10px] uppercase tracking-[0.12em]" style={{ color: '#7c70a1' }}>
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[26px] border bg-white p-6 shadow-[0_24px_42px_rgba(52,16,95,0.08)]" style={{ borderColor: '#d8c8ff' }}>
                  <div className="font-['IBM_Plex_Mono',monospace] text-[10px] uppercase tracking-[0.12em]" style={{ color: PALETTE.purple }}>
                    Why founders buy the bundle
                  </div>
                  <div className="mt-4 space-y-3">
                    {[
                      'Funding pipeline templates that keep applications moving.',
                      'Submission-ready layouts built for print and PDF export.',
                      'One Funded subscription option if you want the live platform layer too.',
                    ].map((item) => (
                      <div key={item} className="flex items-start gap-3 rounded-[18px] bg-[#faf8ff] px-4 py-4">
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0" style={{ color: PALETTE.goldDark }} />
                        <span className="text-sm leading-7 text-[#514766]">{item}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 rounded-[22px] border border-[#efe3c4] bg-[#fff8ec] px-4 py-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#8a671d]">
                      <Star className="h-4 w-4" />
                      Hint-of-gold pricing
                    </div>
                    <p className="mt-2 text-sm leading-7 text-[#6b607e]">
                      Every template is available individually for {formatTemplatePrice(9.99)}, or
                      take the full library for {formatTemplatePrice(89.99)} and skip piecing the
                      workflow together later.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div ref={pricingRef} className="mt-8 lg:mt-0">
            <TemplatePricingCard
              plan={templateStore.plan}
              cartTemplates={templateStore.cartTemplates}
              total={templateStore.total}
              checkout={templateStore.checkout}
              onSelectPlan={handlePlanChange}
              onCheckout={handleCheckout}
              onRemoveTemplate={(template) => templateStore.toggleTemplate(template.n)}
            />
          </div>

          <div className="mt-8 lg:col-span-2">
            <div
              className="flex flex-col items-start justify-between gap-4 rounded-[28px] border px-6 py-6 sm:flex-row sm:items-center"
              style={{
                borderColor: PALETTE.purpleBorder,
                background: `linear-gradient(135deg, #ffffff 0%, ${PALETTE.purpleSoft} 100%)`,
              }}
            >
              <div>
                <div className="font-['Space_Grotesk',Inter,sans-serif] text-[28px] font-semibold leading-none" style={{ color: PALETTE.purple }}>
                  Get all 10 for $89.99 - save $9.90
                </div>
                <p className="mt-2 text-sm leading-7" style={{ color: PALETTE.muted }}>
                  One checkout, one complete startup funding toolkit, and no guessing about what to buy next.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBundleCta}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_30px_rgba(52,16,95,0.18)] transition-all hover:-translate-y-0.5"
                style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)` }}
              >
                Grab the bundle
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-8 lg:pr-2">
            <div className="flex flex-col gap-4 rounded-[24px] border border-[#ddd1fb] bg-white px-5 py-5 shadow-[0_18px_32px_rgba(52,16,95,0.06)] lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                {TEMPLATE_FILTERS.map((filter) => {
                  const isActive = filter.key === activeFilter
                  return (
                    <button
                      key={filter.key}
                      type="button"
                      onClick={() => setActiveFilter(filter.key)}
                      className={`rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                        isActive
                          ? 'text-white'
                          : 'border-[#ddd1fb] bg-[#faf8ff] text-[#514766] hover:border-[#c9b5ff] hover:bg-[#f5f0ff]'
                      }`}
                      style={isActive ? { borderColor: PALETTE.purple, background: PALETTE.purple } : undefined}
                    >
                      {filter.label}
                    </button>
                  )
                })}
              </div>

              <label className="relative block w-full lg:max-w-[280px]">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7fb1]" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search templates"
                  className="h-12 w-full rounded-full border border-[#ddd1fb] bg-[#faf8ff] pl-11 pr-4 text-sm text-[#24123f] outline-none transition-colors placeholder:text-[#8a7fb1] focus:border-[#6d28d9] focus:bg-white"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-col gap-4 rounded-[24px] border border-[#ddd1fb] bg-white px-5 py-4 shadow-[0_18px_32px_rgba(52,16,95,0.05)] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-['Space_Grotesk',Inter,sans-serif] text-[28px] font-semibold leading-none" style={{ color: PALETTE.purple }}>
                  Showing {visibleTemplates.length} of {TEMPLATE_COUNT} templates
                </div>
                <p className="mt-2 text-sm leading-7" style={{ color: PALETTE.muted }}>
                  Filter by tier, section, or a live search across the library.
                </p>
              </div>

              <label className="flex items-center gap-3 rounded-full border border-[#ddd1fb] bg-[#faf8ff] px-4 py-2 text-sm text-[#514766]">
                <span className="font-['IBM_Plex_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-[#7c70a1]">
                  Sort
                </span>
                <select
                  value={sortKey}
                  onChange={(event) => setSortKey(event.target.value as TemplateSortKey)}
                  className="bg-transparent text-sm font-medium text-[#24123f] outline-none"
                >
                  {TEMPLATE_SORT_OPTIONS.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visibleTemplates.map((template) => (
                <TemplateCard
                  key={template.slug}
                  template={template}
                  inCart={templateStore.isInCart(template.n)}
                  onPreview={setPreviewedTemplate}
                  onToggleCart={(selectedTemplate) => templateStore.toggleTemplate(selectedTemplate.n)}
                  onOpenTemplate={openTemplatePage}
                />
              ))}
            </div>

            <div
              className="mt-8 rounded-[30px] border px-6 py-8 text-white shadow-[0_34px_70px_rgba(52,16,95,0.28)] sm:px-8"
              style={{
                borderColor: '#d7c6ff',
                background: `linear-gradient(135deg, ${PALETTE.purpleDark} 0%, ${PALETTE.purple} 62%, ${PALETTE.goldDark} 100%)`,
              }}
            >
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="font-['IBM_Plex_Mono',monospace] text-[10px] uppercase tracking-[0.12em] text-white/70">
                    FoundersNest Funded
                  </div>
                  <h2 className="mt-3 font-['Space_Grotesk',Inter,sans-serif] text-[34px] font-bold leading-[1.02] tracking-[-0.04em]">
                    Want the templates plus the live funding engine?
                  </h2>
                  <p className="mt-3 max-w-[640px] text-sm leading-8 text-white/78">
                    Go Funded for $99.99 per month and pair the entire templates store with live opportunity
                    discovery, briefs, and application support inside FoundersNest.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleProCta}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold transition-colors hover:bg-[#f3edff]"
                  style={{ color: PALETTE.purple }}
                >
                  Start Funded
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TemplateModal
        template={previewedTemplate}
        open={Boolean(previewedTemplate)}
        inCart={previewedTemplate ? templateStore.isInCart(previewedTemplate.n) : false}
        onOpenChange={(open) => {
          if (!open) setPreviewedTemplate(null)
        }}
        onToggleCart={(template) => templateStore.toggleTemplate(template.n)}
        onOpenTemplate={openTemplatePage}
      />
    </>
  )
}

export default function TemplatesStorePage({ onGetStarted, onNavigate }: TemplatesStorePageProps) {
  const templateStore = useTemplateStore()
  const pricingRef = useRef<HTMLDivElement | null>(null)

  const handleProCta = () => {
    templateStore.selectPro()
    pricingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <MarketingChrome
      onNavigate={onNavigate}
      onGetStarted={onGetStarted}
      navCtaLabel="Go Funded"
      onNavCtaClick={handleProCta}
      homePath="/playbooks"
      storefrontMode
    >
      <SeoHead
        title={SEO_TITLE}
        description={SEO_DESCRIPTION}
        path="/playbooks"
        keywords={[
          'startup funding templates',
          'startup playbooks',
          'founder playbooks',
          'founder funding templates',
          'startup KPI tracker',
          'funding application template',
          'accelerator application template',
        ]}
        image="https://foundersnest.io/OG/templates-og.png"
        schema={[collectionSchema, itemListSchema]}
      />
      <TemplatesStoreSurface
        onNavigate={onNavigate}
        templateStoreOverride={templateStore}
        pricingRefOverride={pricingRef}
      />
    </MarketingChrome>
  )
}
