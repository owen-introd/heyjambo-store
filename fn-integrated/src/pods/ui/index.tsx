// src/pods/ui/index.tsx
// Platform UI primitives. Admin uses these — never its own custom card/layout components.
// Any component previously in components/admin/ui.tsx is migrated here.

'use client'
import React from 'react'
import type { StatCardData } from '@/admin/types'

/* ── Badge ── */
export function Badge({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={`bdg ${cls}`}>{children}</span>
}

/* ── Status badge (maps semantic status → visual variant) ── */
const STATUS_MAP: Record<string, string> = {
  // generic positive
  Active: 'green', Live: 'green', Complete: 'green', Shipped: 'green', Connected: 'green',
  Paid: 'green', Healthy: 'green', Resolved: 'green', 'In stock': 'green',
  'Signed up': 'green',
  // amber / warning
  Processing: 'go', Paused: 'go', 'Low stock': 'go', 'Payout due': 'go',
  Featured: 'go', New: 'go', Onboarding: 'go', Invited: 'go', Pending: 'go',
  Invoice: 'go', Overdue: 'go', Expiring: 'go', 'Near cap': 'go',
  Scheduled: 'go', 'In progress': 'go', 'Awaiting partner': 'go', Degraded: 'go',
  Verifying: 'go', Negotiating: 'go',
  // neutral / gray
  Draft: 'gray', Disconnected: 'gray', Waitlisted: 'gray', Unused: 'gray',
  Missing: 'gray',
  // negative
  Churned: 'red', Expired: 'red', Bounced: 'red', Error: 'red',
  Refunded: 'red', Refund: 'red', Failing: 'red', 'DNS error': 'red',
  // special
  'Coming soon': 'coral',
}
export function StatusBadge({ status }: { status: string }) {
  return <Badge cls={STATUS_MAP[status] ?? 'gray'}>{status}</Badge>
}

/* ── Channel pill ── */
const CHANNEL_MAP: Record<string, string> = {
  Platform: 'sp sp-fn', Template: 'sp sp-tm', Playbook: 'sp sp-pl', Uniform: 'sp sp-ap',
}
export function ChannelPill({ channel }: { channel: string }) {
  return <span className={CHANNEL_MAP[channel] ?? 'sp sp-fn'}>{channel}</span>
}

/* ── Toggle ── */
export function Toggle({
  on, onChange, disabled = false
}: {
  on: boolean; onChange: (v: boolean) => void; disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={`tog${on ? ' on' : ''}`}
      onClick={() => !disabled && onChange(!on)}
      aria-pressed={on}
      aria-label={on ? 'Disable' : 'Enable'}
      disabled={disabled}
    />
  )
}

/* ── Stat card ── */
export function StatCard({ label, value, change, color, changeCls = '' }: StatCardData) {
  return (
    <div className={`sc ${color}`}>
      <div className="sl">{label}</div>
      <div className="sv">{value}</div>
      <div className={`sch ${changeCls}`}>{change}</div>
    </div>
  )
}

/* ── Page header ── */
export function PageHeader({
  title, sub, action
}: {
  title: string; sub?: string; action?: React.ReactNode
}) {
  return (
    <div className="ph">
      <div>
        <div className="pt">{title}</div>
        {sub && <div className="ps">{sub}</div>}
      </div>
      {action}
    </div>
  )
}

/* ── Section card ── */
export function Section({
  head, headRight, children, noPad = false
}: {
  head: string; headRight?: React.ReactNode; children: React.ReactNode; noPad?: boolean
}) {
  return (
    <div className="ss">
      <div className="ssh">
        <h3>{head}</h3>
        {headRight}
      </div>
      {noPad ? children : <div className="ssb">{children}</div>}
    </div>
  )
}

/* ── Progress bar ── */
export function ProgBar({ pct, cls = '' }: { pct: number; cls?: string }) {
  return (
    <div className="prb">
      <div className={`prf ${cls}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  )
}

/* ── User avatar cell ── */
export function UserCell({
  initials, name, sub, color
}: {
  initials: string; name: string; sub?: string; color: string
}) {
  return (
    <div className="uc">
      <div className="uav" style={{ background: color }}>{initials}</div>
      <div>
        <div className="un">{name}</div>
        {sub && <div className="ue">{sub}</div>}
      </div>
    </div>
  )
}

/* ── Toast element ── */
export function Toast({ msg, visible }: { msg: string; visible: boolean }) {
  return <div className={`fn-toast${visible ? ' show' : ''}`}>{msg}</div>
}

/* ── Automation flow card ── */
export function FlowCard({
  item, onToggle, onRun, onDelete, loading = false
}: {
  item: any; onToggle: () => void; onRun: () => void; onDelete: () => void; loading?: boolean
}) {
  const active = item.status === 'active'
  return (
    <div className="flow-card">
      <div className="flow-icon" style={{ background: active ? '#DCFCE7' : '#F3F4F6' }}>
        {active
          ? <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#166534" strokeWidth="2.5"><path d="M3 8l4 4 6-7"/></svg>
          : <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#9CA3AF" strokeWidth="2.5"><path d="M5 8h6"/></svg>
        }
      </div>
      <div className="flow-body">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 1 }}>
          <div className="flow-name">{item.name}</div>
          <Badge cls={item.src === 'make' ? 'pu' : 'go'}>
            <span style={{ fontSize: 9 }}>{item.src === 'make' ? 'Make' : 'n8n'}</span>
          </Badge>
        </div>
        <div className="flow-desc">
          Trigger: <b>{item.trigger}</b> → <b>{item.action ?? item.trigger2 ?? '—'}</b>
        </div>
        <div className="flow-meta">
          {item.runs.toLocaleString()} runs · {item.errors} errors · last: {item.lastRun}
        </div>
      </div>
      <div className="flow-actions">
        <StatusBadge status={active ? 'Active' : 'Paused'} />
        <Toggle on={active} onChange={onToggle} disabled={loading} />
        <button className="bot btn-sm" onClick={onRun} disabled={loading}>Run</button>
        <button className="bot btn-sm" onClick={onDelete} disabled={loading}>✕</button>
      </div>
    </div>
  )
}

/* ── Webhook URL box ── */
export function WebhookBox({
  id, url, onCopy
}: {
  id?: string; url: string; onCopy: (u: string) => void
}) {
  return (
    <div className="webhook-box">
      <span className="webhook-url" id={id}>{url}</span>
      <button className="copy-btn" type="button" onClick={() => {
        navigator.clipboard.writeText(url).catch(() => {})
        onCopy(url)
      }}>Copy</button>
    </div>
  )
}

/* ── Event log row ── */
const LOG_DOT_COLORS: Record<string, string> = {
  success: '#22C55E', error: '#EF4444', warning: '#F59E0B', info: '#6C3FC5'
}
const LOG_TAG_STYLES: Record<string, React.CSSProperties> = {
  social: { background: 'var(--pl)', color: 'var(--pu)' },
  make:   { background: '#F0FDF4', color: '#166534' },
  n8n:    { background: 'var(--gl)', color: '#8B6B0A' },
  email:  { background: '#EEF2FF', color: '#4F46E5' },
  error:  { background: '#FEE2E2', color: '#991B1B' },
  info:   { background: '#F3F4F6', color: '#6B7280' },
}
export function LogRow({
  log
}: {
  log: { type: string; msg: string; level: string; time: string }
}) {
  return (
    <div className="log-row">
      <div className="log-dot" style={{ background: LOG_DOT_COLORS[log.level] ?? '#9CA3AF' }} />
      <div className="log-time">{log.time}</div>
      <div className="log-msg">{log.msg}</div>
      <span className="log-tag" style={LOG_TAG_STYLES[log.type] ?? LOG_TAG_STYLES.info}>
        {log.type}
      </span>
    </div>
  )
}

/* ── Empty state ── */
export function EmptyState({ message = 'No data available' }: { message?: string }) {
  return (
    <div style={{ textAlign: 'center', padding: 32, fontSize: 12, color: 'var(--mu)' }}>
      {message}
    </div>
  )
}

/* ── Loading skeleton ── */
export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ height: 36, borderRadius: 8, background: 'var(--pl)', opacity: 0.5 }} />
      ))}
    </div>
  )
}

/* ── Two-col grid ── */
export function TwoCol({ children }: { children: React.ReactNode }) {
  return <div className="two-col">{children}</div>
}

/* ── Stat grid ── */
export function StatGrid({
  cols = 4, children
}: {
  cols?: number; children: React.ReactNode
}) {
  return (
    <div className="sg" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {children}
    </div>
  )
}

/* ── Filter chip row ── */
export function FilterChips({
  options, active, onChange
}: {
  options: string[]; active: string; onChange: (v: string) => void
}) {
  return (
    <div className="fc">
      {options.map(o => (
        <span
          key={o}
          className={`fch${active === o ? ' active' : ''}`}
          onClick={() => onChange(o)}
        >
          {o}
        </span>
      ))}
    </div>
  )
}

/* ── Tabs ── */
export function Tabs({
  tabs, active, onChange, className = 'tabn'
}: {
  tabs: Array<{ id: string; label: string }>
  active: string
  onChange: (id: string) => void
  className?: string
}) {
  return (
    <div className={className}>
      {tabs.map(t => (
        <button
          key={t.id}
          type="button"
          className={`tb${active === t.id ? ' active' : ''}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
