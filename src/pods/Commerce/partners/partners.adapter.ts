import type {
  Affiliate,
  PlatformRow,
  TemplateRow,
  GearRow,
  ActivityEvent,
  CommissionStructure,
  DashboardStats,
} from './partners.types';
import { buildSignupReferralUrl } from '@/modules/referrals/url';

// ── SEED DATA (replace with API responses) ─────────────

export const AFFILIATES_SEED: Affiliate[] = [
  { id: 1, name: 'Owen Williams', code: 'OWEN20', joined: 'Jan 12, 2026', referrals: 34, converted: 18, pending: 4, revenue: 1620, commission: 324, rate: 52, status: 'Active', tier: 'Gold', email: 'owen@example.com' },
  { id: 2, name: 'Maria Santos', code: 'MARIA15', joined: 'Feb 3, 2026', referrals: 21, converted: 11, pending: 2, revenue: 990, commission: 198, rate: 52, status: 'Active', tier: 'Silver', email: 'maria@buildfast.co' },
  { id: 3, name: 'Kai Thompson', code: 'KAI10', joined: 'Feb 18, 2026', referrals: 9, converted: 3, pending: 1, revenue: 270, commission: 54, rate: 33, status: 'Active', tier: 'Bronze', email: 'kai@launchx.io' },
  { id: 4, name: 'Priya Nair', code: 'PRIYA25', joined: 'Mar 1, 2026', referrals: 5, converted: 0, pending: 5, revenue: 0, commission: 0, rate: 0, status: 'Pending', tier: '—', email: 'priya@venturenest.ai' },
];

export const PLATFORM_ROWS_SEED: PlatformRow[] = [
  { name: 'Owen Williams', code: 'OWEN20', subs: 18, mrr: '$1,782', ltv: '$892', churn: '2.1%', nps: 72, tier: 'Gold' },
  { name: 'Maria Santos', code: 'MARIA15', subs: 11, mrr: '$1,089', ltv: '$654', churn: '3.5%', nps: 68, tier: 'Silver' },
  { name: 'Kai Thompson', code: 'KAI10', subs: 3, mrr: '$297', ltv: '$210', churn: '8.2%', nps: 51, tier: 'Bronze' },
  { name: 'Priya Nair', code: 'PRIYA25', subs: 0, mrr: '$0', ltv: '—', churn: '—', nps: null, tier: '—' },
];

export const TEMPLATE_ROWS_SEED: TemplateRow[] = [
  { name: 'Owen Williams', code: 'OWEN20', units: 42, rev: '$1,259', avg: '$29.98', sku: 'Founder Funding Playbook 2026', conv: 67 },
  { name: 'Maria Santos', code: 'MARIA15', units: 19, rev: '$569', avg: '$29.95', sku: 'Grant Application Kit', conv: 48 },
  { name: 'Kai Thompson', code: 'KAI10', units: 7, rev: '$210', avg: '$30.00', sku: 'Pitch Deck Template Pack', conv: 35 },
  { name: 'Priya Nair', code: 'PRIYA25', units: 0, rev: '$0', avg: '—', sku: '—', conv: 0 },
];

export const GEAR_ROWS_SEED: GearRow[] = [
  { name: 'Owen Williams', code: 'OWEN20', units: 14, rev: '$559', avg: '$39.93', item: 'FoundersNest Hoodie', fulfil: 'Shipped' },
  { name: 'Maria Santos', code: 'MARIA15', units: 6, rev: '$239', avg: '$39.83', item: 'Tote + Sticker Pack', fulfil: 'Shipped' },
  { name: 'Kai Thompson', code: 'KAI10', units: 2, rev: '$80', avg: '$40.00', item: 'Cap', fulfil: 'Processing' },
  { name: 'Priya Nair', code: 'PRIYA25', units: 0, rev: '$0', avg: '—', item: '—', fulfil: '—' },
];

