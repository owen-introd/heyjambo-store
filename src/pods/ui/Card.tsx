import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export default function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[20px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm',
        className,
      )}
      {...props}
    />
  )
}
