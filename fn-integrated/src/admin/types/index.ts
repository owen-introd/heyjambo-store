// src/admin/types/index.ts
// All admin domain types — single source of truth

export type PlanTier = 'nest' | 'funded' | 'portfolio' | 'ecosystem'
export type OrderStatus = 'Active' | 'Shipped' | 'Complete' | 'Processing' | 'Churned' | 'Refunded'
export type IntegrationStatus = 'connected' | 'disconnected' | 'error'
export type FlowStatus = 'active' | 'paused' | 'error'
export type LogLevel = 'success' | 'error' | 'warning' | 'info'
export type LogSource = 'social' | 'email' | 'make' | 'n8n' | 'info' | 'error'

export interface AdminUser {
  id: string
  name: string
  email: string
  isAdmin: boolean
  tenantId: string
}

export interface StatCardData {
  label: string
  value: string
  change: string
  color: string
  changeCls?: string
}

export interface Order {
  id: string
  date: string
  customer: string
  product: string
  channel: string
  amount: string
  status: OrderStatus
}

export interface PlatformPlan {
  name: string
  price: string
  users: number
  mrr: string
  color: string
  cls: PlanTier
  growth: string
}

export interface Template {
  name: string
  sku: string
  price: string
  sales: number
  revenue: string
  status: 'Active' | 'Draft' | 'Featured'
}

export interface Playbook {
  name: string
  sub: string
  category: string
  sales: number
  revenue: string
  rating: string
  status: 'Live' | 'Draft'
}

export interface ApparelItem {
  name: string
  icon: string
  sub: string
  sku: string
  price: string
  sold: number | null
  revenue: string | null
  stock: string | null
  status: 'Active' | 'Coming soon'
}

export interface Coupon {
  code: string
  type: string
  value: string
  applies: string
  uses: number
  limit: number | null
  status: 'Active' | 'Expired'
}

export interface UserRecord {
  initials: string
  name: string
  email: string
  plan: string
  joined: string
  status: 'Active' | 'Churned'
  color: string
}

export interface Subscriber {
  name: string
  plan: string
  count: number
  openRate: string
  status: 'Live' | 'Paused'
}

export interface Affiliate {
  initials: string
  name: string
  sub: string
  code: string
  clicks: number
  conv: number
  topChannel: string
  revenue: string
  commission: string
  status: 'Active' | 'Payout due'
  color: string
}

export interface SocialPlatform {
  name: string
  abbr: string
  bg: string
  tc?: string
  key: string
  secret: string
  status: IntegrationStatus
  on: boolean
  posts: number
  reach: string
  rateLimit: string
  lastSync: string
  scopes: string[]
}

export interface NewsletterPlatform {
  name: string
  abbr: string
  bg: string
  tc?: string
  key: string
  siteId?: string
  status: IntegrationStatus
  on: boolean
  subs: number
  openRate: string
  lastSync: string
}

export interface AutomationFlow {
  id: string
  name: string
  trigger: string
  action?: string
  trigger2?: string
  status: FlowStatus
  runs: number
  errors: number
  lastRun: string
  src: 'make' | 'n8n'
}

export interface EventLog {
  type: LogSource
  msg: string
  level: LogLevel
  time: string
}

export interface RevenueMixItem {
  label: string
  pct: number
  value: string
  color: string
  cls: string
}

// ─── AI Insights ──────────────────────────────────────────────────────────────
export interface AiMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface WeeklyInsight {
  label: string
  value: string
  trend: 'up' | 'down' | 'warn'
  detail: string
}

// ─── Promo Codes ──────────────────────────────────────────────────────────────
export type PromoStatus = 'Active' | 'Near cap' | 'Expired' | 'Paused' | 'Unused'

export interface PromoCode {
  code: string
  type: string
  value: string
  uses: number
  limit: number | null
  affiliate: string | null
  expires: string
  status: PromoStatus
  clicks: number
  cvr: string
}

export interface AbTest {
  name: string
  codeA: string
  codeB: string
  usesA: number
  usesB: number
  cvrA: string
  cvrB: string
  status: 'Running' | 'Complete' | 'Paused'
  winner: string | null
}

export interface BulkGenerateRequest {
  prefix: string
  count: number
  discountType: string
  discountValue: string
  appliesTo: string
  expiryDate?: string
  affiliateId?: string
  usageCap?: number | null
}

// ─── Waitlist & Leads ─────────────────────────────────────────────────────────
export type LeadStatus = 'Waitlisted' | 'Invited' | 'Signed up' | 'Bounced'

export interface WaitlistLead {
  id?: string
  name: string
  email: string
  source: string
  score: number
  status: LeadStatus
  invited: string | null
  opened: boolean
  plan: string | null
}

export interface LeadSourceStat {
  source: string
  leads: number
  invited: number
  converted: number
  cvr: string
  quality: 'High' | 'Medium' | 'Low'
}

// ─── Notification Center ──────────────────────────────────────────────────────
export type NotifChannel = 'Platform' | 'Templates' | 'Playbooks' | 'Uniform' | 'Affiliate' | 'System'
export type NotifEventType = 'signup' | 'payment' | 'refund' | 'click' | 'ticket' | 'coupon' | 'domain' | 'upgrade' | 'churn'

export interface AdminNotification {
  id: number
  channel: NotifChannel
  type: NotifEventType
  title: string
  detail: string
  time: string
  read: boolean
  amount?: string
}

// ─── Full Affiliate Portal ────────────────────────────────────────────────────
export type AffiliateStatus = 'Active' | 'Payout due' | 'Paused' | 'Pending' | 'Rejected'
export type PayoutStatus    = 'Paid' | 'Pending' | 'Processing' | 'Failed'
export type AppStatus       = 'Pending' | 'Approved' | 'Rejected'

export interface AffiliateProfile {
  id: string
  initials: string
  name: string
  email: string
  sub: string           // audience description
  audienceSize: number
  audienceType: 'Creator' | 'Newsletter' | 'Podcast' | 'Community' | 'Blog' | 'Other'
  code: string
  color: string
  status: AffiliateStatus
  joinedDate: string
  tier: 'Standard' | 'Plus' | 'VIP'
  // performance
  clicks: number
  conversions: number
  convRate: string
  revenue: number       // raw number for calculations
  commissionRate: number // % e.g. 15
  commissionEarned: number
  commissionPaid: number
  commissionPending: number
  topChannel: string
  // monthly breakdown (last 6 months)
  monthlyClicks:  number[]
  monthlyConv:    number[]
  monthlyRevenue: number[]
  // links generated
  links: AffiliateLink[]
}

export interface AffiliateLink {
  id: string
  label: string
  url: string
  channel: string
  clicks: number
  conv: number
  createdAt: string
}

export interface AffiliatePayout {
  id: string
  affiliateId: string
  affiliateName: string
  affiliateInitials: string
  affiliateColor: string
  period: string
  amount: number
  commissionRate: number
  conversions: number
  revenue: number
  status: PayoutStatus
  paidDate: string | null
  method: string
}

export interface AffiliateApplication {
  id: string
  name: string
  email: string
  website: string
  audienceType: string
  audienceSize: number
  description: string
  appliedDate: string
  status: AppStatus
  color: string
  initials: string
}

export interface AffiliateCommissionRate {
  channel: string
  rate: number
  description: string
  minPayout: number
}
