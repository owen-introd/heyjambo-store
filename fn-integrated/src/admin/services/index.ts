// src/admin/services/index.ts
// All admin data operations go through the shared api-client.
// No fetch(), no axios, no custom instances anywhere in admin.

import { apiClient } from '@/lib/api-client'
import type {
  Order, PlatformPlan, Template, Playbook, ApparelItem,
  Coupon, UserRecord, Subscriber, Affiliate,
  SocialPlatform, NewsletterPlatform, AutomationFlow, EventLog,
  PromoCode, AbTest, BulkGenerateRequest, WaitlistLead, LeadSourceStat, AdminNotification, WeeklyInsight, AiMessage,
  AffiliateProfile, AffiliatePayout, AffiliateApplication, AffiliateLink,
} from '@/admin/types'

/* ── Dashboard ── */
export const adminDashboardService = {
  getStats:        (tenantId: string) => apiClient.get<Record<string, any>>('/api/admin/stats', tenantId),
  getRecentOrders: (tenantId: string) => apiClient.get<Order[]>('/api/admin/orders/recent', tenantId),
  getActivityFeed: (tenantId: string) => apiClient.get<any[]>('/api/admin/activity', tenantId),
}

/* ── Revenue ── */
export const adminRevenueService = {
  getSummary:      (tenantId: string) => apiClient.get<any>('/api/admin/revenue/summary', tenantId),
  getTransactions: (tenantId: string) => apiClient.get<Order[]>('/api/admin/revenue/transactions', tenantId),
}

/* ── Platform plans ── */
export const adminPlansService = {
  getAll:    (tenantId: string) => apiClient.get<PlatformPlan[]>('/api/admin/plans', tenantId),
  updatePlan:(tenantId: string, planId: string, data: Partial<PlatformPlan>) =>
    apiClient.patch(`/api/admin/plans/${planId}`, data, tenantId),
}

/* ── Templates ── */
export const adminTemplateService = {
  getAll:   (tenantId: string) => apiClient.get<Template[]>('/api/admin/templates', tenantId),
  create:   (tenantId: string, data: Partial<Template>) => apiClient.post('/api/admin/templates', data, tenantId),
  update:   (tenantId: string, sku: string, data: Partial<Template>) => apiClient.patch(`/api/admin/templates/${sku}`, data, tenantId),
  remove:   (tenantId: string, sku: string) => apiClient.delete(`/api/admin/templates/${sku}`, tenantId),
}

/* ── Playbooks ── */
export const adminPlaybookService = {
  getAll:   (tenantId: string) => apiClient.get<Playbook[]>('/api/admin/playbooks', tenantId),
  create:   (tenantId: string, data: Partial<Playbook>) => apiClient.post('/api/admin/playbooks', data, tenantId),
  update:   (tenantId: string, id: string, data: Partial<Playbook>) => apiClient.patch(`/api/admin/playbooks/${id}`, data, tenantId),
}

/* ── Apparel ── */
export const adminApparelService = {
  getAll:   (tenantId: string) => apiClient.get<ApparelItem[]>('/api/admin/apparel', tenantId),
  create:   (tenantId: string, data: Partial<ApparelItem>) => apiClient.post('/api/admin/apparel', data, tenantId),
  update:   (tenantId: string, sku: string, data: Partial<ApparelItem>) => apiClient.patch(`/api/admin/apparel/${sku}`, data, tenantId),
  syncInventory: (tenantId: string) => apiClient.post('/api/admin/apparel/sync-inventory', {}, tenantId),
}

/* ── Orders ── */
export const adminOrderService = {
  getAll:   (tenantId: string, filter?: string) =>
    apiClient.get<Order[]>(`/api/admin/orders${filter && filter !== 'All' ? `?channel=${filter}` : ''}`, tenantId),
  getById:  (tenantId: string, id: string) => apiClient.get<Order>(`/api/admin/orders/${id}`, tenantId),
}

/* ── Coupons ── */
export const adminCouponService = {
  getAll:   (tenantId: string) => apiClient.get<Coupon[]>('/api/admin/coupons', tenantId),
  create:   (tenantId: string, data: Partial<Coupon>) => apiClient.post('/api/admin/coupons', data, tenantId),
  remove:   (tenantId: string, code: string) => apiClient.delete(`/api/admin/coupons/${code}`, tenantId),
}

