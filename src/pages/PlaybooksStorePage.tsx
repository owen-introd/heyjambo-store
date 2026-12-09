import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, ChevronDown, Star } from 'lucide-react'
import TemplateStore from '@/components/landing/TemplateStore'
import PreCheckoutModal, { type CheckoutProduct } from '@/components/playbooks/PreCheckoutModal'
import SeoHead from '@/components/SeoHead'
import { brand } from '@/config/brand'
import {
  EXECUTION_SYSTEM,
  FEATURED_PLAYBOOK,
  PRO_SUBSCRIPTION,
  type PlaybookProduct,
} from '@/data/playbooks'
import {
  PLAYBOOK_HERO_FOUNDERS,
  PLAYBOOK_TESTIMONIALS,
  PRESS_LOGOS,
  type SiteTestimonial,
} from '@/data/siteSocialProof'
import { track } from '@/lib/analytics'

type PlaybooksStorePageProps = {
  onGetStarted: () => void
  onNavigate: (path: string) => void
}

const heroChecks = [
  '80+ active grants across 40+ countries',
  '10 fill-in-the-blank application templates',
  'Grant stacking strategy up to $500K with 0% equity',
  '3 grants closing in the next 14 days',
]

const grants = [
  ['NSF SBIR Phase I', 'No prior revenue needed · 2,000+ winners per year', '$275K', 'Apr 3', 'USA', 'Open', false],
  ['EIC Accelerator', 'Largest grant globally for deep tech', '€2.5M', 'Apr 9', 'EU', 'Open', false],
  ['Innovate UK Smart Grant', "Any sector · One of the UK's highest-paying grants", '£500K', 'Apr 30', 'UK', 'Rolling', false],
  ['a16z SPEEDRUN', '$500K+ from Andreessen Horowitz', '$500K+', 'May 1', 'USA', 'Accepting', false],
  ['DOE SBIR / STTR', 'Energy, climate, and hardware focus', '$200K', 'May 15', 'USA', 'Quarterly', false],
  ['Bezos Earth Fund Climate Grant', '$10B fund · Climate and sustainability startups', '$1M+', 'May 20', 'Global', 'Open', true],
  ['Google for Startups Black Founders', '$100K cash + $200K cloud credits', '$300K', 'Jun 1', 'USA', 'Accepting', true],
  ['NRC IRAP Canada', 'One of the most generous R&D grants globally', 'CAD $1M', 'Rolling', 'Canada', 'Rolling', true],
] as const

const faqs = [
  [
    "What's the difference between the playbook and the templates?",
    'The playbook is the funding map and strategy layer. The templates are the execution tools that help founders write faster, qualify better, and keep their pipeline moving.',
  ],
  [
    'Is this included with FoundersNest Funded or higher?',
    'Yes. Funded, Portfolio, and Ecosystem customers unlock the playbooks as part of the broader operating system, while standalone buyers can use the system without a subscription.',
  ],
  [
    "I'm early stage. Is this still relevant?",
    'Yes. Several of the strongest non-dilutive programs are designed for pre-seed and early founders, especially if the narrative and timing are right.',
  ],
  [
    'What format do I get?',
    'You get digital delivery tied to your FoundersNest checkout, plus the platform layer if you continue into FoundersNest Funded.',
  ],
  [
    'How is this different from searching manually?',
    'Manual search gives you noise. This gives you a curated shortlist, the application system, and the bridge into the live FoundersNest engine.',
  ],
  [
    'Does the playbook get updated?',
    'Yes. FoundersNest Funded is the live updating layer. The standalone purchase is the immediate system. The product line is designed so you can move between both.',
  ],
] as const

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

const SEO_TITLE = 'Startup Grants Playbook & Funding Templates | FoundersNest'
const SEO_DESCRIPTION =
  'Get the FoundersNest startup grants playbook with 80+ active grants, 10 grant application templates, and a non-dilutive funding system built to help founders raise up to $500K.'

const SEO_KEYWORDS = [
  'FoundersNest playbooks',
  'startup grants playbook',
  'startup funding playbook',
  'grant application templates',
  'grant templates for startups',
  'non-dilutive funding',
  'non-dilutive funding playbook',
  'non-dilutive capital for startups',
  'startup grants 2026',
  'accelerator application templates',
  'founder funding strategy',
  'how to raise startup funding without equity',
  'grant funding playbook',
]

const collectionPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'Startup Grants Playbook & Funding Templates | FoundersNest',
  description: SEO_DESCRIPTION,
  url: brand.playbookUrl,
}

const itemListSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'FoundersNest Playbooks',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      item: {
        '@type': 'Product',
        name: FEATURED_PLAYBOOK.title,
        description:
          'The startup grants playbook and non-dilutive funding guide founders use to raise up to $500K without giving up equity.',
        url: `${brand.playbookUrl}${FEATURED_PLAYBOOK.checkoutPath}`,
        offers: {
          '@type': 'Offer',
          price: (FEATURED_PLAYBOOK.priceCents / 100).toFixed(2),
          priceCurrency: FEATURED_PLAYBOOK.currency,
          availability: 'https://schema.org/InStock',
        },
      },
    },
    {
      '@type': 'ListItem',
      position: 2,
      item: {
        '@type': 'Product',
        name: EXECUTION_SYSTEM.title,
        description:
          'A founder execution system with grant application templates, planning worksheets, and funding operations tools.',
        url: `${brand.playbookUrl}${EXECUTION_SYSTEM.checkoutPath}`,
        offers: {
          '@type': 'Offer',
          price: (EXECUTION_SYSTEM.priceCents / 100).toFixed(2),
          priceCurrency: EXECUTION_SYSTEM.currency,
          availability: 'https://schema.org/InStock',
        },
      },
    },
    {
      '@type': 'ListItem',
      position: 3,
      item: {
        '@type': 'Product',
        name: PRO_SUBSCRIPTION.title,
        description:
          'The live FoundersNest funding intelligence layer for startup grants, accelerators, and investor opportunities.',
        url: `${brand.playbookUrl}${PRO_SUBSCRIPTION.checkoutPath}`,
        offers: {
          '@type': 'Offer',
          price: (PRO_SUBSCRIPTION.priceCents / 100).toFixed(2),
          priceCurrency: PRO_SUBSCRIPTION.currency,
          availability: 'https://schema.org/InStock',
        },
      },
    },
  ],
}

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(([question, answer]) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
}

const TESTIMONIAL_MARQUEE_CSS = `
@keyframes playbooks-marquee-left {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(-50%, 0, 0); }
}

@keyframes playbooks-marquee-right {
  from { transform: translate3d(-50%, 0, 0); }
  to { transform: translate3d(0, 0, 0); }
}

@media (prefers-reduced-motion: reduce) {
  .playbooks-marquee-track {
    animation: none !important;
    transform: translate3d(0, 0, 0) !important;
  }
}
`

function buildCheckoutUrl(slug: string): string {
  return `/playbooks/checkout?product=${encodeURIComponent(slug)}`
}

function buildCheckoutReturnUrl(slug: string, extra: Record<string, string>): string {
  const pathname = '/playbooks/checkout'
  const params = new URLSearchParams({ product: slug, ...extra })
  return `${window.location.origin}${pathname}?${params.toString()}`
}

