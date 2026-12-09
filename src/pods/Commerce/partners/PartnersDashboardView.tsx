import React, { useState } from 'react';
import { PageLayout, PageHeader, Section, Grid, StatCard, CTAButton, FilterBar } from '@/pods/ui';
import { MetricRow } from '@/pods/ui/index.primitives';
import { usePartnersDashboard } from './usePartnersDashboard';
import { AffiliateTable } from './AffiliateTable';
import { RevenueSection } from './RevenueSection';
import { InviteModal } from './InviteModal';
import { PayoutFlowModal } from './PayoutFlowModal';
import { COMMISSION_STRUCTURE } from './partners.adapter';
import type { ActivityEvent, PeriodFilter } from './partners.types';

// ── Toast (wire into global toast system) ──────────────
let _addToast: ((msg: string, type?: string) => void) | null = null;
export const setToastRef = (fn: (msg: string, type?: string) => void) => { _addToast = fn; };
const toast = (msg: string, type = 'success') => _addToast?.(msg, type);

// ── Confetti (extracted from global util) ──────────────
function launchConfetti() {
  const colors = ['#9B30FF', '#F6AD55', '#48BB78', '#63B3ED', '#FC8181', '#FCD34D', '#34D399', '#F472B6'];
  for (let i = 0; i < 80; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-bit';
    el.style.left = Math.random() * 100 + 'vw';
    el.style.width = 6 + Math.random() * 8 + 'px';
    el.style.height = 6 + Math.random() * 8 + 'px';
    el.style.background = colors[Math.floor(Math.random() * colors.length)];
    el.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    el.style.animationDuration = 1.5 + Math.random() * 2 + 's';
    el.style.animationDelay = Math.random() * 0.6 + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4000);
  }
}

const PERIOD_OPTIONS: PeriodFilter[] = ['This Month', 'Last Month', 'All Time'];

const ACT_STYLE: Record<string, { bg: string; c: string; icon: string }> = {
  Paid:   { bg: '#dcfce7', c: '#15803d', icon: '💳' },
  Payout: { bg: 'rgba(155,48,255,0.10)', c: '#9B30FF', icon: '💸' },
  Sale:   { bg: '#fef3c7', c: '#b45309', icon: '🛒' },
  Trial:  { bg: '#dbeafe', c: '#1d4ed8', icon: '🎯' },
};
const getActStyle = (type: string) => ACT_STYLE[type] || { bg: '#f3f4f6', c: '#6b7280', icon: '📋' };