/* ── Users ── */
export const adminUserService = {
  getAll:   (tenantId: string) => apiClient.get<UserRecord[]>('/api/admin/users', tenantId),
  invite:   (tenantId: string, email: string, plan: string) => apiClient.post('/api/admin/users/invite', { email, plan }, tenantId),
  update:   (tenantId: string, id: string, data: Partial<UserRecord>) => apiClient.patch(`/api/admin/users/${id}`, data, tenantId),
}

/* ── Subscribers ── */
export const adminSubscriberService = {
  getAll:          (tenantId: string) => apiClient.get<Subscriber[]>('/api/admin/subscribers', tenantId),
  createSequence:  (tenantId: string, data: any) => apiClient.post('/api/admin/subscribers/sequences', data, tenantId),
  toggleSequence:  (tenantId: string, id: string, active: boolean) => apiClient.patch(`/api/admin/subscribers/sequences/${id}`, { active }, tenantId),
}

/* ── Affiliates ── */
export const adminAffiliateService = {
  // Profiles
  getAll:           (tenantId: string) =>
    apiClient.get<AffiliateProfile[]>('/api/admin/affiliates', tenantId),
  getById:          (tenantId: string, id: string) =>
    apiClient.get<AffiliateProfile>(`/api/admin/affiliates/${id}`, tenantId),
  create:           (tenantId: string, data: Partial<AffiliateProfile>) =>
    apiClient.post<AffiliateProfile>('/api/admin/affiliates', data, tenantId),
  update:           (tenantId: string, id: string, data: Partial<AffiliateProfile>) =>
    apiClient.patch<AffiliateProfile>(`/api/admin/affiliates/${id}`, data, tenantId),
  invite:           (tenantId: string, email: string) =>
    apiClient.post('/api/admin/affiliates/invite', { email }, tenantId),
  // Links
  createLink:       (tenantId: string, affiliateId: string, data: { label: string; channel: string }) =>
    apiClient.post<AffiliateLink>(`/api/admin/affiliates/${affiliateId}/links`, data, tenantId),
  deleteLink:       (tenantId: string, affiliateId: string, linkId: string) =>
    apiClient.delete(`/api/admin/affiliates/${affiliateId}/links/${linkId}`, tenantId),
  // Payouts
  getPayouts:       (tenantId: string, filter?: string) =>
    apiClient.get<AffiliatePayout[]>(`/api/admin/affiliates/payouts${filter ? `?status=${filter}` : ''}`, tenantId),
  payOne:           (tenantId: string, payoutId: string) =>
    apiClient.post(`/api/admin/affiliates/payouts/${payoutId}/pay`, {}, tenantId),
  payAll:           (tenantId: string) =>
    apiClient.post('/api/admin/affiliates/payouts/pay-all', {}, tenantId),
  // Applications
  getApplications:  (tenantId: string) =>
    apiClient.get<AffiliateApplication[]>('/api/admin/affiliates/applications', tenantId),
  approveApp:       (tenantId: string, id: string) =>
    apiClient.post(`/api/admin/affiliates/applications/${id}/approve`, {}, tenantId),
  rejectApp:        (tenantId: string, id: string) =>
    apiClient.post(`/api/admin/affiliates/applications/${id}/reject`, {}, tenantId),
  // Settings
  getSettings:      (tenantId: string) =>
    apiClient.get<Record<string, any>>('/api/admin/affiliates/settings', tenantId),
  saveSettings:     (tenantId: string, data: Record<string, any>) =>
    apiClient.put('/api/admin/affiliates/settings', data, tenantId),
  updateRate:       (tenantId: string, channel: string, rate: number) =>
    apiClient.patch(`/api/admin/affiliates/settings/rates/${encodeURIComponent(channel)}`, { rate }, tenantId),
}

