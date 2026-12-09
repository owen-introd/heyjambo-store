import { cn } from '@/lib/utils'
import type { StoreTemplate } from '@/lib/templateStore'

type TemplateThumbnailProps = {
  template: StoreTemplate
  className?: string
}

function renderRows(template: StoreTemplate) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((row) => (
        <g key={row} transform={`translate(0, ${row * 24})`}>
          <text
            x="20"
            y="18"
            fill="#7b6f9f"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="10"
            letterSpacing="0.8"
          >
            {`0${row + 1}`}
          </text>
          <rect x="58" y="8" width={60 + row * 22} height="12" rx="6" fill="#c4b5fd" opacity="0.9" />
          <rect x="128" y="8" width={42 + row * 18} height="12" rx="6" fill="#ddd6fe" />
        </g>
      ))}
    </>
  )
}

function renderQuarterPlan() {
  return (
    <>
      {['Q1', 'Q2', 'Q3', 'Q4'].map((quarter, index) => {
        const x = 16 + index * 74
        const active = index === 0
        return (
          <g key={quarter}>
            <rect x={x} y="18" width="62" height="24" rx="10" fill={active ? '#6d28d9' : '#d8ccff'} />
            <text
              x={x + 31}
              y="33"
              fill={active ? '#ffffff' : '#6d28d9'}
              fontFamily="IBM Plex Mono, monospace"
              fontSize="10"
              fontWeight="700"
              textAnchor="middle"
            >
              {quarter}
            </text>
            {[0, 1, 2].map((step) => (
              <rect
                key={step}
                x={x + 6}
                y={54 + step * 22}
                width="50"
                height="12"
                rx="6"
                fill={active ? '#b794f4' : '#e9ddff'}
              />
            ))}
          </g>
        )
      })}
    </>
  )
}

function renderDashboard() {
  return (
    <>
      <rect x="20" y="18" width="132" height="26" rx="10" fill="#2d1458" />
      <text x="86" y="35" fill="#ffffff" fontFamily="IBM Plex Mono, monospace" fontSize="10" textAnchor="middle">
        LEADING
      </text>
      <rect x="166" y="18" width="132" height="26" rx="10" fill="#ddd6fe" />
      <text x="232" y="35" fill="#6d28d9" fontFamily="IBM Plex Mono, monospace" fontSize="10" textAnchor="middle">
        LAGGING
      </text>
      {[0, 1, 2, 3].map((row) => (
        <g key={row}>
          <rect x="20" y={58 + row * 24} width={68 + row * 20} height="12" rx="6" fill="#c4b5fd" />
          <rect x="190" y={58 + row * 24} width={44 + row * 18} height="12" rx="6" fill="#ede9fe" />
        </g>
      ))}
    </>
  )
}