function scrollToSection(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function TemplatePreview({ num }: { num: number }) {
  const barPurple = '#c4b5fd'
  const barDark = '#7c3aed'
  const navy = '#1e1a3a'

  if (num === 1) {
    const rows = [
      { label: 'MRR/ARR', w: 110 }, { label: 'MAU', w: 75 },
      { label: 'CAC', w: 90 },      { label: 'LTV', w: 130 },
      { label: 'Churn', w: 58 },    { label: 'Growth', w: 100 },
    ]
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        {rows.map(({ label, w }, i) => (
          <g key={label} transform={`translate(0,${i * 17})`}>
            <text x="8" y="13" fontSize="8" fill="#7c6fa0" fontFamily="ui-monospace,monospace">{label}</text>
            <rect x="72" y="4" width={w} height="9" rx="2" fill={barPurple} opacity="0.7" />
          </g>
        ))}
      </svg>
    )
  }

  if (num === 2) {
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        {[{ q: 'Q1', active: true }, { q: 'Q2', active: false }, { q: 'Q3', active: false }, { q: 'Q4', active: false }].map(({ q, active }, ci) => {
          const x = 8 + ci * 56
          return (
            <g key={q}>
              <rect x={x} y="4" width="48" height="16" rx="3" fill={active ? barDark : '#d1c4f8'} />
              <text x={x + 24} y="15" fontSize="8" textAnchor="middle" fill={active ? '#fff' : '#7c6fa0'} fontWeight="700">{q}</text>
              {[0, 1, 2, 3, 4].map((ri) => (
                <rect key={ri} x={x + 2} y={24 + ri * 16} width="44" height="11" rx="2" fill={active ? '#a78bfa' : '#ddd6fe'} opacity={active ? 0.75 : 0.5} />
              ))}
            </g>
          )
        })}
      </svg>
    )
  }

  if (num === 3) {
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        <rect x="8" y="4" width="108" height="18" rx="4" fill={navy} />
        <text x="62" y="16" fontSize="7.5" textAnchor="middle" fill="#fff" fontWeight="700" letterSpacing="0.5">LEADING</text>
        <rect x="122" y="4" width="108" height="18" rx="4" fill="#d1c4f8" />
        <text x="176" y="16" fontSize="7.5" textAnchor="middle" fill="#7c6fa0" fontWeight="700" letterSpacing="0.5">LAGGING</text>
        {[28, 46, 64, 82, 100].map((y, i) => (
          <g key={y}>
            <rect x="8" y={y} width={65 + i * 12} height="10" rx="2" fill={barPurple} opacity="0.7" />
            <rect x="130" y={y} width={45 + i * 9} height="10" rx="2" fill="#e9d5ff" opacity="0.5" />
          </g>
        ))}
      </svg>
    )
  }

  if (num === 4) {
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        {[72, 88, 60, 80, 68, 52].map((w, i) => (
          <g key={i} transform={`translate(0,${i * 17})`}>
            <circle cx="14" cy="10" r="7" fill="#22c55e" />
            <text x="14" y="13.5" fontSize="7" textAnchor="middle" fill="#fff" fontWeight="700">✓</text>
            <rect x="28" y="5" width={w} height="9" rx="2" fill={barPurple} opacity="0.6" />
            <rect x={w + 34} y="5" width={36} height="9" rx="2" fill="#e9d5ff" opacity="0.35" />
          </g>
        ))}
      </svg>
    )
  }

  if (num === 5) {
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        {[150, 135, 170, 120, 158].map((w, i) => (
          <rect key={i} x="8" y={6 + i * 20} width={Math.min(w, 155)} height="11" rx="2" fill={barPurple} opacity="0.55" />
        ))}
        {[0, 1, 2, 3, 4].map((ri) =>
          [0, 1, 2, 3].map((ci) => (
            <rect key={`${ri}-${ci}`} x={178 + ci * 14} y={6 + ri * 20} width="10" height="10" rx="2" fill="#8b5cf6" opacity={0.15 + ci * 0.18} />
          ))
        )}
      </svg>
    )
  }

  if (num === 6) {
    const rows = ['Proprietary tech', 'Exclusive data', 'Domain expertise', 'Customer access', 'Research partner', 'Regulatory IP', 'Network moat']
    const swatches = ['#8b5cf6', '#6d28d9', '#a78bfa', '#7c3aed', '#c4b5fd', '#5b21b6', '#ddd6fe']
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        {rows.map((label, i) => (
          <g key={label} transform={`translate(0,${i * 14.5})`}>
            <text x="8" y="11" fontSize="7" fill="#7c6fa0">{label}</text>
            <rect x="168" y="2" width="14" height="10" rx="2" fill={swatches[i]} opacity="0.85" />
            <rect x="186" y="2" width="14" height="10" rx="2" fill={swatches[(i + 2) % 7]} opacity="0.55" />
            <rect x="204" y="2" width="14" height="10" rx="2" fill={barPurple} opacity="0.35" />
          </g>
        ))}
      </svg>
    )
  }

  if (num === 7) {
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        <rect x="8" y="4" width="224" height="20" rx="4" fill={navy} opacity="0.85" />
        <rect x="16" y="9" width="76" height="8" rx="2" fill="#fff" opacity="0.3" />
        <rect x="152" y="9" width="60" height="8" rx="2" fill="#fff" opacity="0.2" />
        {[32, 50, 68, 86].map((y) => (
          <g key={y}>
            <rect x="8" y={y} width="96" height="12" rx="2" fill={barPurple} opacity="0.5" />
            <rect x="112" y={y} width="120" height="12" rx="2" fill="#e9d5ff" opacity="0.4" />
          </g>
        ))}
        <rect x="8" y="104" width="224" height="8" rx="2" fill={barPurple} opacity="0.25" />
      </svg>
    )
  }

  if (num === 8) {
    const vals = [
      { l: 'I', label: 'Impact',       c: '#8b5cf6' },
      { l: 'T', label: 'Transparency', c: '#3b82f6' },
      { l: 'C', label: 'Courage',      c: '#f59e0b' },
      { l: 'S', label: 'Speed',        c: '#ef4444' },
      { l: 'A', label: 'Access',       c: '#10b981' },
    ]
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        {vals.map(({ l, label, c }, i) => {
          const x = 22 + i * 43
          return (
            <g key={l}>
              <circle cx={x} cy="32" r="18" fill={c} opacity="0.15" stroke={c} strokeWidth="1.5" />
              <text x={x} y="36.5" fontSize="11" textAnchor="middle" fill={c} fontWeight="700">{l}</text>
              <text x={x} y="62" fontSize="6" textAnchor="middle" fill="#7c6fa0">{label.slice(0, 6)}</text>
            </g>
          )
        })}
        <rect x="8" y="74" width="224" height="9" rx="4.5" fill="#e9d5ff" />
        <rect x="8" y="74" width="158" height="9" rx="4.5" fill="#8b5cf6" opacity="0.65" />
        <rect x="8" y="90" width="178" height="8" rx="2" fill={barPurple} opacity="0.45" />
        <rect x="8" y="102" width="140" height="8" rx="2" fill="#e9d5ff" opacity="0.4" />
      </svg>
    )
  }

  if (num === 9) {
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        <rect x="8"   y="4" width="68" height="42" rx="5" fill="#7c3aed" />
        <text x="42"  y="24" fontSize="17" textAnchor="middle" fill="#fff" fontWeight="700">12</text>
        <text x="42"  y="37" fontSize="6"  textAnchor="middle" fill="rgba(255,255,255,0.65)" fontWeight="600" letterSpacing="0.4">SUBMITTED</text>
        <rect x="84"  y="4" width="68" height="42" rx="5" fill={navy} />
        <text x="118" y="24" fontSize="17" textAnchor="middle" fill="#fff" fontWeight="700">3</text>
        <text x="118" y="37" fontSize="6"  textAnchor="middle" fill="rgba(255,255,255,0.65)" fontWeight="600" letterSpacing="0.4">WON</text>
        <rect x="160" y="4" width="72" height="42" rx="5" fill="#16a34a" />
        <text x="196" y="22" fontSize="13" textAnchor="middle" fill="#fff" fontWeight="700">$225K</text>
        <text x="196" y="37" fontSize="6"  textAnchor="middle" fill="rgba(255,255,255,0.65)" fontWeight="600" letterSpacing="0.4">RAISED</text>
        {[54, 68, 82, 96].map((y, i) => (
          <rect key={y} x="8" y={y} width={200 - i * 22} height="10" rx="2" fill={barPurple} opacity="0.5" />
        ))}
      </svg>
    )
  }

  if (num === 10) {
    const bars = [
      { lbl: 'Outs', h: 50 }, { lbl: 'Inbo', h: 34 }, { lbl: 'Refe', h: 66 },
      { lbl: 'Part', h: 24 }, { lbl: 'Paid', h: 46 }, { lbl: 'Even', h: 20 }, { lbl: 'PLG', h: 80 },
    ]
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full">
        <text x="8" y="11" fontSize="7" fill="#9ca3af">Channel performance · current quarter</text>
        {bars.map(({ lbl, h }, i) => {
          const x = 6 + i * 32
          return (
            <g key={lbl}>
              <rect x={x} y={92 - h} width="24" height={h} rx="3" fill={barDark} opacity={0.35 + i * 0.08} />
              <text x={x + 12} y="106" fontSize="6" textAnchor="middle" fill="#9ca3af">{lbl}</text>
            </g>
          )
        })}
      </svg>
    )
  }

  return null
}

