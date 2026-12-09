import type { ButtonHTMLAttributes, HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type TabsProps = HTMLAttributes<HTMLDivElement> & {
  tabs?: Array<{ key: string; label: string }>
  active?: string
  onChange?: (key: string) => void
}

export function Tabs({ className, tabs, active, onChange, children, ...props }: TabsProps) {
  if (tabs?.length) {
    return (
      <div
        className={cn(
          'inline-flex flex-wrap items-center gap-1 rounded-[16px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-1',
          className,
        )}
        {...props}
      >
        {tabs.map((tab) => (
          <TabButton
            key={tab.key}
            active={tab.key === active}
            onClick={() => onChange?.(tab.key)}
          >
            {tab.label}
          </TabButton>
        ))}
      </div>
    )
  }

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-[16px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-1',
        className,
      )}
      {...props}
    />
  )
}

type TabButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean
}

export function TabButton({ active = false, className, ...props }: TabButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
        active
          ? 'bg-[color:var(--surface)] text-[color:var(--text-dark)] shadow-sm'
          : 'text-[color:var(--text-muted)] hover:text-[color:var(--text-dark)]',
        className,
      )}
      {...props}
    />
  )
}
