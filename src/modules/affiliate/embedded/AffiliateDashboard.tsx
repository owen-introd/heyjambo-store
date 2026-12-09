import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowRight,
  Copy,
  DollarSign,
  LayoutDashboard,
  Link2,
  Megaphone,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import DashboardHeader from '@/components/DashboardHeader'
import { brand } from '@/config/brand'
import { usePodVerification } from '@/lib/pod-verification'
import { useAuth, useWorkspace } from '@/modules/auth'
import { useEntitlements } from '@/modules/entitlements'
import { buildSignupReferralUrl } from '@/modules/referrals/url'
import { AffiliateLeaderboard } from '../components/AffiliateLeaderboard'
import { SharePanel } from '../components/SharePanel'
import { useAffiliate } from '../hooks/useAffiliate'
import { useAffiliateFunnel } from '../hooks/useAffiliateFunnel'
import { useAffiliateStats } from '../hooks/useAffiliateStats'
import { recordPartnerPostEvent } from '../rest'
import type { AffiliateDashboardMode, DashboardSectionId, ShareTemplate } from '../types'

type AffiliateDashboardProps = {
  mode?: AffiliateDashboardMode
  onNavigateToApply?: () => void
  onOpenFullDashboard?: () => void
  activeSection?: DashboardSectionId
  onNavigateSection?: (section: DashboardSectionId) => void
}

const SECTION_META: Array<{
  id: DashboardSectionId
  label: string
  Icon: typeof LayoutDashboard
}> = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'resources', label: 'Resources', Icon: Sparkles },
  { id: 'campaigns', label: 'Campaigns', Icon: Megaphone },
  { id: 'payouts', label: 'Payouts', Icon: Wallet },
  { id: 'leaderboard', label: 'Leaderboard', Icon: TrendingUp },
]

function formatUsd(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format((cents || 0) / 100)
}

function formatRatio(value: number): string {
  return `${Math.round(value * 100)}%`
}

function nextTier(conversions: number): { label: string; target: number } | null {
  if (conversions < 10) return { label: 'Builder Partner', target: 10 }
  if (conversions < 50) return { label: 'Ecosystem Partner', target: 50 }
  if (conversions < 200) return { label: 'Nest Elite', target: 200 }
  return null
}

function recentDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Unknown'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function KpiCard(props: { label: string; value: string; subtitle: string; Icon: typeof Activity }) {
  const { label, value, subtitle, Icon } = props
  return (
    <article className="stat-card rounded-[22px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="stat-card-left">
          <p className="stat-label text-[10px] uppercase tracking-[0.18em]">{label}</p>
          <p className="stat-value mt-2 text-[1.9rem] font-black tracking-[-0.04em]">{value}</p>
          <p className="mt-2 text-sm text-[color:var(--text-mid)]">{subtitle}</p>
        </div>
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--primary-dark)]">
          <Icon size={20} />
        </div>
      </div>
    </article>
  )
}

