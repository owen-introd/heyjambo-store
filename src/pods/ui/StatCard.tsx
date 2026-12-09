import type { ReactNode } from 'react'
import Card from './Card'
import { cn } from '@/lib/utils'

type StatCardProps = {
  label: string
  value: ReactNode
  sub?: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  actions?: ReactNode
  accentColor?: string
  compact?: boolean
  dense?: boolean
  className?: string
}

export default function StatCard({
  label,
  value,
  sub,
  hint,
  icon,
  actions,
  accentColor,
  compact = false,
  dense = false,
  className,
}: StatCardProps) {
  const resolvedHint = sub ?? hint
  const cardSpacingClass = dense ? 'px-3.5 py-2.5' : compact ? 'px-4 py-3' : 'px-5 py-4'
  const contentGapClass = dense ? 'gap-3' : 'gap-4'
  const labelClass = dense
    ? 'text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--text-muted)]'
    : 'text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]'
  const valueClass = dense
    ? 'mt-1 text-[20px] font-bold tracking-[-0.03em] text-[color:var(--text-dark)]'
    : 'mt-1 text-[22px] font-bold tracking-[-0.03em] text-[color:var(--text-dark)]'
  const hintClass = dense
    ? 'mt-0.5 text-[11px] leading-5 text-[color:var(--text-muted)]'
    : 'mt-1 text-xs text-[color:var(--text-muted)]'
  return (
    <Card
      className={cn(cardSpacingClass, className)}
      style={accentColor ? { borderColor: accentColor } : undefined}
    >
      <div className={cn('flex items-center justify-between', contentGapClass)}>
        <div className="min-w-0">
          <p className={labelClass}>{label}</p>
          <div className={valueClass}>{value}</div>
          {resolvedHint ? <div className={hintClass}>{resolvedHint}</div> : null}
        </div>
        {icon ? <div className="shrink-0 text-[color:var(--text-mid)]">{icon}</div> : null}
      </div>
      {actions ? <div className={cn(dense ? 'mt-2.5 flex items-center gap-2' : 'mt-3 flex items-center gap-2')}>{actions}</div> : null}
    </Card>
  )
}
