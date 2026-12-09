// src/whitelabel/hooks/index.ts
// All whitelabel data hooks. Services only — no raw API calls from components.
// useAuth() and useTenant() from platform lib, not redefined here.

'use client'
import { useState, useEffect, useCallback } from 'react'
import { useTenant } from '@/lib/tenant-context'
import {
  wlOverviewService, wlPartnerService, wlBillingService,
  wlOnboardingService, wlThemeService, wlDomainService,
  wlMembersService, wlFeaturesService, wlApiService,
  wlTicketService, wlSettingsService,
  wlAnalyticsService, wlCommissionService, wlCommsService, wlContractService,
} from '@/whitelabel/services'
import type { WLFeatureFlag } from '@/whitelabel/types'

// ─── Generic async hook ───────────────────────────────────────────────────────
function useAsync<T>(fetcher: (tenantId: string) => Promise<T>, deps: unknown[] = []) {
  const { tenant } = useTenant()
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!tenant?.id) return
    setLoading(true); setError(null)
    fetcher(tenant.id)
      .then(setData)
      .catch(e => setError(e.message ?? 'Unknown error'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.id, ...deps])

  return { data, loading, error, setData }
}

// ─── Overview ─────────────────────────────────────────────────────────────────
export function useWLOverview() {
  const stats    = useAsync(wlOverviewService.getStats)
  const activity = useAsync(wlOverviewService.getActivity)
  return { stats, activity }
}

// ─── Partners ─────────────────────────────────────────────────────────────────
export function useWLPartners(filter = '') {
  return useAsync(t => wlPartnerService.getAll(t, filter || undefined), [filter])
}

// ─── Billing ──────────────────────────────────────────────────────────────────
export function useWLBilling(filter = '') {
  const { data, loading, error } = useAsync(t => wlBillingService.getAll(t, filter || undefined), [filter])
  const { tenant } = useTenant()

  const retryPayment = useCallback(async (partnerId: string) => {
    if (!tenant?.id) return
    await wlBillingService.retry(tenant.id, partnerId)
  }, [tenant?.id])

  return { data, loading, error, retryPayment }
}

// ─── Onboarding ───────────────────────────────────────────────────────────────
export function useWLOnboarding() {
  const { data, loading, error, setData } = useAsync(wlOnboardingService.getAll)
  const { tenant } = useTenant()

  const recheckDns = useCallback(async (partnerId: string) => {
    if (!tenant?.id) return
    await wlOnboardingService.recheckDns(tenant.id, partnerId)
  }, [tenant?.id])

  const sendInstructions = useCallback(async (partnerId: string) => {
    if (!tenant?.id) return
    await wlOnboardingService.sendInstructions(tenant.id, partnerId)
  }, [tenant?.id])

  return { data, loading, error, recheckDns, sendInstructions }
}

// ─── Themes ───────────────────────────────────────────────────────────────────
export function useWLThemes() {
  const { data, loading, error, setData } = useAsync(wlThemeService.getAll)
  const { tenant } = useTenant()

  const save = useCallback(async (partnerId: string, patch: any) => {
    if (!tenant?.id) return
    const updated = await wlThemeService.save(tenant.id, partnerId, patch)
    setData(prev => prev?.map(t => t.partnerId === partnerId ? { ...t, ...updated } : t) ?? null)
  }, [tenant?.id, setData])

  const pushLive = useCallback(async (partnerId: string) => {
    if (!tenant?.id) return
    await wlThemeService.pushLive(tenant.id, partnerId)
    setData(prev => prev?.map(t => t.partnerId === partnerId ? { ...t, liveStatus: 'Live' } : t) ?? null)
  }, [tenant?.id, setData])

  return { data, loading, error, save, pushLive }
}

// ─── Domains ──────────────────────────────────────────────────────────────────
export function useWLDomains() {
  const { data, loading, error, setData } = useAsync(wlDomainService.getAll)
  const { tenant } = useTenant()

  const verify = useCallback(async (partnerId: string) => {
    if (!tenant?.id) return
    await wlDomainService.verify(tenant.id, partnerId)
  }, [tenant?.id])

  return { data, loading, error, verify }
}

// ─── Members ──────────────────────────────────────────────────────────────────
export function useWLMembers() {
  return useAsync(wlMembersService.getAll)
}

