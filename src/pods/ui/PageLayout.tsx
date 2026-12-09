import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export default function PageLayout({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('w-full min-h-0 space-y-5', className)} {...props} />
}