function renderChecklist() {
  return (
    <>
      {[0, 1, 2, 3, 4].map((row) => (
        <g key={row}>
          <rect x="22" y={20 + row * 28} width="18" height="18" rx="5" fill={row < 3 ? '#34d399' : '#d8ccff'} />
          <path
            d={`M${28} ${28 + row * 28}l4 4 7-9`}
            fill="none"
            stroke={row < 3 ? '#ffffff' : '#8b5cf6'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
          />
          <rect x="54" y={23 + row * 28} width={112 + row * 16} height="12" rx="6" fill="#ddd6fe" />
          <rect x="176" y={23 + row * 28} width="96" height="12" rx="6" fill="#f5f3ff" />
        </g>
      ))}
    </>
  )
}

function renderStatement() {
  return (
    <>
      <rect x="22" y="18" width="274" height="28" rx="14" fill="#fff7ed" stroke="#f0c674" strokeWidth="1.2" />
      <text x="36" y="35" fill="#9a6b00" fontFamily="IBM Plex Mono, monospace" fontSize="10">
        ONLY WE CAN...
      </text>
      <path d="M30 70H290" stroke="#d9cdf9" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 5" />
      <path d="M30 94H250" stroke="#d9cdf9" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 5" />
      <path d="M30 118H276" stroke="#d9cdf9" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 5" />
      {[0, 1, 2, 3].map((value) => (
        <circle key={value} cx={54 + value * 46} cy="154" r="12" fill={value < 3 ? '#6d28d9' : '#ddd6fe'} />
      ))}
      <rect x="214" y="142" width="82" height="24" rx="12" fill="#ede9fe" />
    </>
  )
}

function renderProjectPlan() {
  return (
    <>
      <rect x="22" y="18" width="110" height="28" rx="10" fill="#6d28d9" />
      <text x="77" y="35" fill="#ffffff" fontFamily="IBM Plex Mono, monospace" fontSize="10" textAnchor="middle">
        PROJECT
      </text>
      {[0, 1, 2, 3].map((row) => (
        <g key={row}>
          <rect x="22" y={60 + row * 24} width="120" height="12" rx="6" fill="#ddd6fe" />
          <rect x="152" y={60 + row * 24} width="72" height="12" rx="6" fill="#c4b5fd" />
          <rect x="234" y={60 + row * 24} width="62" height="12" rx="6" fill="#f5efe1" />
        </g>
      ))}
      <rect x="22" y="166" width="274" height="18" rx="9" fill="#eee8ff" />
    </>
  )
}

function renderValues() {
  return (
    <>
      <circle cx="92" cy="98" r="54" fill="#ddd6fe" />
      <circle cx="152" cy="74" r="54" fill="#efe7ff" />
      <circle cx="202" cy="118" r="54" fill="#fff7ed" />
      <text x="76" y="102" fill="#5b21b6" fontFamily="IBM Plex Mono, monospace" fontSize="10">
        VALUE
      </text>
      <text x="136" y="78" fill="#5b21b6" fontFamily="IBM Plex Mono, monospace" fontSize="10">
        FIT
      </text>
      <text x="184" y="122" fill="#b8944a" fontFamily="IBM Plex Mono, monospace" fontSize="10">
        IMPACT
      </text>
      <rect x="24" y="158" width="270" height="18" rx="9" fill="#f3f0ff" />
    </>
  )
}

function renderPipeline() {
  return (
    <>
      {[0, 1, 2, 3].map((column) => {
        const x = 26 + column * 68
        return (
          <g key={column}>
            <rect x={x} y="22" width="56" height="22" rx="11" fill={column < 2 ? '#6d28d9' : '#ddd6fe'} />
            {[0, 1, 2].map((row) => (
              <rect
                key={row}
                x={x + 6}
                y={56 + row * 24}
                width="44"
                height="16"
                rx="8"
                fill={row === 0 ? '#c4b5fd' : '#f3ecff'}
              />
            ))}
          </g>
        )
      })}
    </>
  )
}

function renderGrowthMap() {
  return (
    <>
      <circle cx="58" cy="98" r="28" fill="#6d28d9" opacity="0.95" />
      <circle cx="152" cy="62" r="28" fill="#9f7aea" />
      <circle cx="234" cy="96" r="28" fill="#d4c1ff" />
      <circle cx="134" cy="146" r="28" fill="#f0dfb7" />
      <path d="M86 88L124 68" stroke="#8b5cf6" strokeWidth="4" strokeLinecap="round" />
      <path d="M176 72L208 88" stroke="#8b5cf6" strokeWidth="4" strokeLinecap="round" />
      <path d="M214 118L160 138" stroke="#c08435" strokeWidth="4" strokeLinecap="round" />
      <path d="M112 146L82 112" stroke="#8b5cf6" strokeWidth="4" strokeLinecap="round" />
    </>
  )
}

function renderShape(template: StoreTemplate) {
  switch (template.n) {
    case 1:
      return renderRows(template)
    case 2:
      return renderQuarterPlan()
    case 3:
      return renderDashboard()
    case 4:
      return renderChecklist()
    case 5:
      return renderStatement()
    case 6:
      return renderStatement()
    case 7:
      return renderProjectPlan()
    case 8:
      return renderValues()
    case 9:
      return renderPipeline()
    case 10:
      return renderGrowthMap()
    default:
      return renderRows(template)
  }
}

export default function TemplateThumbnail({ template, className }: TemplateThumbnailProps) {
  return (
    <svg
      viewBox="0 0 320 196"
      role="img"
      aria-label={`${template.name} preview`}
      className={cn('h-full w-full', className)}
    >
      <rect x="0" y="0" width="320" height="196" rx="26" fill="#f6f0ff" />
      <rect x="12" y="12" width="296" height="172" rx="22" fill="#ffffff" stroke="#d7c6ff" strokeWidth="2" />
      {renderShape(template)}
    </svg>
  )
}
