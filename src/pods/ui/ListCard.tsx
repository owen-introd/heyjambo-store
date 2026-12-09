import type { HTMLAttributes } from 'react'
import Card from './Card'
import { cn } from '@/lib/utils'

export default function ListCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <Card className={cn('px-5 py-4', className)} {...props} />
}
