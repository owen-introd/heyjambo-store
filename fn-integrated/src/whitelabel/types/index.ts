// src/whitelabel/types/index.ts
// All whitelabel partner admin domain types.
// Extends shared admin types where applicable — never redefines them.

export type WLPlanTier = 'starter' | 'growth' | 'enterprise' | 'custom'
export type WLPartnerStatus = 'Active' | 'Onboarding' | 'Overdue' | 'Churned' | 'Suspended'
export type WLDomainStatus = 'Live' | 'Verifying' | 'DNS error' | 'Pending' | 'Expired'
export type WLOnboardingStep = 1 | 2 | 3 | 4 | 5
export type WLTicketPriority = 'Urgent' | 'Medium' | 'Low'
export type WLTicketStatus = 'In progress' | 'Awaiting partner' | 'Resolved' | 'Open'
export type WLWebhookStatus = 'Healthy' | 'Degraded' | 'Failing'

export interface WLPartner {
  id: string
  initials: string
  name: string
  description: string
  color: string
  plan: WLPlanTier
  domain: string
  members: number
  mrr: number
  since: string       // "Jun 24" display string
  status: WLPartnerStatus
  onboardingStep?: WLOnboardingStep
  seatLimit: number | null   // null = unlimited
}

export interface WLBillingRecord {
  partnerId: string
  partnerName: string
  partnerColor: string
  partnerInitials: string
  plan: WLPlanTier
  amount: number
  billingDate: string
  members: number
  status: 'Paid' | 'New' | 'Overdue' | 'Pending'
}

export interface WLOnboardingProgress {
  partnerId: string
  partnerName: string
  plan: WLPlanTier
  startDate: string
  currentStep: WLOnboardingStep
  blockedStep?: WLOnboardingStep
  blockReason?: string
  status: 'Active' | 'Blocked' | 'Completing'
}

export interface WLTheme {
  partnerId: string
  partnerName: string
  plan: WLPlanTier
  domain: string
  primaryColor: string
  accentColor: string
  bgColor: string
  headingFont: string
  bodyFont: string
  displayName: string
  supportEmail: string
  logoUploaded: boolean
  faviconStatus: 'Uploaded' | 'Pending' | 'Missing'
  liveStatus: 'Live' | 'Draft pending' | 'Pending'
}

export interface WLDomain {
  partnerId: string
  partnerName: string
  domain: string
  sslStatus: 'Valid' | 'Expiring' | 'Not issued' | 'Pending'
  sslDaysLeft: number | null
  lastVerified: string | null
  status: WLDomainStatus
}

export interface WLMemberStat {
  partnerId: string
  partnerName: string
  partnerColor: string
  partnerInitials: string
  plan: WLPlanTier
  members: number
  activeWeekly: number
  activeWeeklyPct: number
  growthThisMonth: number
  seatLimit: number | null
}

export interface WLFeatureFlag {
  id: string
  label: string
  description: string
  category: 'core' | 'whitelabel'
  enabled: boolean
  planRequirement?: WLPlanTier
}

export interface WLApiKey {
  partnerId: string
  partnerName: string
  apiKey: string          // masked
  callsThisMonth: number
  lastUsed: string
  webhookStatus: WLWebhookStatus
  webhookFailures: number
}

export interface WLTicket {
  id: string
  partnerId: string
  partnerName: string
  issue: string
  priority: WLTicketPriority
  openedDate: string
  status: WLTicketStatus
}

export interface WLSettings {
  plans: {
    starter: string
    growth: string
    enterprise: string
    custom: string
    overage: string
    annualDiscount: string
  }
  defaults: Record<string, boolean>
  notifications: Record<string, boolean>
  integrations: Record<string, boolean>
}

export interface WLActivityItem {
  text: string
  time: string
  color: string
  icon: string
}

export interface WLOverviewStats {
  totalPartners: number
  partnerMrr: number
  activeMembers: number
  avgRevenuePerPartner: number
  openTickets: number
  urgentTickets: number
}

// ─── Analytics ────────────────────────────────────────────────────────────────
export type ChurnRisk = 'Low' | 'Medium' | 'High'

export interface WLClientAnalytic {
  partnerId: string
  partnerName: string
  partnerInitials: string
  partnerColor: string
  plan: WLPlanTier
  members: number
  activeWeekly: number
  loginFreq: 'Daily' | 'Weekly' | 'Monthly' | 'Rarely'
  engScore: number       // 0–100
  churnRisk: ChurnRisk
  features: {
    grants: boolean
    templates: boolean
    playbooks: boolean
    ai: boolean
  }
  mrr: number
  trend: string          // "+84" or "-12"
}

// ─── Commissions ──────────────────────────────────────────────────────────────
export interface WLCommissionEvent {
  partnerId: string
  partnerName: string
  partnerInitials: string
  partnerColor: string
  event: string
  qty: number
  rate: string
  earned: number
  period: string
}

export interface WLPaymentHistory {
  period: string
  partner: string
  amount: number
  paid: string | null
  status: 'Paid' | 'Pending' | 'Processing'
}

export interface WLCommissionRate {
  event: string
  rate: string
  notes: string
}

// ─── Comms Hub ────────────────────────────────────────────────────────────────
export type MessageStatus = 'Sent' | 'Scheduled' | 'Draft' | 'Failed'

export interface WLMessage {
  id?: string
  subject: string
  segment: string
  recipients?: number
  opens?: number
  openRate?: string
  sent?: string
  scheduledFor?: string | null
  savedAt?: string
  status: MessageStatus
}

// ─── Contracts ────────────────────────────────────────────────────────────────
export type ContractStatus = 'Active' | 'Expiring' | 'Expired' | 'Missing'

export interface WLContract {
  partnerId: string
  partnerName: string
  partnerInitials: string
  partnerColor: string
  plan: WLPlanTier
  msa: { signed: string; expires: string; status: ContractStatus }
  sla: { uptime: string; responseTime: string; status: ContractStatus }
  dpa: { signed: string | null; gdpr: boolean; ccpa: boolean; status: ContractStatus }
  seats: number | null
  renewalNotice: string
  docs: string[]
}
