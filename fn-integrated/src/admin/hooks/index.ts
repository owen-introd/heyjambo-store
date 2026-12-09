// src/admin/hooks/index.ts
// All admin hooks. Use services exclusively — never raw fetch/apiClient directly from components.
// useAuth() and useTenant() are imported from platform lib, not redefined here.

'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '@/lib/auth-context'
import { useTenant } from '@/lib/tenant-context'
import {
  adminDashboardService, adminRevenueService, adminPlansService,
  adminTemplateService, adminPlaybookService, adminApparelService,
  adminOrderService, adminCouponService, adminUserService,
  adminSubscriberService, adminAffiliateService,
  adminSocialService, adminNewsletterService,
  adminMakeService, adminN8nService,
  adminLogService, adminSettingsService,
  aiInsightsService, promoCodeService, waitlistService, notificationService,
} from '@/admin/services'
import type { AutomationFlow, EventLog } from '@/admin/types'

// ─── Generic async hook ───────────────────────────────────────────────────────
function useAsync<T>(
  fetcher: (tenantId: string) => Promise<T>,
  deps: unknown[] = []
) {
  const { tenant } = useTenant()
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!tenant?.id) return
    setLoading(true)
    setError(null)
    fetcher(tenant.id)
      .then(setData)
      .catch(e => setError(e.message ?? 'Unknown error'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.id, ...deps])

  return { data, loading, error, setData }
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export function useAdminDashboard() {
  const stats   = useAsync(adminDashboardService.getStats)
  const orders  = useAsync(adminDashboardService.getRecentOrders)
  const activity = useAsync(adminDashboardService.getActivityFeed)
  return { stats, orders, activity }
}

// ─── Revenue ──────────────────────────────────────────────────────────────────
export function useAdminRevenue() {
  return useAsync(adminRevenueService.getSummary)
}

// ─── Plans ────────────────────────────────────────────────────────────────────
export function useAdminPlans() {
  const { data, loading, error, setData } = useAsync(adminPlansService.getAll)
  const { tenant } = useTenant()
  const update = useCallback(async (planId: string, patch: any) => {
    if (!tenant?.id) return
    const updated = await adminPlansService.updatePlan(tenant.id, planId, patch)
    setData(prev => prev?.map((p: any) => p.id === planId ? { ...p, ...updated } : p) ?? null)
  }, [tenant?.id, setData])
  return { data, loading, error, update }
}

// ─── Templates ────────────────────────────────────────────────────────────────
export function useAdminTemplates() {
  return useAsync(adminTemplateService.getAll)
}

// ─── Playbooks ────────────────────────────────────────────────────────────────
export function useAdminPlaybooks() {
  return useAsync(adminPlaybookService.getAll)
}

// ─── Apparel ──────────────────────────────────────────────────────────────────
export function useAdminApparel() {
  return useAsync(adminApparelService.getAll)
}

// ─── Orders ───────────────────────────────────────────────────────────────────
export function useAdminOrders(filter = 'All') {
  return useAsync(t => adminOrderService.getAll(t, filter), [filter])
}

// ─── Coupons ──────────────────────────────────────────────────────────────────
export function useAdminCoupons() {
  const { data, loading, error, setData } = useAsync(adminCouponService.getAll)
  const { tenant } = useTenant()
  const create = useCallback(async (coupon: any) => {
    if (!tenant?.id) return
    const created = await adminCouponService.create(tenant.id, coupon)
    setData(prev => [...(prev ?? []), created as any])
  }, [tenant?.id, setData])
  const remove = useCallback(async (code: string) => {
    if (!tenant?.id) return
    await adminCouponService.remove(tenant.id, code)
    setData(prev => prev?.filter((c: any) => c.code !== code) ?? null)
  }, [tenant?.id, setData])
  return { data, loading, error, create, remove }
}

// ─── Users ────────────────────────────────────────────────────────────────────
export function useAdminUsers() {
  return useAsync(adminUserService.getAll)
}