// ─── Feature Flags ────────────────────────────────────────────────────────────
export function useWLFeatures() {
  const { data, loading, error, setData } = useAsync(wlFeaturesService.getAll)
  const { tenant } = useTenant()

  const toggle = useCallback(async (featureId: string, enabled: boolean) => {
    if (!tenant?.id) return
    await wlFeaturesService.toggle(tenant.id, featureId, enabled)
    setData(prev =>
      (prev as WLFeatureFlag[])?.map(f => f.id === featureId ? { ...f, enabled } : f) ?? null
    )
  }, [tenant?.id, setData])

  return { data: data as WLFeatureFlag[] | null, loading, error, toggle }
}

// ─── API Keys ─────────────────────────────────────────────────────────────────
export function useWLApiKeys() {
  const { data, loading, error } = useAsync(wlApiService.getAll)
  const { tenant } = useTenant()

  const rotate = useCallback(async (partnerId: string) => {
    if (!tenant?.id) return
    return wlApiService.rotate(tenant.id, partnerId)
  }, [tenant?.id])

  return { data, loading, error, rotate }
}

// ─── Tickets ──────────────────────────────────────────────────────────────────
export function useWLTickets() {
  const { data, loading, error, setData } = useAsync(wlTicketService.getAll)
  const { tenant } = useTenant()

  const resolve = useCallback(async (id: string) => {
    if (!tenant?.id) return
    await wlTicketService.resolve(tenant.id, id)
    setData(prev => (prev as any[])?.map(t => t.id === id ? { ...t, status: 'Resolved' } : t) ?? null)
  }, [tenant?.id, setData])

  return { data, loading, error, resolve }
}

// ─── Settings ─────────────────────────────────────────────────────────────────
export function useWLSettings() {
  const { data, loading, error } = useAsync(wlSettingsService.get)
  const { tenant } = useTenant()

  const save = useCallback(async (patch: any) => {
    if (!tenant?.id) return
    return wlSettingsService.save(tenant.id, patch)
  }, [tenant?.id])

  return { data, loading, error, save }
}

// ─── Analytics ────────────────────────────────────────────────────────────────
export function useWLAnalytics() {
  const { data, loading, error } = useAsync(wlAnalyticsService.getAll)
  const { tenant } = useTenant()

  const exportReport = useCallback(async () => {
    if (!tenant?.id) return
    return wlAnalyticsService.exportReport(tenant.id)
  }, [tenant?.id])

  return { data, loading, error, exportReport }
}

// ─── Commissions ─────────────────────────────────────────────────────────────
export function useWLCommissions() {
  const earned  = useAsync(wlCommissionService.getEarned)
  const history = useAsync(wlCommissionService.getHistory)
  const rates   = useAsync(wlCommissionService.getRateSchedule)
  const { tenant } = useTenant()

  const payPending = useCallback(async () => {
    if (!tenant?.id) return
    return wlCommissionService.payPending(tenant.id)
  }, [tenant?.id])

  return { earned, history, rates, payPending }
}

// ─── Comms Hub ────────────────────────────────────────────────────────────────
export function useWLComms() {
  const sent   = useAsync(wlCommsService.getSent)
  const drafts = useAsync(wlCommsService.getDrafts)
  const { tenant } = useTenant()

  const send = useCallback(async (msg: any) => {
    if (!tenant?.id) return
    return wlCommsService.send(tenant.id, msg)
  }, [tenant?.id])

  const saveDraft = useCallback(async (msg: any) => {
    if (!tenant?.id) return
    return wlCommsService.saveDraft(tenant.id, msg)
  }, [tenant?.id])

  const schedule = useCallback(async (msg: any) => {
    if (!tenant?.id) return
    return wlCommsService.schedule(tenant.id, msg)
  }, [tenant?.id])

  return { sent, drafts, send, saveDraft, schedule }
}

// ─── Contracts ────────────────────────────────────────────────────────────────
export function useWLContracts() {
  const { data, loading, error } = useAsync(wlContractService.getAll)
  const { tenant } = useTenant()

  const requestDpa = useCallback(async (partnerId: string) => {
    if (!tenant?.id) return
    return wlContractService.requestDpa(tenant.id, partnerId)
  }, [tenant?.id])

  const startRenewal = useCallback(async (partnerId: string) => {
    if (!tenant?.id) return
    return wlContractService.startRenewal(tenant.id, partnerId)
  }, [tenant?.id])

  const downloadDoc = useCallback(async (partnerId: string, filename: string) => {
    if (!tenant?.id) return
    return wlContractService.downloadDoc(tenant.id, partnerId, filename)
  }, [tenant?.id])

  return { data, loading, error, requestDpa, startRenewal, downloadDoc }
}
