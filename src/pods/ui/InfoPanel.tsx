import type { HTMLAttributes, ReactNode } from 'react'
import Card from './Card'
import { cn } from '@/lib/utils'

type InfoPanelProps = HTMLAttributes<HTMLDivElement> & {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}

export default function InfoPanel({
  title,
  description,
  actions,
  className,
  children,
  ...props
}: InfoPanelProps) {
  return (
    <Card className={cn('px-5 py-4', className)} {...props}>
      <div className="flex flex-col gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[color:var(--text-dark)]">{title}</h3>
          {description ? <p className="text-sm text-[color:var(--text-muted)]">{description}</p> : null}
        </div>
        {children}
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </Card>
  )
}
