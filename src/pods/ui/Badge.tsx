import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  label?: ReactNode
  bg?: string
  color?: string
}

export default function Badge({ className, label, bg, color, children, style, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface2)] px-2.5 py-1 text-[11px] font-semibold text-[color:var(--text-mid)]',
        className,
      )}
      style={{ background: bg, color, ...style }}
      {...props}
    >
      {label ?? children}
    </span>
  )
}
