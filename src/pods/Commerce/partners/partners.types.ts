export type AffiliateStatus = 'Active' | 'Pending' | 'Suspended';
export type AffiliateTier = 'Gold' | 'Silver' | 'Bronze' | '—';
export type FulfillmentStatus = 'Shipped' | 'Processing' | '—';
export type PayoutMethod = 'Bank Transfer' | 'PayPal' | 'Stripe Connect' | 'Wise';
export type ActivityType = 'Trial' | 'Paid' | 'Sale' | 'Payout';
export type ProductTab = 'Platform' | 'Templates' | 'Gear';
export type PeriodFilter = 'This Month' | 'Last Month' | 'All Time';
export type PayoutStep = 1 | 2 | 3;

export interface Affiliate {
  id: number;
  name: string;
  code: string;
  email: string;
  joined: string;
  referrals: number;
  converted: number;
  pending: number;
  revenue: number;
  commission: number;
  rate: number;
  status: AffiliateStatus;
  tier: AffiliateTier;
}

export interface Referral {
  affiliateId: number;
  affiliateCode: string;
  affiliateName: string;
  signupDate: string;
  userEmail: string;
  converted: boolean;
  conversionDate?: string;
}

export interface Commission {
  affiliateId: number;
  amount: number;
  type: 'trial' | 'paid_first' | 'recurring' | 'playbook' | 'gear';
  earnedAt: string;
  paidOut: boolean;
}

export interface PayoutRequest {
  id: string;
  affiliateIds: number[];
  total: number;
  method: PayoutMethod;
  requestedAt: string;
  status: 'pending' | 'processing' | 'completed';
  estimatedDate: string;
}

export interface PlatformRow {
  name: string;
  code: string;
  subs: number;
  mrr: string;
  ltv: string;
  churn: string;
  nps: number | null;
  tier: AffiliateTier;
}

export interface TemplateRow {
  name: string;
  code: string;
  units: number;
  rev: string;
  avg: string;
  sku: string;
  conv: number;
}

export interface GearRow {
  name: string;
  code: string;
  units: number;
  rev: string;
  avg: string;
  item: string;
  fulfil: FulfillmentStatus | string;
}

export interface ActivityEvent {
  event: string;
  user: string;
  time: string;
  value: string;
  type: ActivityType;
}

export interface DashboardStats {
  totalNesters: number;
  totalReferrals: number;
  totalConversions: number;
  grossRevenue: number;
  commissionsDue: number;
}

export interface InvitePayload {
  email: string;
  name: string;
  referral_code: string;
  message: string;
}

export interface CommissionStructure {
  label: string;
  icon: string;
  value: string;
  key: string;
}
