import { Medal, TrendingUp } from 'lucide-react'
import type { AffiliateLeaderboardRow } from '../types'

type AffiliateLeaderboardProps = {
  rows: AffiliateLeaderboardRow[]
}

function formatUsd(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format((cents || 0) / 100)
}

export function AffiliateLeaderboard({ rows }: AffiliateLeaderboardProps) {
  return (
    <section className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--primary-dark)]">
          <TrendingUp size={18} />
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Leaderboard</p>
          <h3 className="text-[1.25rem] font-black tracking-[-0.04em] text-[color:var(--text-dark)]">Top affiliates this cycle</h3>
        </div>
      </div>
      <div className="mt-5 space-y-3">
        {rows.map((row) => (
          <div
            key={`${row.rank}-${row.name}`}
            className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
              row.isCurrentUser
                ? 'border-[rgba(155,48,255,0.22)] bg-[rgba(155,48,255,0.08)]'
                : 'border-[color:var(--border)] bg-[color:var(--surface-2)]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--primary-dark)] shadow-sm">
                {row.rank <= 3 ? <Medal size={16} /> : <span className="text-sm font-bold">{row.rank}</span>}
              </div>
              <div>
                <p className="text-sm font-semibold text-[color:var(--text-dark)]">{row.name}</p>
                <p className="text-xs text-[color:var(--text-mid)]">{row.referrals} qualified referrals</p>
              </div>
            </div>
            <p className="text-sm font-semibold text-[color:var(--primary-dark)]">{formatUsd(row.revenueCents)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
