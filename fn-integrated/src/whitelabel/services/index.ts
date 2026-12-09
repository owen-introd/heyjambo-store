// src/whitelabel/services/index.ts
// All whitelabel API calls go through the shared api-client.
// Zero direct fetch/axios anywhere in this module.

import { apiClient } from '@/lib/api-client'
import type {
  WLPartner, WLBillingRecord, WLOnboardingProgress, WLTheme,
  WLDomain, WLMemberStat, WLFeatureFlag, WLApiKey, WLTicket,
  WLOverviewStats,
  WLClientAnalytic, WLCommissionEvent, WLPaymentHistory, WLCommissionRate,
  WLMessage, WLContract,
} from '@/whitelabel/types'

/* ── Overview ── */
export const wlOverviewService = {
  getStats:    (tid: string) => apiClient.get<WLOverviewStats>('/api/whitelabel/stats', tid),
  getActivity: (tid: string) => apiClient.get<any[]>('/api/whitelabel/activity', tid),
}

/* ── Partners ── */
export const wlPartnerService = {
  getAll:   (tid: string, filter?: string) =>
    apiClient.get<WLPartner[]>(`/api/whitelabel/partners${filter ? `?plan=${filter}` : ''}`, tid),
  getById:  (tid: string, id: string) =>
    apiClient.get<WLPartner>(`/api/whitelabel/partners/${id}`, tid),
  create:   (tid: string, data: Partial<WLPartner>) =>
    apiClient.post<WLPartner>('/api/whitelabel/partners', data, tid),
  update:   (tid: string, id: string, data: Partial<WLPartner>) =>
    apiClient.patch<WLPartner>(`/api/whitelabel/partners/${id}`, data, tid),
  remove:   (tid: string, id: string) =>
    apiClient.delete(`/api/whitelabel/partners/${id}`, tid),
  invite:   (tid: string, data: { email: string; plan: string; name: string }) =>
    apiClient.post('/api/whitelabel/partners/invite', data, tid),
}

/* ── Revenue / Billing ── */
export const wlBillingService = {
  getAll:   (tid: string, filter?: string) =>
    apiClient.get<WLBillingRecord[]>(`/api/whitelabel/billing${filter ? `?plan=${filter}` : ''}`, tid),
  retry:    (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/billing/${partnerId}/retry`, {}, tid),
  export:   (tid: string) =>
    apiClient.get('/api/whitelabel/billing/export', tid),
}

/* ── Onboarding ── */
export const wlOnboardingService = {
  getAll:       (tid: string) =>
    apiClient.get<WLOnboardingProgress[]>('/api/whitelabel/onboarding', tid),
  recheckDns:   (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/onboarding/${partnerId}/check-dns`, {}, tid),
  advanceStep:  (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/onboarding/${partnerId}/advance`, {}, tid),
  sendInstructions: (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/onboarding/${partnerId}/send-instructions`, {}, tid),
}

/* ── Branding / Themes ── */
export const wlThemeService = {
  getAll:   (tid: string) =>
    apiClient.get<WLTheme[]>('/api/whitelabel/themes', tid),
  getById:  (tid: string, partnerId: string) =>
    apiClient.get<WLTheme>(`/api/whitelabel/themes/${partnerId}`, tid),
  save:     (tid: string, partnerId: string, data: Partial<WLTheme>) =>
    apiClient.patch<WLTheme>(`/api/whitelabel/themes/${partnerId}`, data, tid),
  pushLive: (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/themes/${partnerId}/push`, {}, tid),
}

/* ── Domains ── */
export const wlDomainService = {
  getAll:   (tid: string) =>
    apiClient.get<WLDomain[]>('/api/whitelabel/domains', tid),
  verify:   (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/domains/${partnerId}/verify`, {}, tid),
  add:      (tid: string, data: { partnerId: string; domain: string }) =>
    apiClient.post('/api/whitelabel/domains', data, tid),
  remove:   (tid: string, partnerId: string) =>
    apiClient.delete(`/api/whitelabel/domains/${partnerId}`, tid),
}

/* ── Members ── */
export const wlMembersService = {
  getAll:  (tid: string) =>
    apiClient.get<WLMemberStat[]>('/api/whitelabel/members', tid),
  export:  (tid: string) =>
    apiClient.get('/api/whitelabel/members/export', tid),
}

/* ── Feature Flags ── */
export const wlFeaturesService = {
  getAll:  (tid: string) =>
    apiClient.get<WLFeatureFlag[]>('/api/whitelabel/features', tid),
  toggle:  (tid: string, featureId: string, enabled: boolean) =>
    apiClient.patch(`/api/whitelabel/features/${featureId}`, { enabled }, tid),
}

