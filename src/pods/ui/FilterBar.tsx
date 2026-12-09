import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type FilterBarProps = HTMLAttributes<HTMLDivElement> & {
  options?: readonly string[]
  active?: string
  onChange?: (value: string) => void
  pill?: boolean
  size?: 'sm' | 'md'
}

export default function FilterBar({
  className,
  options,
  active,
  onChange,
  pill = false,
  size = 'md',
  children,
  ...props
}: FilterBarProps) {
  if (!options?.length) {
    return <div className={cn('flex flex-wrap items-center gap-3', className)} {...props}>{children}</div>
  }

  const buttonClass = pill
    ? 'rounded-full border border-[color:var(--border)] bg-[color:var(--surface)]'
    : 'rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]'

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)} {...props}>
      {options.map((option) => {
        const isActive = option === active
        return (
          <button
            key={option}
            type="button"
            className={cn(
              buttonClass,
              size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
              'font-semibold transition-colors',
              isActive
                ? 'border-[color:var(--primary)] bg-[color:var(--primary-light)] text-[color:var(--primary-dark)]'
                : 'text-[color:var(--text-muted)] hover:text-[color:var(--text-dark)]',
            )}
            onClick={() => onChange?.(option)}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}
