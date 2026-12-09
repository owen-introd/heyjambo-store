import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type SectionProps = HTMLAttributes<HTMLElement> & {
  title?: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  compact?: boolean
}

export default function Section({
  className,
  title,
  subtitle,
  action,
  compact = false,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn(
        compact
          ? 'rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] p-3.5 shadow-sm'
          : 'rounded-[20px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm',
        className,
      )}
      {...props}
    >
      {title || subtitle || action ? (
        <div
          className={cn(
            compact
              ? 'mb-2.5 flex flex-col gap-1.5 md:flex-row md:items-start md:justify-between'
              : 'mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between',
          )}
        >
          <div className="min-w-0">
            {title ? (
              <h3
                className={cn(
                  compact
                    ? 'text-[14px] font-semibold leading-5 text-[color:var(--text-dark)]'
                    : 'text-base font-bold text-[color:var(--text-dark)]',
                )}
              >
                {title}
              </h3>
            ) : null}
            {subtitle ? (
              <p
                className={cn(
                  compact
                    ? 'mt-0.5 text-[12px] leading-[1.1rem] text-[color:var(--text-muted)]'
                    : 'mt-1 text-sm text-[color:var(--text-muted)]',
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn(compact ? 'space-y-2.5' : 'space-y-4')}>{children}</div>
    </section>
  )
}