// ── Live Activity ──────────────────────────────────────
const LiveActivity: React.FC<{ events: ActivityEvent[] }> = ({ events }) => (
  <Section title="⚡ Live Activity">
    {events.map((a, i) => {
      const s = getActStyle(a.type);
      return (
        <div key={i} className="live-activity__row" style={{ borderBottom: i < events.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
          <div className="live-activity__icon" style={{ background: s.bg }}>{s.icon}</div>
          <div className="live-activity__content">
            <div className="live-activity__event">{a.event}</div>
            <div className="live-activity__user">{a.user}</div>
          </div>
          <div className="live-activity__meta">
            <div className="live-activity__value" style={{ color: s.c }}>{a.value}</div>
            <div className="live-activity__time">{a.time}</div>
          </div>
        </div>
      );
    })}
  </Section>
);

// ── Commission Banner ──────────────────────────────────
const CommissionBanner: React.FC = () => (
  <div className="commission-banner">
    <div className="commission-banner__glow" />
    <div className="commission-banner__body">
      <div className="commission-banner__heading">Nesting Commission Structure</div>
      <div className="commission-banner__items">
        {COMMISSION_STRUCTURE.map((item) => (
          <div key={item.key} className="commission-banner__item">
            <div className="commission-banner__item-label">{item.icon} {item.label}</div>
            <div className="commission-banner__item-value">{item.value}</div>
          </div>
        ))}
      </div>
    </div>
    <div className="commission-banner__unlock">
      <div className="commission-banner__unlock-label">Unlocks after</div>
      <div className="commission-banner__unlock-value">First paid conversion ✓</div>
    </div>
  </div>
);

// ── Partners Dashboard View ────────────────────────────
export const PartnersDashboardView: React.FC = () => {
  const { affiliates, platformRows, templateRows, gearRows, activity, stats, period, prodTab, setPeriod, setProdTab, exportCSV } =
    usePartnersDashboard();

  const [showNest, setShowNest] = useState(false);
  const [showPay, setShowPay] = useState(false);

  const topNester = affiliates[0];

  return (
    <PageLayout>
      <PageHeader
        icon="🪺"
        title="Nesting Engine"
        subtitle="Affiliate growth engine — track referrals across platform, templates and gear."
        actions={
          <>
            <FilterBar
              options={PERIOD_OPTIONS}
              active={period}
              onChange={(v) => setPeriod(v as PeriodFilter)}
            />
            <CTAButton label="🪺 Nest a Founder" variant="primary" onClick={() => setShowNest(true)} />
          </>
        }
      />

      <CommissionBanner />

      <Grid cols={5} gap="sm">
        <StatCard label="TOTAL NESTERS"   value={String(stats.totalNesters)}                       sub="2 active this cycle"        accentColor="var(--primary)" />
        <StatCard label="TOTAL REFERRALS" value={String(stats.totalReferrals)}                     sub="Across all affiliates"       accentColor="var(--blue)" />
        <StatCard label="CONVERSIONS"     value={String(stats.totalConversions)}                   sub="46% avg conversion"          accentColor="var(--green)" />
        <StatCard label="GROSS REVENUE"   value={`$${stats.grossRevenue.toLocaleString()}`}        sub="Platform + templates + gear" accentColor="var(--amber)" />
        <StatCard label="COMMISSIONS DUE" value={`$${stats.commissionsDue.toLocaleString()}`}      sub="Across 3 affiliates"         accentColor="#0d9488" />
      </Grid>

      <RevenueSection
        prodTab={prodTab}
        onTabChange={setProdTab}
        platformRows={platformRows}
        templateRows={templateRows}
        gearRows={gearRows}
      />

      <AffiliateTable affiliates={affiliates} onExport={() => { exportCSV(); toast('CSV exported', 'success'); }} />

      <Grid cols={2} gap="sm" colSpans={['3fr', '2fr']}>
        <LiveActivity events={activity} />

        <div className="partners-aside">
          <Section title="💸 Payout Summary">
            <MetricRow label="Paid Out This Month"   value="$324.00"       valueColor="var(--green)" />
            <MetricRow label="Pending (unconverted)" value="$45.00"        valueColor="var(--amber)" />
            <MetricRow label="Next Scheduled"        value="May 1, 2026"   valueColor="var(--blue)" />
            <MetricRow label="Payout Method"         value="Bank Transfer" valueColor="var(--text-muted)" />
            <CTAButton label="💸 Request Payout" variant="success" fullWidth onClick={() => setShowPay(true)} />
          </Section>

          <Section title="🏆 Top Nester">
            <div className="top-nester__profile">
              <div className="top-nester__avatar">O</div>
              <div className="top-nester__info">
                <div className="top-nester__name">{topNester.name}</div>
                <div className="top-nester__stats">
                  {topNester.referrals} referrals · {topNester.converted} converted · ${topNester.commission} earned
                </div>
              </div>
            </div>
            <Grid cols={3} gap="xs">
              {[['Platform', '$1,782'], ['Templates', '$1,259'], ['Gear', '$559']].map(([lbl, val]) => (
                <StatCard key={lbl} label={lbl} value={val} compact />
              ))}
            </Grid>
          </Section>
        </div>
      </Grid>

      {showNest && (
        <InviteModal
          onClose={() => setShowNest(false)}
          senderName="Owen Williams"
          onToast={toast}
          onConfetti={launchConfetti}
        />
      )}
      {showPay && (
        <PayoutFlowModal
          affiliates={affiliates}
          onClose={() => setShowPay(false)}
          onToast={toast}
        />
      )}
    </PageLayout>
  );
};