export const ACTIVITY_SEED: ActivityEvent[] = [
  { event: 'New nest via OWEN20', user: 'alex@techstartup.io', time: '2h ago', value: '$29.99', type: 'Trial' },
  { event: 'Trial to Paid via OWEN20', user: 'jane@buildfast.co', time: '5h ago', value: '$99/mo', type: 'Paid' },
  { event: 'Playbook sale via MARIA15', user: 'tom@launchpad.ai', time: '8h ago', value: '$29.99', type: 'Sale' },
  { event: 'Commission paid to Owen', user: '$54 to Bank ****4421', time: '1d ago', value: '$54.00', type: 'Payout' },
  { event: 'Gear order via KAI10', user: 'nina@founderhive.io', time: '1d ago', value: '$39.99', type: 'Sale' },
  { event: 'Trial to Paid via MARIA15', user: 'sam@rocketmvp.com', time: '2d ago', value: '$99/mo', type: 'Paid' },
];

export const COMMISSION_STRUCTURE: CommissionStructure[] = [
  { icon: '🎯', label: 'Trial Signup', value: '$5 flat', key: 'trial' },
  { icon: '💳', label: 'First Paid Month', value: '20% ($19.80)', key: 'paid_first' },
  { icon: '🔄', label: 'Recurring MRR', value: '15% ongoing', key: 'recurring' },
  { icon: '📖', label: 'Playbook Sale', value: '25% ($7.50)', key: 'playbook' },
  { icon: '👕', label: 'Gear Sale', value: '12% of sale', key: 'gear' },
];

export const TIER_META: Record<string, { bg: string; c: string; emoji: string }> = {
  Gold: { bg: '#fef3c7', c: '#b45309', emoji: '🥇' },
  Silver: { bg: '#e5e7eb', c: '#4b5563', emoji: '🥈' },
  Bronze: { bg: '#f6d2c2', c: '#9a3412', emoji: '🥉' },
  '—': { bg: '#f3f4f6', c: '#6b7280', emoji: '•' },
};

// ── ADAPTER FUNCTIONS ─────────────────────────────────

export function computeDashboardStats(affiliates: Affiliate[]): DashboardStats {
  return {
    totalNesters: affiliates.length,
    totalReferrals: affiliates.reduce((s, a) => s + a.referrals, 0),
    totalConversions: affiliates.reduce((s, a) => s + a.converted, 0),
    grossRevenue: affiliates.reduce((s, a) => s + a.revenue, 0),
    commissionsDue: affiliates.reduce((s, a) => s + a.commission, 0),
  };
}

export function getEligibleAffiliates(affiliates: Affiliate[]): Affiliate[] {
  return affiliates.filter((a) => a.commission > 0);
}

export function buildReferralLink(code: string): string {
  return buildSignupReferralUrl('https://app.foundersnest.io', code);
}

export function deriveRefCode(senderName: string): string {
  return senderName.split(' ')[0].toUpperCase();
}

export function getEmailTemplate(
  idx: number,
  name: string,
  sender: string,
  refCode: string
): string {
  const n = name || 'there';
  const link = buildReferralLink(refCode);

  if (idx === 0)
    return `Hey ${n}!\n\nI've been using FoundersNest and it's honestly been a game-changer — AI-powered funding discovery inside Telegram. Non-dilutive grants, accelerators, and government programs across 40+ countries, matched to your stage.\n\nNo equity. No VC gatekeeping. Just real signal.\n\nThought of you — here's my link to get you in:\n${link}\n\nWould love to compare notes once you're inside!\n\n— ${sender}`;
  if (idx === 1)
    return `Hi ${n},\n\nHad to share this with you — I've been using FoundersNest and it's one of the most useful tools I've found as a founder.\n\nIt surfaces non-dilutive funding across 40+ countries (grants, accelerators, gov programs) right inside Telegram. No pitch decks to VCs, no equity.\n\nUse my link to get in:\n${link}\n\nLet me know what you think!\n\n— ${sender}`;
  return `${n}!\n\nQuick one — I've been using FoundersNest to surface funding opportunities and wanted to bring you in.\n\nNon-dilutive grants, accelerators, and government programs across 40+ countries. Zero equity, zero gatekeepers. Lives inside Telegram.\n\nMy invite link:\n${link}\n\nLet's build together!\n\n— ${sender}`;
}