// ─── Subscribers ──────────────────────────────────────────────────────────────
export function useAdminSubscribers() {
  const { data, loading, error, setData } = useAsync(adminSubscriberService.getAll)
  const { tenant } = useTenant()
  const toggle = useCallback(async (id: string, active: boolean) => {
    if (!tenant?.id) return
    await adminSubscriberService.toggleSequence(tenant.id, id, active)
    setData(prev => prev?.map((s: any) => s.id === id ? { ...s, status: active ? 'Live' : 'Paused' } : s) ?? null)
  }, [tenant?.id, setData])
  return { data, loading, error, toggle }
}

// ─── Affiliates ───────────────────────────────────────────────────────────────
export function useAdminAffiliates() {
  return useAsync(adminAffiliateService.getAll)
}

export function useAdminAffiliatePortal() {
  const affiliates = useAsync(adminAffiliateService.getAll)
  const payouts    = useAsync(adminAffiliateService.getPayouts)
  const apps       = useAsync(adminAffiliateService.getApplications)
  const { tenant } = useTenant()

  const createLink = useCallback(async (affiliateId: string, data: { label: string; channel: string }) => {
    if (!tenant?.id) return
    return adminAffiliateService.createLink(tenant.id, affiliateId, data)
  }, [tenant?.id])

  const payOne = useCallback(async (payoutId: string) => {
    if (!tenant?.id) return
    return adminAffiliateService.payOne(tenant.id, payoutId)
  }, [tenant?.id])

  const payAll = useCallback(async () => {
    if (!tenant?.id) return
    return adminAffiliateService.payAll(tenant.id)
  }, [tenant?.id])

  const approveApp = useCallback(async (id: string) => {
    if (!tenant?.id) return
    await adminAffiliateService.approveApp(tenant.id, id)
  }, [tenant?.id])

  const rejectApp = useCallback(async (id: string) => {
    if (!tenant?.id) return
    await adminAffiliateService.rejectApp(tenant.id, id)
  }, [tenant?.id])

  const updateRate = useCallback(async (channel: string, rate: number) => {
    if (!tenant?.id) return
    return adminAffiliateService.updateRate(tenant.id, channel, rate)
  }, [tenant?.id])

  return { affiliates, payouts, apps, createLink, payOne, payAll, approveApp, rejectApp, updateRate }
}

// ─── Social Integrations ─────────────────────────────────────────────────────
export function useAdminSocial() {
  const { data, loading, error, setData } = useAsync(adminSocialService.getAll)
  const { tenant } = useTenant()

  const save = useCallback(async (platform: string, patch: any) => {
    if (!tenant?.id) return
    await adminSocialService.save(tenant.id, platform, patch)
    setData(prev => prev ? { ...prev, [platform]: { ...prev[platform], ...patch } } : null)
  }, [tenant?.id, setData])

  const toggle = useCallback(async (platform: string, on: boolean) => {
    if (!tenant?.id) return
    await adminSocialService.toggle(tenant.id, platform, on)
    setData(prev => prev ? { ...prev, [platform]: { ...prev[platform], on } } : null)
  }, [tenant?.id, setData])

  const test = useCallback(async (platform: string) => {
    if (!tenant?.id) return null
    return adminSocialService.test(tenant.id, platform)
  }, [tenant?.id])

  const publish = useCallback(async (platforms: string[], text: string, scheduleAt?: string) => {
    if (!tenant?.id) return
    return adminSocialService.publish(tenant.id, platforms, text, scheduleAt)
  }, [tenant?.id])

  return { data, loading, error, save, toggle, test, publish }
}

// ─── Newsletter Integrations ─────────────────────────────────────────────────
export function useAdminNewsletter() {
  const { data, loading, error, setData } = useAsync(adminNewsletterService.getAll)
  const { tenant } = useTenant()

  const save = useCallback(async (platform: string, patch: any) => {
    if (!tenant?.id) return
    await adminNewsletterService.save(tenant.id, platform, patch)
    setData(prev => prev ? { ...prev, [platform]: { ...prev[platform], ...patch, status: 'connected' } } : null)
  }, [tenant?.id, setData])

  const toggle = useCallback(async (platform: string, on: boolean) => {
    if (!tenant?.id) return
    await adminNewsletterService.toggle(tenant.id, platform, on)
    setData(prev => prev ? { ...prev, [platform]: { ...prev[platform], on } } : null)
  }, [tenant?.id, setData])

  return { data, loading, error, save, toggle }
}