function SectionTag({ children }: { children: string }) {
  return (
    <div
      className="mb-4 inline-flex rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em]"
      style={{
        border: `1px solid ${PALETTE.purpleBorder}`,
        background: `linear-gradient(135deg, ${PALETTE.purpleSoft}, ${PALETTE.goldSoft})`,
        color: PALETTE.purple,
      }}
    >
      {children}
    </div>
  )
}

function TestimonialCard({
  item,
  ariaHidden = false,
}: {
  item: SiteTestimonial
  ariaHidden?: boolean
}) {
  return (
    <article
      aria-hidden={ariaHidden}
      className="min-w-[300px] max-w-[300px] rounded-[24px] border bg-white/95 p-6 backdrop-blur sm:min-w-[360px] sm:max-w-[360px] lg:min-w-[390px] lg:max-w-[390px]"
      style={{
        borderColor: PALETTE.purpleBorder,
        boxShadow: '0 18px 42px rgba(52,16,95,0.08)',
      }}
    >
      <div className="mb-4 flex gap-0.5 text-amber-500">
        {[...Array(5)].map((_, index) => (
          <Star key={index} size={14} fill="currentColor" />
        ))}
      </div>
      <p className="text-[14px] italic leading-7 text-[#564f71] sm:text-[15px]">“{item.quote}”</p>
      <div className="mt-5 flex items-center gap-3">
        <img
          src={item.avatar}
          alt={item.name}
          loading="lazy"
          className="h-11 w-11 rounded-full border-2 object-cover"
          style={{ borderColor: PALETTE.purpleBorder }}
        />
        <div>
          <div className="text-[14px] font-bold text-[#0f0a1e]">{item.name}</div>
          <div className="text-[12px] text-[#9990b0]">{item.title}</div>
        </div>
      </div>
    </article>
  )
}

