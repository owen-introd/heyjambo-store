import type { ReactNode } from 'react'
import DashboardHeader from '@/components/DashboardHeader'

type LegacyPageHeaderProps = {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
  aside?: ReactNode
  className?: string
}

type PodPageHeaderProps = {
  icon?: ReactNode
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}

export type PageHeaderProps = LegacyPageHeaderProps & PodPageHeaderProps

export default function PageHeader({
  eyebrow,
  title,
  description,
  subtitle,
  icon,
  actions,
  aside,
  className,
}: PageHeaderProps) {
  if (eyebrow || description || aside) {
    return (
      <DashboardHeader
        eyebrow={eyebrow ?? 'Workspace'}
        title={title}
        description={String(description ?? subtitle ?? '')}
        actions={actions}
        aside={aside}
        className={className}
      />
    )
  }

  return (
    <section
      className={[
        'relative overflow-hidden rounded-[18px] border border-[rgba(155,48,255,0.16)] px-6 py-6 text-white shadow-[0_18px_38px_rgba(123,0,212,0.16)]',
        className ?? '',
      ].filter(Boolean).join(' ')}
      style={{ background: 'var(--hero-gradient)' }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          backgroundImage:
            'radial-gradient(circle at 82% 20%, rgba(255,255,255,0.16) 0%, transparent 46%), radial-gradient(circle at 16% 84%, rgba(255,255,255,0.10) 0%, transparent 38%)',
        }}
      />
      <div className="relative z-[1] flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/72">
            {icon ? <span className="inline-flex items-center">{icon}</span> : null}
            <span>Workspace</span>
          </div>
          <h2 className="mt-2 text-[1.9rem] font-black tracking-[-0.04em] text-white">{title}</h2>
          {subtitle ? <p className="mt-3 text-sm leading-7 text-white/84">{subtitle}</p> : null}
        </div>
        {actions ? <div className="relative z-[1] flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </section>
  )
}
