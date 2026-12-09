import type { ReactNode } from 'react'

export interface StepperStep {
  label: string
}

type StepperProps = {
  steps: StepperStep[]
  current: number
}

export function Stepper({ steps, current }: StepperProps) {
  return (
    <div className="mb-5 flex items-center gap-3">
      {steps.map((step, index) => {
        const position = index + 1
        const done = current > position
        const active = current === position
        return (
          <div key={step.label} className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div
                className={[
                  'grid h-8 w-8 place-items-center rounded-full border text-xs font-bold',
                  done ? 'border-[color:var(--green)] bg-[color:var(--green-bg)] text-[color:var(--green)]' : '',
                  active ? 'border-[color:var(--primary)] bg-[color:var(--primary-light)] text-[color:var(--primary-dark)]' : '',
                  !done && !active ? 'border-[color:var(--border)] bg-[color:var(--surface2)] text-[color:var(--text-muted)]' : '',
                ].join(' ')}
              >
                {done ? '✓' : position}
              </div>
              <span className={active ? 'text-sm font-semibold text-[color:var(--text-dark)]' : 'text-sm text-[color:var(--text-muted)]'}>
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 ? <div className="h-px w-8 bg-[color:var(--border)]" /> : null}
          </div>
        )
      })}
    </div>
  )
}

type MetricRowProps = {
  label: string
  value: string
  valueColor?: string
}

export function MetricRow({ label, value, valueColor }: MetricRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-[color:var(--text-muted)]">{label}</span>
      <span className="font-semibold text-[color:var(--text-dark)]" style={valueColor ? { color: valueColor } : undefined}>
        {value}
      </span>
    </div>
  )
}

type SelectableListItem = {
  id: number
  primaryText: string
  secondaryText?: string
  metaText?: string
  metaBadge?: ReactNode
  avatarLetter?: string
  avatarColor?: string
}

type SelectableListProps = {
  items: SelectableListItem[]
  selected: Set<number>
  onToggle: (id: number) => void
  onToggleAll: () => void
  allSelected: boolean
  headerLabel?: string
}

export function SelectableList({
  items,
  selected,
  onToggle,
  onToggleAll,
  allSelected,
  headerLabel = 'Items',
}: SelectableListProps) {
  return (
    <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface)]">
      <div className="flex items-center justify-between border-b border-[color:var(--border)] px-4 py-3">
        <span className="text-sm font-semibold text-[color:var(--text-dark)]">{headerLabel}</span>
        <button type="button" className="text-xs font-semibold text-[color:var(--primary)]" onClick={onToggleAll}>
          {allSelected ? 'Deselect all' : 'Select all'}
        </button>
      </div>
      <div className="divide-y divide-[color:var(--border)]">
        {items.map((item) => {
          const isSelected = selected.has(item.id)
          return (
            <button
              key={item.id}
              type="button"
              className={[
                'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
                isSelected ? 'bg-[color:var(--primary-light)]' : 'hover:bg-[color:var(--surface2)]',
              ].join(' ')}
              onClick={() => onToggle(item.id)}
            >
              <div className="grid h-5 w-5 place-items-center rounded border border-[color:var(--border)] bg-white text-[10px]">
                {isSelected ? '✓' : ''}
              </div>
              {item.avatarLetter ? (
                <div className="grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-white" style={{ background: item.avatarColor ?? 'var(--primary)' }}>
                  {item.avatarLetter}
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-[color:var(--text-dark)]">{item.primaryText}</div>
                {item.secondaryText ? <div className="text-xs text-[color:var(--text-muted)]">{item.secondaryText}</div> : null}
              </div>
              <div className="flex flex-col items-end gap-1">
                {item.metaText ? <div className="text-sm font-semibold text-[color:var(--text-dark)]">{item.metaText}</div> : null}
                {item.metaBadge}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