export default function PlaybooksStorePage({ onGetStarted, onNavigate }: PlaybooksStorePageProps) {
  const [modalProduct, setModalProduct] = useState<CheckoutProduct | null>(null)
  const [openFaq, setOpenFaq] = useState(0)

  useEffect(() => {
    track('view_playbook_page', { page: 'reference_rebuild' })

    const fontId = 'playbooks-google-fonts'
    if (!document.getElementById(fontId)) {
      const link = document.createElement('link')
      link.id = fontId
      link.rel = 'stylesheet'
      link.href =
        'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap'
      document.head.appendChild(link)
    }
  }, [])

  const modalSuccessUrl = useMemo(() => {
    if (!modalProduct) return ''
    return buildCheckoutReturnUrl(modalProduct.slug, {
      checkout: 'success',
      session_id: '{CHECKOUT_SESSION_ID}',
    })
  }, [modalProduct])

  const modalCancelUrl = useMemo(() => {
    if (!modalProduct) return ''
    return buildCheckoutReturnUrl(modalProduct.slug, { checkout: 'cancelled' })
  }, [modalProduct])

  const testimonialRows = useMemo(() => {
    const midpoint = Math.ceil(PLAYBOOK_TESTIMONIALS.length / 2)
    return [
      PLAYBOOK_TESTIMONIALS.slice(0, midpoint),
      PLAYBOOK_TESTIMONIALS.slice(midpoint),
    ].filter((row) => row.length > 0)
  }, [])

  const openCheckout = (product: PlaybookProduct) => {
    track('click_checkout', { product: product.slug, source: 'playbook_page' })
    if (product.billingType === 'one_time') {
      setModalProduct(product)
      return
    }
    onNavigate(buildCheckoutUrl(product.slug))
  }

  const pricingCards = [
    {
      name: FEATURED_PLAYBOOK.title,
      description: 'The core founder funding system.',
      price: FEATURED_PLAYBOOK.priceLabel,
      compareAt: '$49',
      period: 'One-time · instant access',
      features: [
        ['Founder Funding Playbook 2026', true],
        ['Template pack included', true],
        ['Grant shortlist and strategy', true],
        ['Live AI matching in Telegram', false],
        ['Continuous daily founder brief', false],
      ] as const,
      cta: `Get the playbook — ${FEATURED_PLAYBOOK.priceLabel}`,
      featured: false,
      action: () => openCheckout(FEATURED_PLAYBOOK),
    },
    {
      name: EXECUTION_SYSTEM.title,
      description: 'The fuller execution and templates layer.',
      price: EXECUTION_SYSTEM.priceLabel,
      compareAt: '$79',
      period: 'One-time · best value',
      features: [
        ['Everything in the flagship playbook', true],
        ['Expanded template and execution bundle', true],
        ['Funding math and checklist system', true],
        ['Live AI matching in Telegram', false],
        ['Continuous daily founder brief', false],
      ] as const,
      cta: `Get the bundle — ${EXECUTION_SYSTEM.priceLabel}`,
      featured: true,
      action: () => openCheckout(EXECUTION_SYSTEM),
    },
    {
      name: PRO_SUBSCRIPTION.title,
      description: 'The live FoundersNest intelligence layer.',
      price: '$99.99',
      compareAt: undefined,
      period: 'Monthly · cancel anytime',
      features: [
        ['Everything in the playbook bundle', true],
        ['AI matching in FounderOS', true],
        ['Daily brief and deadline nudges', true],
        ['Application drafting in-platform', true],
        ['Live funding intelligence layer', true],
      ] as const,
      cta: 'Start FoundersNest Funded',
      featured: false,
      action: () => openCheckout(PRO_SUBSCRIPTION),
    },
  ]

  return (
    <>
      <SeoHead
        title={SEO_TITLE}
        description={SEO_DESCRIPTION}
        path="/playbooks"
        canonicalUrl={brand.playbookUrl}
        keywords={SEO_KEYWORDS}
        image={`https://${brand.domain}${brand.socialImagePath}`}
        schema={[collectionPageSchema, itemListSchema, faqSchema]}
      />

      <div className="min-h-screen bg-white font-['Inter',system-ui,sans-serif] text-[#0f0a1e]">
        <div
          className="flex flex-wrap items-center justify-center gap-2 px-6 py-2.5 text-center text-xs font-semibold text-white sm:text-sm"
          style={{ background: `linear-gradient(90deg, ${PALETTE.purpleDark} 0%, ${PALETTE.purple} 58%, ${PALETTE.goldDark} 100%)` }}
        >
          <span>Live at SXSW 2026</span>
          <span className="rounded bg-white/20 px-2 py-0.5 font-mono text-[11px]">SXSW2026</span>
          <span>Use the code at checkout for 40% off</span>
        </div>

        <div className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur" style={{ borderColor: PALETTE.purpleBorder }}>
          <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-6 px-5 py-4">
            <button
              type="button"
              className="flex items-center gap-3"
              onClick={() => onNavigate('/playbooks')}
            >
              <img src={brand.marketingLogoPath} alt="FoundersNest" className="h-10 w-10 object-contain" />
              <div className="text-left">
                <div className="font-['Space_Grotesk',Inter,sans-serif] text-base font-bold tracking-[-0.02em]">FoundersNest</div>
                <div className="text-[11px] text-[#7c7694]">Playbooks</div>
              </div>
            </button>

            <div className="hidden items-center gap-7 text-sm text-[#5f5879] md:flex">
              <button type="button" onClick={() => scrollToSection('products')} className="border-0 bg-transparent p-0 transition-colors hover:text-[#34105f]">Products</button>
              <button type="button" onClick={() => scrollToSection('templates')} className="border-0 bg-transparent p-0 transition-colors hover:text-[#34105f]">Templates</button>
              <button type="button" onClick={() => scrollToSection('grants')} className="border-0 bg-transparent p-0 transition-colors hover:text-[#34105f]">Startup Grants</button>
              <button type="button" onClick={() => scrollToSection('pricing')} className="border-0 bg-transparent p-0 transition-colors hover:text-[#34105f]">Pricing</button>
              <button type="button" onClick={() => onNavigate('/playbooks')} className="border-0 bg-transparent p-0 transition-colors hover:text-[#34105f]">Store home</button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('templates')}
                className="hidden rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[#f6f0ff] sm:block"
                style={{ borderColor: PALETTE.purpleBorder, color: PALETTE.purple }}
              >
                Templates
              </button>
              <button
                onClick={() => openCheckout(FEATURED_PLAYBOOK)}
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)` }}
              >
                Get the Playbook →
              </button>
            </div>
          </div>
        </div>

        <section
          className="relative overflow-hidden px-5 pt-16 sm:pt-24"
          style={{ background: `linear-gradient(135deg, ${PALETTE.purpleSoft} 0%, #ffffff 60%, ${PALETTE.goldSoft} 100%)` }}
        >
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at top, rgba(52,16,95,0.14), transparent 44%)' }} />
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(52,16,95,0.06) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
          <div className="relative mx-auto grid max-w-[1320px] gap-14 lg:grid-cols-[minmax(0,1fr)_560px] xl:grid-cols-[minmax(0,1fr)_620px]">
            <div>
              <div
                className="mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em]"
                style={{ border: `1px solid ${PALETTE.purpleBorder}`, background: `linear-gradient(135deg, ${PALETTE.purpleSoft}, ${PALETTE.goldSoft})`, color: PALETTE.purple }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: PALETTE.gold }} />
                2026 Edition · Updated quarterly
              </div>

              <h1 className="font-['Space_Grotesk',Inter,sans-serif] text-[42px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[58px]">
                Find Startup Grants.
                <br />
                <span
                  className="bg-clip-text text-transparent"
                  style={{ backgroundImage: `linear-gradient(90deg, ${PALETTE.purple} 0%, ${PALETTE.gold} 100%)` }}
                >
                  Raise $500K Without a VC.
                </span>
              </h1>

              <p className="mt-6 max-w-[560px] text-lg leading-8" style={{ color: PALETTE.muted }}>
                The startup grants playbook for non-dilutive funding - 80+ active grants, 10 grant application templates, and the funding strategy founders use in 2026 to raise up to $500K without giving up equity.
              </p>

              <div className="mt-8 flex items-center gap-4">
                <div className="flex">
                  {PLAYBOOK_HERO_FOUNDERS.map((founder, index) => (
                    <div
                      key={founder.name}
                      title={founder.name}
                      className={`-ml-2 flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white shadow-sm ${index === 0 ? 'ml-0' : ''}`}
                    >
                      <img
                        src={founder.avatar}
                        alt={founder.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-sm" style={{ color: PALETTE.muted }}>
                    <strong className="text-[#0f0a1e]">2,400+ founders</strong> already using FoundersNest
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-[12px] tracking-wide" style={{ color: PALETTE.gold }}>
                    {[...Array(5)].map((_, index) => (
                      <Star key={index} size={12} fill="currentColor" />
                    ))}
                    <span className="ml-2" style={{ color: PALETTE.muted }}>4.9 from 312 reviews</span>
                  </div>
                </div>
              </div>

              <ul className="mt-8 space-y-3">
                {heroChecks.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-[15px]" style={{ color: PALETTE.muted }}>
                    <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: PALETTE.goldDark }} />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex max-w-[420px] flex-col gap-3">
                <button
                  onClick={() => openCheckout(FEATURED_PLAYBOOK)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-4 text-base font-bold text-white transition-all hover:-translate-y-0.5"
                  style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)`, boxShadow: '0 12px 30px rgba(52,16,95,0.24)' }}
                >
                  Get the Playbook + Templates — {FEATURED_PLAYBOOK.priceLabel}
                  <ArrowRight size={16} />
                </button>
                <button
                  onClick={() => openCheckout(PRO_SUBSCRIPTION)}
                  className="rounded-xl border bg-white px-6 py-4 text-[15px] font-medium transition-colors"
                  style={{ borderColor: PALETTE.purpleBorder, color: PALETTE.muted }}
                >
                  Included with FoundersNest Funded+
                </button>
              </div>

              <p className="mt-4 max-w-[420px] text-center text-xs text-[#9990b0]">
                Instant delivery · Real checkout · No subscription required
              </p>
            </div>

            <div className="relative mx-auto h-[430px] w-full max-w-[620px] sm:h-[500px] lg:h-[560px]">
              <div className="absolute bottom-0 left-3 flex origin-bottom-left [transform:perspective(1200px)_rotateY(-20deg)_rotateX(5deg)] transition-transform duration-300 hover:[transform:perspective(1200px)_rotateY(-9deg)_rotateX(2deg)_translateY(-10px)] sm:left-6 lg:left-8">
                <div className="flex h-[360px] w-[34px] items-center justify-center rounded-l sm:h-[410px] sm:w-[40px] lg:h-[470px] lg:w-[46px]" style={{ background: PALETTE.purpleDark }}>
                  <span className="[writing-mode:vertical-rl] rotate-180 text-[9px] font-bold uppercase tracking-[0.12em] text-white/60">
                    {FEATURED_PLAYBOOK.title}
                  </span>
                </div>
                <div className="relative h-[360px] w-[242px] rounded-r p-5 text-white sm:h-[410px] sm:w-[286px] sm:p-6 lg:h-[470px] lg:w-[330px]" style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.purpleDark} 72%, ${PALETTE.goldDark} 100%)` }}>
                  <div className="text-[7px] font-bold uppercase tracking-[0.15em] sm:text-[8px]" style={{ color: '#f2d28b' }}>FoundersNest · 2026 Edition</div>
                  <div className="mt-4 font-['Space_Grotesk',Inter,sans-serif] text-[26px] font-bold leading-[0.94] sm:text-[31px] lg:text-[36px]">
                    The Founder
                    <br />
                    Funding
                    <br />
                    Playbook
                  </div>
                  <div className="mt-4 max-w-[220px] text-[9px] leading-5 text-white/60 sm:max-w-[240px] sm:text-[10px] lg:max-w-[268px] lg:text-[11px]">
                    Raise faster without giving up equity.
                  </div>
                  <div className="mt-5 h-px bg-white/10" />
                  <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                    <div><div className="font-['Space_Grotesk',Inter,sans-serif] text-[16px] font-bold sm:text-[18px] lg:text-[20px]" style={{ color: '#f2d28b' }}>80+</div><div className="text-[7px] uppercase tracking-[0.08em] text-white/35 sm:text-[8px]">Grants</div></div>
                    <div><div className="font-['Space_Grotesk',Inter,sans-serif] text-[16px] font-bold sm:text-[18px] lg:text-[20px]" style={{ color: '#f2d28b' }}>40+</div><div className="text-[7px] uppercase tracking-[0.08em] text-white/35 sm:text-[8px]">Countries</div></div>
                    <div><div className="font-['Space_Grotesk',Inter,sans-serif] text-[16px] font-bold sm:text-[18px] lg:text-[20px]" style={{ color: '#f2d28b' }}>$400M</div><div className="text-[7px] uppercase tracking-[0.08em] text-white/35 sm:text-[8px]">Tracked</div></div>
                  </div>
                  <div className="absolute bottom-5 left-5 right-5 flex items-center gap-2 border-t border-white/10 pt-4 sm:bottom-6 sm:left-6 sm:right-6">
                    <div className="flex h-6 w-6 items-center justify-center rounded text-[8px] font-bold" style={{ background: PALETTE.goldDark }}>FN</div>
                    <span className="text-[8px] text-white/35 sm:text-[9px]">{brand.playbookUrl.replace('https://', '')}</span>
                  </div>
                </div>
              </div>

              <div className="absolute bottom-3 left-[220px] flex [transform:perspective(1200px)_rotateY(-16deg)_rotateX(4deg)] opacity-95 sm:bottom-4 sm:left-[300px] lg:bottom-5 lg:left-[352px]">
                <div className="h-[292px] w-[24px] rounded-l sm:h-[332px] sm:w-[28px] lg:h-[392px] lg:w-[32px]" style={{ background: '#130628' }} />
                <div className="h-[292px] w-[188px] rounded-r p-5 text-white sm:h-[332px] sm:w-[214px] lg:h-[392px] lg:w-[252px] lg:p-6" style={{ background: `linear-gradient(135deg, #43207f 0%, ${PALETTE.purpleDark} 76%, ${PALETTE.goldDark} 100%)` }}>
                  <div className="text-[7px] font-bold uppercase tracking-[0.14em] sm:text-[8px]" style={{ color: '#f2d28b' }}>Execution Bundle</div>
                  <div className="mt-3 font-['Space_Grotesk',Inter,sans-serif] text-[19px] font-bold leading-tight sm:text-[22px] lg:text-[26px]">
                    Templates
                    <br />
                    + Systems
                  </div>
                  <div className="mt-4 text-[8px] leading-5 text-white/55 sm:text-[9px] lg:text-[10px]">
                    Calculators · prompts
                    <br />
                    scorecards · checklists
                  </div>
                </div>
              </div>

              <div className="absolute bottom-20 left-0 rounded-xl border bg-white px-4 py-3 shadow-[0_10px_24px_rgba(52,16,95,0.10)] sm:left-2 lg:bottom-16" style={{ borderColor: PALETTE.purpleBorder }}>
                <div className="text-[12px] font-bold sm:text-[13px]">🔥 3 closing</div>
                <div className="text-[10px] text-[#9990b0] sm:text-[11px]">This week</div>
              </div>
              <div className="absolute right-0 top-7 rounded-xl border bg-white px-4 py-3 shadow-[0_10px_24px_rgba(52,16,95,0.10)] sm:right-4 sm:top-4 lg:right-2" style={{ borderColor: PALETTE.purpleBorder }}>
                <div className="text-[12px] font-bold sm:text-[13px]">⭐ 4.9 / 5</div>
                <div className="text-[10px] text-[#9990b0] sm:text-[11px]">312 reviews</div>
              </div>
              <div className="absolute bottom-48 right-0 rounded-xl border bg-white px-4 py-3 shadow-[0_10px_24px_rgba(52,16,95,0.10)] sm:right-3 sm:bottom-52 lg:bottom-56" style={{ borderColor: PALETTE.purpleBorder }}>
                <div className="text-[12px] font-bold sm:text-[13px]">⚡ Instant</div>
                <div className="text-[10px] text-[#9990b0] sm:text-[11px]">Checkout + delivery</div>
              </div>
            </div>
          </div>

          <div className="mt-12 h-14 bg-gradient-to-b from-transparent to-white" />
        </section>

        <section className="border-y bg-white px-5 py-7" style={{ borderColor: PALETTE.purpleBorder }}>
          <div className="mx-auto max-w-[1320px]">
            <div className="mb-5 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#9990b0]">
              As seen in
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
              {PRESS_LOGOS.map((logo) => (
                <div
                  key={logo.name}
                  className="inline-flex items-center justify-center opacity-65 grayscale transition-all hover:opacity-100 hover:grayscale-0"
                >
                  <img
                    src={logo.src}
                    alt={logo.name}
                    className="w-auto max-w-[200px] object-contain"
                    style={{ height: logo.height }}
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-12" style={{ background: PALETTE.purpleDark }}>
          <div className="mx-auto grid max-w-[1320px] gap-y-8 md:grid-cols-4">
            {[
              ['💰', '$400M+', 'In active grants tracked right now'],
              ['📋', '80+', 'Curated opportunities in the playbook'],
              ['🌍', '40+', 'Countries covered globally'],
              ['📄', '10', 'Templates built for applications'],
            ].map(([icon, value, label], index) => (
              <div key={value} className={`px-8 text-center ${index < 3 ? 'md:border-r md:border-white/10' : ''}`}>
                <div className="mb-2 text-[22px]">{icon}</div>
                <div className="bg-clip-text font-['Space_Grotesk',Inter,sans-serif] text-[38px] font-bold tracking-[-0.04em] text-transparent" style={{ backgroundImage: `linear-gradient(90deg, #d8b4fe 0%, ${PALETTE.gold} 100%)` }}>
                  {value}
                </div>
                <div className="mx-auto mt-1 max-w-[130px] text-[13px] leading-5 text-white/45">{label}</div>
                <div className="mx-auto mt-3 h-[3px] w-7 rounded" style={{ background: `linear-gradient(90deg, ${PALETTE.purple} 0%, ${PALETTE.gold} 100%)` }} />
              </div>
            ))}
          </div>
        </section>

        <section id="products" className="px-5 py-20" style={{ background: `linear-gradient(180deg, ${PALETTE.goldSoft} 0%, #fffaf0 38%, #ffffff 100%)` }}>
          <div className="mx-auto max-w-[1320px]">
            <SectionTag>What&apos;s available</SectionTag>
            <h2 className="font-['Space_Grotesk',Inter,sans-serif] text-[34px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[42px]">
              Everything you need to raise
              <br />
              without giving up equity.
            </h2>
            <p className="mt-3 max-w-[620px] text-[17px] leading-8" style={{ color: PALETTE.muted }}>
              Start with the startup grants playbook, add the execution bundle when you need templates,
              and move into the live intelligence layer when you want fresh startup grants, accelerators,
              and investor opportunities every day.
            </p>

            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              <article className="relative overflow-hidden rounded-[20px] border bg-white shadow-[0_16px_48px_rgba(52,16,95,0.10)]" style={{ borderColor: PALETTE.purpleBorder }}>
                <div className="absolute right-4 top-4 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white" style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)` }}>Most popular</div>
                <div className="p-7 pb-0">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl text-[22px]" style={{ background: PALETTE.goldSoft }}>📖</div>
                  <h3 className="font-['Space_Grotesk',Inter,sans-serif] text-[20px] font-bold tracking-[-0.02em]">{FEATURED_PLAYBOOK.title}</h3>
                  <p className="mt-2 text-[14px] leading-7" style={{ color: PALETTE.muted }}>
                    The startup grants playbook and funding strategy layer for startups that want non-dilutive
                    capital, better prioritisation, and a faster path to application-ready work.
                  </p>
                  <ul className="mt-5 space-y-2.5 pb-6">
                    {FEATURED_PLAYBOOK.bullets.map((item) => (
                      <li key={item} className="flex items-start gap-2 border-b pb-2 text-[13px] last:border-b-0 last:pb-0" style={{ color: PALETTE.muted, borderColor: PALETTE.purpleBorder }}>
                        <span className="mt-0.5 text-[11px] font-bold" style={{ color: PALETTE.purple }}>→</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-center justify-between gap-5 border-t px-7 py-5" style={{ borderColor: PALETTE.purpleBorder, background: `linear-gradient(180deg, #fffaf2 0%, ${PALETTE.goldSoft} 100%)` }}>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-['Space_Grotesk',Inter,sans-serif] text-[28px] font-bold tracking-[-0.03em]">{FEATURED_PLAYBOOK.priceLabel}</span>
                      <span className="text-[13px] text-[#9990b0] line-through">$49</span>
                    </div>
                    <div className="text-[11px] text-[#9990b0]">Instant startup grants system · yours forever</div>
                  </div>
                  <button className="rounded-[9px] px-5 py-3 text-[14px] font-bold text-white" style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)` }} onClick={() => openCheckout(FEATURED_PLAYBOOK)}>
                    Get it now →
                  </button>
                </div>
              </article>

              <article className="overflow-hidden rounded-[20px] border bg-white shadow-[0_16px_48px_rgba(52,16,95,0.08)]" style={{ borderColor: PALETTE.purpleBorder }}>
                <div className="p-7 pb-0">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-[22px]">🗂️</div>
                  <h3 className="font-['Space_Grotesk',Inter,sans-serif] text-[20px] font-bold tracking-[-0.02em]">{EXECUTION_SYSTEM.title}</h3>
                  <p className="mt-2 text-[14px] leading-7" style={{ color: PALETTE.muted }}>
                    The complete operator bundle for founders who want templates, calculators,
                    scorecards, and the execution layer behind a strong funding process.
                  </p>
                  <ul className="mt-5 space-y-2.5 pb-6">
                    {EXECUTION_SYSTEM.bullets.map((item) => (
                      <li key={item} className="flex items-start gap-2 border-b pb-2 text-[13px] last:border-b-0 last:pb-0" style={{ color: PALETTE.muted, borderColor: PALETTE.purpleBorder }}>
                        <span className="mt-0.5 text-[11px] font-bold" style={{ color: PALETTE.purple }}>→</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-center justify-between gap-5 border-t px-7 py-5" style={{ borderColor: PALETTE.purpleBorder, background: `linear-gradient(180deg, #fffaf2 0%, ${PALETTE.goldSoft} 100%)` }}>
                  <div>
                    <div className="font-['Space_Grotesk',Inter,sans-serif] text-[28px] font-bold tracking-[-0.03em]">{EXECUTION_SYSTEM.priceLabel}</div>
                    <div className="text-[11px] text-[#9990b0]">The fuller execution stack</div>
                  </div>
                  <button className="rounded-[9px] border-2 px-5 py-3 text-[14px] font-bold hover:bg-[#faf0d6]" style={{ borderColor: PALETTE.purple, color: PALETTE.purple }} onClick={() => openCheckout(EXECUTION_SYSTEM)}>
                    Get the bundle →
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="templates">
          <TemplateStore
            onGetExecutionBundle={() => openCheckout(EXECUTION_SYSTEM)}
            onBrowseTemplates={() => scrollToSection('individual-templates')}
          />
        </section>

        <section id="grants" className="px-5 py-20" style={{ background: '#fbf8f1' }}>
          <div className="mx-auto max-w-[1320px]">
            <SectionTag>Sample from the playbook</SectionTag>
            <h2 className="font-['Space_Grotesk',Inter,sans-serif] text-[34px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[42px]">
              3 startup grants closing this week.
              <br />
              Are you ready to apply?
            </h2>

            <div className="mt-8 overflow-hidden rounded-[20px] border bg-white shadow-[0_8px_24px_rgba(52,16,95,0.08)]" style={{ borderColor: PALETTE.purpleBorder }}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3" style={{ background: `linear-gradient(90deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)` }}>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-2 rounded-full" style={{ background: '#f2d28b' }} />
                  <div className="text-[13px] font-semibold text-white">Live deadlines — 3 startup grants closing in the next 14 days</div>
                </div>
                <div className="text-[12px] text-white/70">Last updated: March 18, 2026</div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-[760px] w-full border-collapse text-[13px]">
                  <thead>
                    <tr className="text-left text-[10px] font-bold uppercase tracking-[0.08em] text-[#9990b0]" style={{ background: `linear-gradient(180deg, ${PALETTE.purpleSoft} 0%, #f7f1e4 100%)` }}>
                      <th className="px-5 py-3">Grant / Program</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Deadline</th>
                      <th className="px-5 py-3">Country</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grants.map(([name, summary, amount, deadline, country, status, locked]) => (
                      <tr key={name} className={locked ? '[filter:blur(4px)] select-none' : 'transition-colors hover:bg-[#fffaf2]'}>
                        <td className="border-t px-5 py-3" style={{ borderColor: PALETTE.purpleBorder }}>
                          <div className="font-semibold text-[#0f0a1e]">{name}</div>
                          <div className="mt-1 text-[11px] text-[#9990b0]">{summary}</div>
                        </td>
                        <td className="border-t px-5 py-3 font-['Space_Grotesk',Inter,sans-serif] text-[14px] font-bold text-green-600" style={{ borderColor: PALETTE.purpleBorder }}>{amount}</td>
                        <td className="border-t px-5 py-3" style={{ borderColor: PALETTE.purpleBorder }}>
                          <span className={`inline-flex rounded px-2 py-1 text-[12px] font-semibold ${deadline.includes('Apr') && deadline !== 'Apr 30' ? 'bg-red-100 text-red-600' : ''}`} style={deadline.includes('Apr') && deadline !== 'Apr 30' ? undefined : { background: PALETTE.goldSoft, color: PALETTE.goldDark }}>
                            {deadline.includes('Apr') && deadline !== 'Apr 30' ? `🔥 ${deadline}` : deadline}
                          </span>
                        </td>
                        <td className="border-t px-5 py-3 text-[#564f71]" style={{ borderColor: PALETTE.purpleBorder }}>{country}</td>
                        <td className="border-t px-5 py-3" style={{ borderColor: PALETTE.purpleBorder }}>
                          <span
                            className="inline-flex rounded px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.04em]"
                            style={
                              status === 'Open'
                                ? { background: '#dcfce7', color: '#15803d' }
                                : status === 'Accepting'
                                  ? { background: PALETTE.purpleSoft, color: PALETTE.purple }
                                  : { background: PALETTE.goldSoft, color: PALETTE.goldDark }
                            }
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t px-6 py-6 text-center" style={{ borderColor: PALETTE.purpleBorder, background: `linear-gradient(180deg, #fffaf2 0%, ${PALETTE.goldSoft} 100%)` }}>
                <p className="text-[14px] font-semibold" style={{ color: PALETTE.muted }}>🔒 More grants, accelerators, and hidden opportunities sit behind the full system</p>
                <p className="mt-2 text-[13px] text-[#9990b0]">
                  The value is not just the list. It is knowing what to act on next, with the right narrative and timing.
                </p>
                <button className="mt-4 inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-[15px] font-bold text-white" style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)` }} onClick={() => openCheckout(FEATURED_PLAYBOOK)}>
                  Unlock the funding playbook — {FEATURED_PLAYBOOK.priceLabel}
                  <ArrowRight size={16} />
                </button>
                <p className="mt-3 text-[12px] text-[#9990b0]">
                  Or{' '}
                  <button type="button" className="font-semibold" style={{ color: PALETTE.purple }} onClick={() => openCheckout(PRO_SUBSCRIPTION)}>
                    join FoundersNest
                  </button>{' '}
                  and get the stack inside the platform
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden bg-white px-5 py-20">
          <style>{TESTIMONIAL_MARQUEE_CSS}</style>
          <div className="mx-auto max-w-[1320px]">
            <SectionTag>What founders say</SectionTag>
            <h2 className="font-['Space_Grotesk',Inter,sans-serif] text-[34px] font-bold tracking-[-0.03em] sm:text-[42px]">Real outcomes. Real founders.</h2>
            <p className="mt-3 max-w-[760px] text-[17px] leading-8" style={{ color: PALETTE.muted }}>
              More founders are using the playbook as a live operating rhythm, not a PDF they forget after purchase.
              The section now moves continuously so the proof feels as alive as the rest of the page.
            </p>
          </div>
          <div className="mt-12 space-y-5">
            {testimonialRows.map((row, rowIndex) => (
              <div
                key={`testimonial-row-${rowIndex}`}
                className="overflow-hidden"
                style={{
                  WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 10%, black 90%, transparent 100%)',
                  maskImage: 'linear-gradient(90deg, transparent 0%, black 10%, black 90%, transparent 100%)',
                }}
              >
                <div
                  className="playbooks-marquee-track flex w-max gap-5 py-1"
                  style={{
                    animation: `${rowIndex % 2 === 0 ? 'playbooks-marquee-left' : 'playbooks-marquee-right'} ${rowIndex % 2 === 0 ? 28 : 34}s linear infinite`,
                  }}
                >
                  {[0, 1].flatMap((copyIndex) =>
                    row.map((item) => (
                      <TestimonialCard
                        key={`${rowIndex}-${copyIndex}-${item.name}`}
                        item={item}
                        ariaHidden={copyIndex === 1}
                      />
                    )),
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-8 flex max-w-[1320px] items-center justify-between gap-4 text-[12px] uppercase tracking-[0.12em] text-[#9c93b4]">
            <span>8 founder reviews in motion</span>
            <span>4.9 average rating · 312 total reviews</span>
          </div>
        </section>

        <section id="pricing" className="border-t px-5 py-20" style={{ borderColor: PALETTE.purpleBorder, background: `linear-gradient(180deg, ${PALETTE.purpleSoft} 0%, #fff5df 100%)` }}>
          <div className="mx-auto max-w-[1000px] text-center">
            <SectionTag>Simple pricing</SectionTag>
            <h2 className="font-['Space_Grotesk',Inter,sans-serif] text-[34px] font-bold tracking-[-0.03em] sm:text-[42px]">One startup grants system. Multiple paths in.</h2>
            <p className="mt-3 text-[17px]" style={{ color: PALETTE.muted }}>
              Buy the startup grants playbook now, move into the execution bundle, or go straight into the live FoundersNest layer.
            </p>

            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {pricingCards.map((card) => (
                <article
                  key={card.name}
                  className="relative rounded-[20px] border bg-white p-7 text-left transition-all hover:-translate-y-0.5"
                  style={{
                    borderColor: card.featured ? PALETTE.purple : PALETTE.purpleBorder,
                    boxShadow: card.featured ? `0 0 0 2px ${PALETTE.purple}, 0 12px 32px rgba(52,16,95,0.12)` : '0 12px 32px rgba(52,16,95,0.08)',
                  }}
                >
                  {card.featured ? <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-4 py-1 text-[10px] font-bold uppercase tracking-[0.05em] text-white" style={{ background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)` }}>Best value</div> : null}
                  <div className="font-['Space_Grotesk',Inter,sans-serif] text-[16px] font-bold">{card.name}</div>
                  <div className="mt-1 text-[13px] leading-6 text-[#9990b0]">{card.description}</div>
                  <div className="mt-5 font-['Space_Grotesk',Inter,sans-serif] text-[36px] font-bold tracking-[-0.04em]">
                    {card.price}
                    {card.compareAt ? <span className="ml-2 text-[16px] font-normal text-[#9990b0] line-through">{card.compareAt}</span> : null}
                  </div>
                  <div className="mt-1 text-[12px] text-[#9990b0]">{card.period}</div>
                  <ul className="mt-5 space-y-2.5">
                    {card.features.map(([label, included]) => (
                      <li key={label} className={`flex items-start gap-2 border-b pb-2 text-[13px] ${included ? 'text-[#564f71]' : 'text-[#9990b0]'}`} style={{ borderColor: PALETTE.purpleBorder }}>
                        <span className="mt-0.5 text-[12px] font-bold" style={included ? { color: '#16a34a' } : { color: '#c8b6e8' }}>{included ? '✓' : '–'}</span>
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-[14px] font-bold"
                    style={
                      card.featured
                        ? { background: `linear-gradient(135deg, ${PALETTE.purple} 0%, ${PALETTE.goldDark} 100%)`, color: '#fff' }
                        : { border: `2px solid ${PALETTE.purple}`, color: PALETTE.purple, background: '#fff' }
                    }
                    onClick={card.action}
                  >
                    {card.cta}
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white px-5 py-20">
          <div className="mx-auto max-w-[760px] text-center">
            <SectionTag>Questions</SectionTag>
            <h2 className="font-['Space_Grotesk',Inter,sans-serif] text-[34px] font-bold tracking-[-0.03em] sm:text-[42px]">Everything you need to know.</h2>

            <div className="mt-10 text-left">
              {faqs.map(([question, answer], index) => {
                const open = openFaq === index
                return (
                  <div key={question} className="border-b" style={{ borderColor: PALETTE.purpleBorder }}>
                    <button
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-[15px] font-semibold text-[#0f0a1e]"
                      style={{ color: open ? PALETTE.purple : '#0f0a1e' }}
                      onClick={() => setOpenFaq(open ? -1 : index)}
                    >
                      <span>{question}</span>
                      <span
                        className={`flex h-[26px] w-[26px] items-center justify-center rounded-md border transition-all ${open ? 'rotate-180 text-white' : 'text-[#9990b0]'}`}
                        style={{
                          borderColor: open ? PALETTE.purple : PALETTE.purpleBorder,
                          background: open ? PALETTE.purple : `linear-gradient(180deg, ${PALETTE.purpleSoft} 0%, #f7f1e4 100%)`,
                        }}
                      >
                        <ChevronDown size={16} />
                      </span>
                    </button>
                    <div className={`overflow-hidden text-[14px] leading-7 text-[#564f71] transition-all ${open ? 'max-h-[320px] pb-5' : 'max-h-0'}`}>
                      {answer}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── TEMPLATE UPSELL ROW ── */}
        <section id="individual-templates" className="border-t px-5 py-14" style={{ borderColor: PALETTE.purpleBorder, background: `linear-gradient(180deg, ${PALETTE.purpleSoft} 0%, #ffffff 100%)` }}>
          <div className="mx-auto max-w-[1320px]">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <SectionTag>Individual templates</SectionTag>
                <h2 className="font-['Space_Grotesk',Inter,sans-serif] text-[28px] font-bold tracking-[-0.03em] sm:text-[34px]">
                  Need just one template?
                  <br />
                  Start here.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('templates')}
                className="rounded-xl border-2 px-5 py-2.5 text-[13px] font-bold transition-colors hover:bg-[#f5f0ff]"
                style={{ borderColor: PALETTE.purple, color: PALETTE.purple }}
              >
                Browse template section →
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { num: 1,  name: 'KPI Tracker',        category: 'Pipeline Framework',  tag: '✓ Included' },
                { num: 2,  name: 'Strategic Roadmap',   category: 'Grant Applications',  tag: '✓ Included' },
                { num: 4,  name: 'Compliance Checklist',category: 'Grant Compliance',    tag: '✓ Included' },
                { num: 10, name: 'Growth Map',          category: 'Accelerators',        tag: '⭐ Funded'  },
              ].map((t) => (
                <div
                  key={t.num}
                  className="overflow-hidden rounded-xl border bg-white transition-all hover:-translate-y-0.5"
                  style={{ borderColor: PALETTE.purpleBorder, boxShadow: '0 4px 16px rgba(52,16,95,0.07)' }}
                >
                  <div className="px-3 py-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em]" style={{ background: '#1e1a3a', color: 'rgba(255,255,255,0.45)' }}>
                    FN · TEMPLATE {String(t.num).padStart(2, '0')}
                  </div>
                  <div className="flex h-[100px] items-center justify-center p-2" style={{ background: '#f0ebff' }}>
                    <TemplatePreview num={t.num} />
                  </div>
                  <div className="p-3">
                    <p className="text-[11px] font-bold leading-snug text-[#0f0a1e]">{t.name}</p>
                    <p className="mt-1 text-[10px] text-[#9990b0]">{t.category}</p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-[10px] font-bold" style={{ color: t.tag.includes('Funded') ? PALETTE.gold : '#15803d' }}>{t.tag}</span>
                      <button
                        className="rounded-lg px-3 py-1.5 text-[10px] font-bold text-white"
                        style={{ background: PALETTE.purple }}
                        onClick={() => openCheckout(EXECUTION_SYSTEM)}
                      >
                        $9.99
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          className="relative overflow-hidden px-5 py-24 text-center"
          style={{ background: `linear-gradient(135deg, ${PALETTE.purpleDark} 0%, ${PALETTE.purple} 52%, ${PALETTE.goldDark} 100%)` }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:28px_28px]" />
          <div className="relative mx-auto max-w-[700px]">
            <h2 className="font-['Space_Grotesk',Inter,sans-serif] text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-white sm:text-[52px]">
              Stop searching for startup grants.
              <br />
              Start applying.
            </h2>
            <p className="mt-4 text-[18px] leading-8 text-white/75">
              The startup grants playbook, the execution templates behind it, and the live FoundersNest layer when you are ready for daily funding intelligence.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <button className="rounded-xl bg-white px-8 py-4 text-[16px] font-bold" style={{ color: PALETTE.purple }} onClick={() => openCheckout(FEATURED_PLAYBOOK)}>
                Get the bundle — {FEATURED_PLAYBOOK.priceLabel}
              </button>
              <button className="rounded-xl border border-white/35 px-8 py-4 text-[15px] font-medium text-white hover:bg-white/10" onClick={() => openCheckout(PRO_SUBSCRIPTION)}>
                Included with FoundersNest Funded+
              </button>
            </div>
            <p className="mt-5 text-[12px] text-white/40">{brand.playbookUrl.replace('https://', '')} · Instant access · FoundersNest checkout</p>
          </div>
        </section>

        <footer className="bg-[#0f0a1e] px-5 py-12">
          <div className="mx-auto grid max-w-[1320px] gap-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
            <div>
              <div className="mb-3 flex items-center gap-3">
                <img src={brand.marketingLogoPath} alt="FoundersNest" className="h-[34px] w-[34px] object-contain" />
                <span className="font-['Space_Grotesk',Inter,sans-serif] text-[16px] font-bold text-white">FoundersNest Playbooks</span>
              </div>
              <p className="text-[13px] leading-6 text-white/35">
                The complete founder funding system. Raise better capital, write stronger applications, and move into live intelligence when you are ready.
              </p>
            </div>

            <div>
              <div className="mb-4 text-[12px] font-bold uppercase tracking-[0.07em] text-white/40">Products</div>
              <div className="space-y-2 text-[13px] text-white/50">
                <div><button type="button" onClick={() => scrollToSection('products')} className="border-0 bg-transparent p-0 hover:text-white">Playbooks</button></div>
                <div><button type="button" onClick={() => scrollToSection('templates')} className="border-0 bg-transparent p-0 hover:text-white">Templates</button></div>
                <div><button type="button" onClick={() => scrollToSection('grants')} className="border-0 bg-transparent p-0 hover:text-white">Grants</button></div>
                <div><button type="button" onClick={() => scrollToSection('pricing')} className="border-0 bg-transparent p-0 hover:text-white">Pricing</button></div>
              </div>
            </div>

            <div>
              <div className="mb-4 text-[12px] font-bold uppercase tracking-[0.07em] text-white/40">Resources</div>
              <div className="space-y-2 text-[13px] text-white/50">
                <div><button type="button" onClick={() => onNavigate('/playbooks')} className="border-0 bg-transparent p-0 hover:text-white">Store Home</button></div>
                <div><button type="button" onClick={() => onNavigate('/help')} className="border-0 bg-transparent p-0 hover:text-white">Help Center</button></div>
                <div><button type="button" onClick={() => onNavigate('/contact')} className="border-0 bg-transparent p-0 hover:text-white">Contact Us</button></div>
                <div><button type="button" onClick={() => onNavigate('/legal')} className="border-0 bg-transparent p-0 hover:text-white">Legal Hub</button></div>
              </div>
            </div>

            <div>
              <div className="mb-4 text-[12px] font-bold uppercase tracking-[0.07em] text-white/40">Company</div>
              <div className="space-y-2 text-[13px] text-white/50">
                <div><button type="button" onClick={() => onNavigate('/playbooks')} className="border-0 bg-transparent p-0 hover:text-white">Playbooks</button></div>
                <div><button type="button" onClick={() => onNavigate('/help')} className="border-0 bg-transparent p-0 hover:text-white">Help Center</button></div>
                <div><button type="button" onClick={() => onNavigate('/contact')} className="border-0 bg-transparent p-0 hover:text-white">Contact Us</button></div>
                <div><button type="button" onClick={() => onNavigate('/legal')} className="border-0 bg-transparent p-0 hover:text-white">Legal Hub</button></div>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-8 max-w-[1320px] border-t border-white/10 pt-5">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-white/60">
                Looking for templates?{' '}
                <button type="button" onClick={() => scrollToSection('templates')} className="border-0 bg-transparent p-0 font-semibold text-white underline underline-offset-2 hover:text-white/80">
                  Jump to the templates section →
                </button>
              </p>
              <button
                type="button"
                onClick={() => scrollToSection('templates')}
                className="rounded-lg border border-white/25 px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/10"
              >
                Templates
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-white/25">
              <p>© 2026 FoundersNest · {brand.playbookUrl.replace('https://', '')}</p>
              <p>Built for founders who want to grow without giving away their company.</p>
            </div>
          </div>
        </footer>
      </div>

      {modalProduct ? (
        <PreCheckoutModal
          isOpen={Boolean(modalProduct)}
          product={modalProduct}
          onClose={() => setModalProduct(null)}
          buildSuccessUrl={() => modalSuccessUrl}
          buildCancelUrl={() => modalCancelUrl}
        />
      ) : null}
    </>
  )
}
