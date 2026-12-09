import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type GridProps = HTMLAttributes<HTMLDivElement> & {
  cols?: 1 | 2 | 3 | 4 | 5
  columns?: 1 | 2 | 3 | 4
  gap?: 'xs' | 'sm' | 'md' | 'lg'
  colSpans?: string[]
}

const COLUMN_CLASS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 xl:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
  4: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4',
  5: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-5',
}

const GAP_CLASS: Record<NonNullable<GridProps['gap']>, string> = {
  xs: 'gap-2',
  sm: 'gap-3',
  md: 'gap-4',
  lg: 'gap-6',
}

export default function Grid({ className, columns = 2, cols, gap = 'md', colSpans: _colSpans, ...props }: GridProps) {
  const resolvedColumns = cols ?? columns
  return <div className={cn('grid', GAP_CLASS[gap], COLUMN_CLASS[resolvedColumns], className)} {...props} />
}