/* ── API Keys & Webhooks ── */
export const wlApiService = {
  getAll:      (tid: string) =>
    apiClient.get<WLApiKey[]>('/api/whitelabel/api-keys', tid),
  rotate:      (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/api-keys/${partnerId}/rotate`, {}, tid),
  generate:    (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/api-keys`, { partnerId }, tid),
  getWebhookLogs: (tid: string, partnerId: string) =>
    apiClient.get(`/api/whitelabel/api-keys/${partnerId}/webhook-logs`, tid),
}

/* ── Support Tickets ── */
export const wlTicketService = {
  getAll:   (tid: string) =>
    apiClient.get<WLTicket[]>('/api/whitelabel/tickets', tid),
  create:   (tid: string, data: Partial<WLTicket>) =>
    apiClient.post('/api/whitelabel/tickets', data, tid),
  update:   (tid: string, id: string, data: Partial<WLTicket>) =>
    apiClient.patch(`/api/whitelabel/tickets/${id}`, data, tid),
  resolve:  (tid: string, id: string) =>
    apiClient.post(`/api/whitelabel/tickets/${id}/resolve`, {}, tid),
}

/* ── Settings ── */
export const wlSettingsService = {
  get:   (tid: string) =>
    apiClient.get<any>('/api/whitelabel/settings', tid),
  save:  (tid: string, data: any) =>
    apiClient.put('/api/whitelabel/settings', data, tid),
}

/* ── Analytics & Reporting ── */
export const wlAnalyticsService = {
  getAll:         (tid: string) =>
    apiClient.get<WLClientAnalytic[]>('/api/whitelabel/analytics', tid),
  getByPartner:   (tid: string, partnerId: string) =>
    apiClient.get<WLClientAnalytic>(`/api/whitelabel/analytics/${partnerId}`, tid),
  exportReport:   (tid: string) =>
    apiClient.get('/api/whitelabel/analytics/export', tid),
}

/* ── Commissions ── */
export const wlCommissionService = {
  getEarned:      (tid: string, period?: string) =>
    apiClient.get<WLCommissionEvent[]>(`/api/whitelabel/commissions/earned${period ? `?period=${period}` : ''}`, tid),
  getHistory:     (tid: string) =>
    apiClient.get<WLPaymentHistory[]>('/api/whitelabel/commissions/history', tid),
  getRateSchedule:(tid: string) =>
    apiClient.get<WLCommissionRate[]>('/api/whitelabel/commissions/rates', tid),
  payPending:     (tid: string) =>
    apiClient.post('/api/whitelabel/commissions/pay', {}, tid),
}

/* ── Comms Hub ── */
export const wlCommsService = {
  getSent:        (tid: string) =>
    apiClient.get<WLMessage[]>('/api/whitelabel/comms/sent', tid),
  getDrafts:      (tid: string) =>
    apiClient.get<WLMessage[]>('/api/whitelabel/comms/drafts', tid),
  send:           (tid: string, msg: Omit<WLMessage, 'id' | 'status'>) =>
    apiClient.post<WLMessage>('/api/whitelabel/comms/send', msg, tid),
  saveDraft:      (tid: string, msg: Omit<WLMessage, 'id' | 'status'>) =>
    apiClient.post<WLMessage>('/api/whitelabel/comms/drafts', msg, tid),
  deleteDraft:    (tid: string, id: string) =>
    apiClient.delete(`/api/whitelabel/comms/drafts/${id}`, tid),
  schedule:       (tid: string, msg: Omit<WLMessage, 'id' | 'status'>) =>
    apiClient.post<WLMessage>('/api/whitelabel/comms/schedule', msg, tid),
}

/* ── Contracts & Legal ── */
export const wlContractService = {
  getAll:         (tid: string) =>
    apiClient.get<WLContract[]>('/api/whitelabel/contracts', tid),
  getByPartner:   (tid: string, partnerId: string) =>
    apiClient.get<WLContract>(`/api/whitelabel/contracts/${partnerId}`, tid),
  requestDpa:     (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/contracts/${partnerId}/request-dpa`, {}, tid),
  startRenewal:   (tid: string, partnerId: string) =>
    apiClient.post(`/api/whitelabel/contracts/${partnerId}/renew`, {}, tid),
  downloadDoc:    (tid: string, partnerId: string, filename: string) =>
    apiClient.get(`/api/whitelabel/contracts/${partnerId}/docs/${encodeURIComponent(filename)}`, tid),
}