/* ── Integrations — Social ── */
export const adminSocialService = {
  getAll:       (tenantId: string) => apiClient.get<Record<string, SocialPlatform>>('/api/admin/integrations/social', tenantId),
  save:         (tenantId: string, platform: string, data: Partial<SocialPlatform>) =>
    apiClient.patch(`/api/admin/integrations/social/${platform}`, data, tenantId),
  toggle:       (tenantId: string, platform: string, on: boolean) =>
    apiClient.patch(`/api/admin/integrations/social/${platform}/toggle`, { on }, tenantId),
  test:         (tenantId: string, platform: string) =>
    apiClient.post(`/api/admin/integrations/social/${platform}/test`, {}, tenantId),
  revokeOAuth:  (tenantId: string, platform: string) =>
    apiClient.delete(`/api/admin/integrations/social/${platform}/oauth`, tenantId),
  publish:      (tenantId: string, platforms: string[], text: string, scheduleAt?: string) =>
    apiClient.post('/api/admin/integrations/social/publish', { platforms, text, scheduleAt }, tenantId),
}

/* ── Integrations — Newsletter ── */
export const adminNewsletterService = {
  getAll:   (tenantId: string) => apiClient.get<Record<string, NewsletterPlatform>>('/api/admin/integrations/newsletter', tenantId),
  save:     (tenantId: string, platform: string, data: Partial<NewsletterPlatform>) =>
    apiClient.patch(`/api/admin/integrations/newsletter/${platform}`, data, tenantId),
  toggle:   (tenantId: string, platform: string, on: boolean) =>
    apiClient.patch(`/api/admin/integrations/newsletter/${platform}/toggle`, { on }, tenantId),
  sync:     (tenantId: string, platform: string) =>
    apiClient.post(`/api/admin/integrations/newsletter/${platform}/sync`, {}, tenantId),
  test:     (tenantId: string, platform: string) =>
    apiClient.post(`/api/admin/integrations/newsletter/${platform}/test`, {}, tenantId),
}

/* ── Integrations — Make.com ── */
export const adminMakeService = {
  getScenarios:    (tenantId: string) => apiClient.get<AutomationFlow[]>('/api/admin/integrations/make/scenarios', tenantId),
  createScenario:  (tenantId: string, data: Pick<AutomationFlow, 'name' | 'trigger' | 'action'>) =>
    apiClient.post('/api/admin/integrations/make/scenarios', data, tenantId),
  toggleScenario:  (tenantId: string, id: string, status: 'active' | 'paused') =>
    apiClient.patch(`/api/admin/integrations/make/scenarios/${id}`, { status }, tenantId),
  runScenario:     (tenantId: string, id: string) =>
    apiClient.post(`/api/admin/integrations/make/scenarios/${id}/run`, {}, tenantId),
  deleteScenario:  (tenantId: string, id: string) =>
    apiClient.delete(`/api/admin/integrations/make/scenarios/${id}`, tenantId),
  saveConnection:  (tenantId: string, data: { apiKey: string; orgId: string }) =>
    apiClient.put('/api/admin/integrations/make/connection', data, tenantId),
  testConnection:  (tenantId: string) =>
    apiClient.post('/api/admin/integrations/make/connection/test', {}, tenantId),
}

/* ── Integrations — n8n ── */
export const adminN8nService = {
  getWorkflows:    (tenantId: string) => apiClient.get<AutomationFlow[]>('/api/admin/integrations/n8n/workflows', tenantId),
  createWorkflow:  (tenantId: string, data: Pick<AutomationFlow, 'name' | 'trigger' | 'action'>) =>
    apiClient.post('/api/admin/integrations/n8n/workflows', data, tenantId),
  toggleWorkflow:  (tenantId: string, id: string, status: 'active' | 'paused') =>
    apiClient.patch(`/api/admin/integrations/n8n/workflows/${id}`, { status }, tenantId),
  runWorkflow:     (tenantId: string, id: string) =>
    apiClient.post(`/api/admin/integrations/n8n/workflows/${id}/run`, {}, tenantId),
  deleteWorkflow:  (tenantId: string, id: string) =>
    apiClient.delete(`/api/admin/integrations/n8n/workflows/${id}`, tenantId),
  saveConnection:  (tenantId: string, data: { hostUrl: string; apiKey: string; environment: string }) =>
    apiClient.put('/api/admin/integrations/n8n/connection', data, tenantId),
  testConnection:  (tenantId: string) =>
    apiClient.post('/api/admin/integrations/n8n/connection/test', {}, tenantId),
}