// ─── Make.com Scenarios ───────────────────────────────────────────────────────
export function useAdminMake() {
  const { data, loading, error, setData } = useAsync(adminMakeService.getScenarios)
  const { tenant } = useTenant()

  const toggle = useCallback(async (id: string) => {
    if (!tenant?.id || !data) return
    const item = (data as AutomationFlow[]).find(s => s.id === id)
    if (!item) return
    const next: 'active' | 'paused' = item.status === 'active' ? 'paused' : 'active'
    await adminMakeService.toggleScenario(tenant.id, id, next)
    setData(prev => (prev as AutomationFlow[])?.map(s => s.id === id ? { ...s, status: next } : s) ?? null)
  }, [tenant?.id, data, setData])

  const run = useCallback(async (id: string) => {
    if (!tenant?.id) return
    await adminMakeService.runScenario(tenant.id, id)
    setData(prev => (prev as AutomationFlow[])?.map(s => s.id === id ? { ...s, runs: s.runs + 1, lastRun: 'Just now' } : s) ?? null)
  }, [tenant?.id, setData])

  const remove = useCallback(async (id: string) => {
    if (!tenant?.id) return
    await adminMakeService.deleteScenario(tenant.id, id)
    setData(prev => (prev as AutomationFlow[])?.filter(s => s.id !== id) ?? null)
  }, [tenant?.id, setData])

  const create = useCallback(async (scenario: Pick<AutomationFlow, 'name' | 'trigger' | 'action'>) => {
    if (!tenant?.id) return
    const created = await adminMakeService.createScenario(tenant.id, scenario)
    setData(prev => [...((prev as AutomationFlow[]) ?? []), created as AutomationFlow])
  }, [tenant?.id, setData])

  return { data: data as AutomationFlow[] | null, loading, error, toggle, run, remove, create }
}

// ─── n8n Workflows ────────────────────────────────────────────────────────────
export function useAdminN8n() {
  const { data, loading, error, setData } = useAsync(adminN8nService.getWorkflows)
  const { tenant } = useTenant()

  const toggle = useCallback(async (id: string) => {
    if (!tenant?.id || !data) return
    const item = (data as AutomationFlow[]).find(w => w.id === id)
    if (!item) return
    const next: 'active' | 'paused' = item.status === 'active' ? 'paused' : 'active'
    await adminN8nService.toggleWorkflow(tenant.id, id, next)
    setData(prev => (prev as AutomationFlow[])?.map(w => w.id === id ? { ...w, status: next } : w) ?? null)
  }, [tenant?.id, data, setData])

  const run = useCallback(async (id: string) => {
    if (!tenant?.id) return
    await adminN8nService.runWorkflow(tenant.id, id)
    setData(prev => (prev as AutomationFlow[])?.map(w => w.id === id ? { ...w, runs: w.runs + 1, lastRun: 'Just now' } : w) ?? null)
  }, [tenant?.id, setData])

  const remove = useCallback(async (id: string) => {
    if (!tenant?.id) return
    await adminN8nService.deleteWorkflow(tenant.id, id)
    setData(prev => (prev as AutomationFlow[])?.filter(w => w.id !== id) ?? null)
  }, [tenant?.id, setData])

  const create = useCallback(async (workflow: Pick<AutomationFlow, 'name' | 'trigger' | 'action'>) => {
    if (!tenant?.id) return
    const created = await adminN8nService.createWorkflow(tenant.id, workflow)
    setData(prev => [...((prev as AutomationFlow[]) ?? []), created as AutomationFlow])
  }, [tenant?.id, setData])

  return { data: data as AutomationFlow[] | null, loading, error, toggle, run, remove, create }
}

// ─── Event logs ───────────────────────────────────────────────────────────────
export function useAdminLogs(source = 'all') {
  const { data, loading, error, setData } = useAsync(
    t => adminLogService.getAll(t, source === 'all' ? undefined : source),
    [source]
  )
  const { tenant } = useTenant()

  const clear = useCallback(async () => {
    if (!tenant?.id) return
    await adminLogService.clear(tenant.id)
    setData([])
  }, [tenant?.id, setData])

  return { data: data as EventLog[] | null, loading, error, clear }
}