export function AffiliateDashboard({
  mode = 'full',
  onNavigateToApply,
  onOpenFullDashboard,
  activeSection,
  onNavigateSection,
}: AffiliateDashboardProps) {
  usePodVerification('partners')

  const { user } = useAuth()
  const { workspace } = useWorkspace()
  const { canAccess } = useEntitlements()
  const [localSection, setLocalSection] = useState<DashboardSectionId>('dashboard')
  const { affiliate, link, loading: affiliateLoading, error: affiliateError } = useAffiliate()
  const { stats, leaderboard, sourceLeaderboard, recentConversions, loading: statsLoading, error: statsError } =
    useAffiliateStats({ affiliate, enabled: canAccess('partners_access') })
  const funnel = useAffiliateFunnel(stats, link)

  const resolvedSection = activeSection ?? localSection
  const loading = affiliateLoading || statsLoading
  const error = affiliateError || statsError
  const tierMilestone = nextTier(stats.conversions)
  const locked = !canAccess('partners_access')

  const handleNavigateSection = (section: DashboardSectionId) => {
    setLocalSection(section)
    onNavigateSection?.(section)
  }

  const recordShare = async (
    eventType: 'copied' | 'share_linkedin' | 'share_x' | 'share_threads',
    platform: 'generic' | 'linkedin' | 'x' | 'threads',
    template?: ShareTemplate,
  ) => {
    if (!affiliate?.id || !workspace?.id || !user?.id) return
    await recordPartnerPostEvent({
      workspaceId: workspace.id,
      affiliateId: affiliate.id,
      userId: user.id,
      eventType,
      platform,
      metadata: template ? { templateId: template.id, templateLabel: template.label } : {},
    })
  }

  const pendingReferralLink = buildSignupReferralUrl(brand.appUrl, 'pending')

  const summaryBody = useMemo(() => {
    const currentLink = link ?? pendingReferralLink
    return (
      <div className="dashboard-ui-scope space-y-5">
        {funnel.forceShare ? (
          <div className="rounded-[18px] border border-[rgba(155,48,255,0.18)] bg-[rgba(155,48,255,0.08)] px-4 py-3 text-sm font-medium text-[color:var(--primary-dark)]">
            {funnel.milestone}. {funnel.activationMessage}.
          </div>
        ) : null}

        <div className="stats-row grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Earnings" value={formatUsd(stats.commissionCents)} subtitle={funnel.milestone} Icon={DollarSign} />
          <KpiCard label="Shares" value={String(stats.shares)} subtitle="Initial activation actions logged" Icon={Megaphone} />
          <KpiCard label="Clicks" value={String(stats.clicks)} subtitle={`CTR ${formatRatio(funnel.metrics.ctr)}`} Icon={Activity} />
          <KpiCard label="Conversions" value={String(stats.conversions)} subtitle={`Conversion ${formatRatio(funnel.metrics.conversionRate)}`} Icon={TrendingUp} />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.35fr,0.95fr]">
          <section className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Next milestone</p>
            <h3 className="mt-2 text-[1.45rem] font-black tracking-[-0.04em] text-[color:var(--text-dark)]">{funnel.milestone}</h3>
            <p className="mt-2 text-sm leading-6 text-[color:var(--text-mid)]">{funnel.scalingMessage}</p>
            {tierMilestone ? (
              <p className="mt-4 text-sm font-medium text-[color:var(--primary-dark)]">
                {stats.conversions} / {tierMilestone.target} conversions to unlock {tierMilestone.label}.
              </p>
            ) : (
              <p className="mt-4 text-sm font-medium text-[color:var(--primary-dark)]">Top tier unlocked. Keep compounding.</p>
            )}
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Referral link</p>
                <p className="mt-2 break-all text-sm font-medium text-[color:var(--text-dark)]">{currentLink}</p>
              </div>
              <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Pending payouts</p>
                <p className="mt-2 text-sm font-medium text-[color:var(--text-dark)]">{formatUsd(stats.pendingCommissionCents)}</p>
              </div>
            </div>
          </section>
          <AffiliateLeaderboard
            rows={
              leaderboard.length
                ? leaderboard
                : [{ rank: 1, name: 'You', revenueCents: stats.commissionCents, referrals: stats.conversions, isCurrentUser: true }]
            }
          />
        </div>

        <SharePanel
          link={currentLink}
          templates={funnel.templates}
          onCopyLink={() => recordShare('copied', 'generic')}
          onCopyTemplate={(template) => recordShare('copied', 'generic', template)}
          onShareTemplate={(template, platform) =>
            recordShare(
              platform === 'linkedin'
                ? 'share_linkedin'
                : platform === 'x'
                  ? 'share_x'
                  : 'copied',
              platform === 'email' ? 'generic' : platform,
              template,
            )
          }
        />
      </div>
    )
  }, [funnel, leaderboard, link, pendingReferralLink, stats, tierMilestone])

  const fullBody = (
    <div className="dashboard-ui-scope space-y-5">
      <DashboardHeader
        eyebrow="Partners"
        title="Run your referral engine from one partner control surface."
        description="Track shares, conversions, payouts, and leaderboard momentum without falling back to a separate affiliate dashboard."
      />

      <div className="filter-bar flex flex-wrap items-center gap-2">
        {SECTION_META.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => handleNavigateSection(id)}
            className={`filter-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              resolvedSection === id
                ? 'active border border-transparent text-white shadow-[0_14px_28px_rgba(123,0,212,0.18)]'
                : 'border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--text-mid)]'
            }`}
            style={resolvedSection === id ? { background: 'var(--hero-gradient)', borderColor: 'transparent' } : undefined}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {resolvedSection === 'dashboard' ? summaryBody : null}

      {resolvedSection === 'resources' ? (
        <SharePanel
          link={link ?? pendingReferralLink}
          templates={funnel.templates}
          onCopyLink={() => recordShare('copied', 'generic')}
          onCopyTemplate={(template) => recordShare('copied', 'generic', template)}
          onShareTemplate={(template, platform) =>
            recordShare(
              platform === 'linkedin'
                ? 'share_linkedin'
                : platform === 'x'
                  ? 'share_x'
                  : 'copied',
              platform === 'email' ? 'generic' : platform,
              template,
            )
          }
        />
      ) : null}

      {resolvedSection === 'campaigns' ? (
        <section className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--primary-dark)]">
              <Link2 size={18} />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Campaigns</p>
              <h3 className="text-[1.25rem] font-black tracking-[-0.04em] text-[color:var(--text-dark)]">Sources and actions driving revenue</h3>
            </div>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Top channels</p>
              <div className="mt-3 space-y-3">
                {sourceLeaderboard.length ? sourceLeaderboard.map((row) => (
                  <div key={`${row.rank}-${row.source}`} className="flex items-center justify-between text-sm text-[color:var(--text-dark)]">
                    <span>{row.rank}. {row.source}</span>
                    <span className="font-semibold">{row.clicks} clicks</span>
                  </div>
                )) : <p className="text-sm text-[color:var(--text-mid)]">No channel data yet. Copy your first share template to start the loop.</p>}
              </div>
            </div>
            <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Recent conversions</p>
              <div className="mt-3 space-y-3">
                {recentConversions.length ? recentConversions.map((row) => (
                  <div key={row.id} className="flex items-center justify-between text-sm text-[color:var(--text-dark)]">
                    <span>{row.status} • {recentDate(row.converted_at || row.created_at)}</span>
                    <span className="font-semibold">{formatUsd(row.commission_cents)}</span>
                  </div>
                )) : <p className="text-sm text-[color:var(--text-mid)]">No conversions yet. Start with one share today.</p>}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {resolvedSection === 'payouts' ? (
        <section className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Payouts</p>
          <h3 className="mt-2 text-[1.25rem] font-black tracking-[-0.04em] text-[color:var(--text-dark)]">Recurring commission visibility</h3>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Paid</p>
              <p className="mt-2 text-[1.5rem] font-black tracking-[-0.04em] text-[color:var(--text-dark)]">{formatUsd(stats.paidCommissionCents)}</p>
            </div>
            <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Pending</p>
              <p className="mt-2 text-[1.5rem] font-black tracking-[-0.04em] text-[color:var(--text-dark)]">{formatUsd(stats.pendingCommissionCents)}</p>
            </div>
          </div>
          <div className="mt-5 rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4 text-sm leading-6 text-[color:var(--text-mid)]">
            {stats.conversions === 0
              ? 'Your first conversion unlocks the payout loop. Focus on one strong message and one strong audience first.'
              : 'Use the leaderboard and source breakdown to repeat what already converts instead of guessing.'}
          </div>
        </section>
      ) : null}

      {resolvedSection === 'leaderboard' ? <AffiliateLeaderboard rows={leaderboard} /> : null}
    </div>
  )

  if (locked) {
    return (
      <section className="dashboard-ui-scope rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-sm">
        <p className="text-sm font-semibold text-[color:var(--primary-dark)]">Affiliate access is not available on this workspace.</p>
      </section>
    )
  }

  if (loading) {
    return (
      <section className="dashboard-ui-scope rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-sm">
        <p className="text-sm text-[color:var(--text-mid)]">Loading affiliate funnel...</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="dashboard-ui-scope rounded-2xl border border-[#ffd0d0] bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-[#8f2a2a]">{error}</p>
      </section>
    )
  }

  if (!affiliate) {
    return (
      <section className="dashboard-ui-scope rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-sm">
        <p className="text-sm text-[color:var(--text-mid)]">Affiliate profile is not available yet.</p>
        {onNavigateToApply ? (
          <button
            type="button"
            onClick={onNavigateToApply}
            className="mt-4 inline-flex items-center gap-2 rounded-[12px] border border-transparent px-4 py-2 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(123,0,212,0.18)]"
            style={{ background: 'var(--hero-gradient)' }}
          >
            Apply now
            <ArrowRight size={15} />
          </button>
        ) : null}
      </section>
    )
  }

  if (mode === 'summary') {
    return (
      <section className="dashboard-ui-scope space-y-4">
        {summaryBody}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenFullDashboard}
            className="inline-flex items-center gap-2 rounded-[12px] border border-transparent px-4 py-2 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(123,0,212,0.18)]"
            style={{ background: 'var(--hero-gradient)' }}
          >
            Open affiliate dashboard
            <ArrowRight size={15} />
          </button>
          {onNavigateToApply ? (
            <button
              type="button"
              onClick={onNavigateToApply}
              className="inline-flex items-center gap-2 rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface-2)] px-4 py-2 text-sm font-semibold text-[color:var(--primary-dark)]"
            >
              Partner landing
              <Copy size={15} />
            </button>
          ) : null}
        </div>
      </section>
    )
  }

  return fullBody
}