/* ── Event logs ── */
export const adminLogService = {
  getAll:   (tenantId: string, source?: string) =>
    apiClient.get<EventLog[]>(`/api/admin/logs${source ? `?source=${source}` : ''}`, tenantId),
  clear:    (tenantId: string) => apiClient.delete('/api/admin/logs', tenantId),
  export:   (tenantId: string) => apiClient.get('/api/admin/logs/export', tenantId),
}

/* ── Settings ── */
export const adminSettingsService = {
  getPricing:    (tenantId: string) => apiClient.get<any>('/api/admin/settings/pricing', tenantId),
  savePricing:   (tenantId: string, data: any) => apiClient.put('/api/admin/settings/pricing', data, tenantId),
  getNotifs:     (tenantId: string) => apiClient.get<Record<string, boolean>>('/api/admin/settings/notifications', tenantId),
  saveNotifs:    (tenantId: string, data: Record<string, boolean>) => apiClient.put('/api/admin/settings/notifications', data, tenantId),
  getBilling:    (tenantId: string) => apiClient.get<any>('/api/admin/settings/billing', tenantId),
  requestPayout: (tenantId: string) => apiClient.post('/api/admin/settings/billing/payout', {}, tenantId),
}

/* ── AI Insights ── */
export const aiInsightsService = {
  getWeeklyDigest: (tid: string) =>
    apiClient.get<WeeklyInsight[]>('/api/admin/ai-insights/digest', tid),
  sendMessage: (tid: string, messages: AiMessage[]) =>
    apiClient.post<{ reply: string }>('/api/admin/ai-insights/chat', { messages }, tid),
}

/* ── Promo Codes ── */
export const promoCodeService = {
  getAll:     (tid: string) =>
    apiClient.get<PromoCode[]>('/api/admin/promo-codes', tid),
  create:     (tid: string, data: Partial<PromoCode>) =>
    apiClient.post<PromoCode>('/api/admin/promo-codes', data, tid),
  update:     (tid: string, code: string, data: Partial<PromoCode>) =>
    apiClient.patch<PromoCode>(`/api/admin/promo-codes/${code}`, data, tid),
  bulkGenerate: (tid: string, req: BulkGenerateRequest) =>
    apiClient.post<{ codes: string[] }>('/api/admin/promo-codes/bulk', req, tid),
  getAbTests: (tid: string) =>
    apiClient.get<AbTest[]>('/api/admin/promo-codes/ab-tests', tid),
  createAbTest: (tid: string, data: Partial<AbTest>) =>
    apiClient.post<AbTest>('/api/admin/promo-codes/ab-tests', data, tid),
  declareWinner: (tid: string, testName: string, winner: string) =>
    apiClient.post(`/api/admin/promo-codes/ab-tests/${encodeURIComponent(testName)}/winner`, { winner }, tid),
}

/* ── Waitlist ── */
export const waitlistService = {
  getAll:     (tid: string, filter?: string) =>
    apiClient.get<WaitlistLead[]>(`/api/admin/waitlist${filter ? `?status=${filter}` : ''}`, tid),
  invite:     (tid: string, ids: string[]) =>
    apiClient.post('/api/admin/waitlist/invite', { ids }, tid),
  bulkInvite: (tid: string, filter?: string) =>
    apiClient.post('/api/admin/waitlist/bulk-invite', { filter }, tid),
  import:     (tid: string, csv: string, source: string) =>
    apiClient.post('/api/admin/waitlist/import', { csv, source }, tid),
  getSources: (tid: string) =>
    apiClient.get<LeadSourceStat[]>('/api/admin/waitlist/sources', tid),
}

/* ── Notification Center ── */
export const notificationService = {
  getAll:      (tid: string) =>
    apiClient.get<AdminNotification[]>('/api/admin/notifications', tid),
  markRead:    (tid: string, id: number) =>
    apiClient.patch(`/api/admin/notifications/${id}/read`, {}, tid),
  markAllRead: (tid: string) =>
    apiClient.post('/api/admin/notifications/read-all', {}, tid),
}