// ─── Settings ─────────────────────────────────────────────────────────────────
export function useAdminSettings() {
  const pricing  = useAsync(adminSettingsService.getPricing)
  const notifs   = useAsync(adminSettingsService.getNotifs)
  const billing  = useAsync(adminSettingsService.getBilling)
  const { tenant } = useTenant()

  const savePricing = useCallback(async (data: any) => {
    if (!tenant?.id) return
    await adminSettingsService.savePricing(tenant.id, data)
  }, [tenant?.id])

  const saveNotifs = useCallback(async (data: Record<string, boolean>) => {
    if (!tenant?.id) return
    await adminSettingsService.saveNotifs(tenant.id, data)
  }, [tenant?.id])

  const requestPayout = useCallback(async () => {
    if (!tenant?.id) return
    return adminSettingsService.requestPayout(tenant.id)
  }, [tenant?.id])

  return { pricing, notifs, billing, savePricing, saveNotifs, requestPayout }
}

// ─── Toast (UI-only, no service) ─────────────────────────────────────────────
export function useToast() {
  const [msg, setMsg] = useState('')
  const [visible, setVisible] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const toast = useCallback((m: string) => {
    if (timer.current) clearTimeout(timer.current)
    setMsg(m); setVisible(true)
    timer.current = setTimeout(() => setVisible(false), 2600)
  }, [])

  return { toast, msg, visible }
}

// ─── AI Insights ─────────────────────────────────────────────────────────────
export function useAdminAiInsights() {
  const { tenant } = useTenant()
  const [digest, setDigest] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!tenant?.id) return
    aiInsightsService.getWeeklyDigest(tenant.id)
      .then(setDigest)
      .catch(() => setDigest(null))
      .finally(() => setLoading(false))
  }, [tenant?.id])

  return { digest, loading }
}

// ─── Promo Codes ─────────────────────────────────────────────────────────────
export function useAdminPromoCodes() {
  const { tenant } = useTenant()
  const [data, setData] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!tenant?.id) return
    promoCodeService.getAll(tenant.id)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [tenant?.id])

  const bulkGenerate = useCallback(async (req: any) => {
    if (!tenant?.id) return null
    return promoCodeService.bulkGenerate(tenant.id, req)
  }, [tenant?.id])

  return { data, loading, bulkGenerate }
}

// ─── Waitlist ─────────────────────────────────────────────────────────────────
export function useAdminWaitlist(filter = '') {
  const { tenant } = useTenant()
  const [data, setData] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!tenant?.id) return
    waitlistService.getAll(tenant.id, filter || undefined)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [tenant?.id, filter])

  const invite = useCallback(async (ids: string[]) => {
    if (!tenant?.id) return
    await waitlistService.invite(tenant.id, ids)
    setData(prev => (prev as any[])?.map(l => ids.includes(l.id) ? { ...l, status: 'Invited' } : l) ?? null)
  }, [tenant?.id])

  const bulkInvite = useCallback(async (f?: string) => {
    if (!tenant?.id) return
    await waitlistService.bulkInvite(tenant.id, f)
  }, [tenant?.id])

  return { data, loading, invite, bulkInvite }
}

// ─── Notifications ────────────────────────────────────────────────────────────
export function useAdminNotifications() {
  const { tenant } = useTenant()
  const [data, setData] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!tenant?.id) return
    notificationService.getAll(tenant.id)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [tenant?.id])

  const markRead = useCallback(async (id: number) => {
    if (!tenant?.id) return
    await notificationService.markRead(tenant.id, id)
    setData(prev => (prev as any[])?.map(n => n.id === id ? { ...n, read: true } : n) ?? null)
  }, [tenant?.id])

  const markAllRead = useCallback(async () => {
    if (!tenant?.id) return
    await notificationService.markAllRead(tenant.id)
    setData(prev => (prev as any[])?.map(n => ({ ...n, read: true })) ?? null)
  }, [tenant?.id])

  return { data, loading, markRead, markAllRead }
}
