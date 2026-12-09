import { brand } from '@/config/brand'
import { invokeEdgeApi } from '@/lib/api'
import type { AffiliateCommerceSummary, CommerceProduct, ResellerProfile } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function buildStoreReferralLink(
  referralCode: string | null,
  options: { productId?: string | null; campaign?: string | null } = {},
): string | null {
  if (!referralCode) return null
  const params = new URLSearchParams()
  params.set('ref', referralCode)
  if (options.productId) params.set('product', options.productId)
  if (options.campaign) params.set('campaign', options.campaign)
  return `${brand.appUrl.replace(/\/+$/, '')}/store?${params.toString()}`
}

export function buildProductShareLinks(referralCode: string | null, products: CommerceProduct[]): AffiliateCommerceSummary['shareLinks'] {
  if (!referralCode) return []
  return products.slice(0, 4).map((product) => ({
    productId: product.id,
    title: product.title,
    url: buildStoreReferralLink(referralCode, {
      productId: product.id,
      campaign: `commerce-${product.handle || product.id}`,
    }) || '',
  }))
}

export function createEmptyAffiliateSummary(): AffiliateCommerceSummary {
  return {
    referralCode: null,
    referralLink: null,
    loading: false,
    error: null,
    shares: 0,
    clicks: 0,
    conversions: 0,
    revenueCents: 0,
    commissionCents: 0,
    paidCommissionCents: 0,
    pendingCommissionCents: 0,
    conversionRate: 0,
    payoutStatus: 'No payouts yet',
    topProducts: [],
    leaderboard: [],
    shareLinks: [],
  }
}

function normalizeResellerProfile(value: unknown): ResellerProfile | null {
  if (!isRecord(value)) return null
  return {
    id: typeof value.id === 'string' ? value.id : null,
    brandName: toText(value.brandName),
    domain: toText(value.domain),
    logoUrl: toText(value.logoUrl),
    markupPercentage: toNumber(value.markupPercentage),
    pricingOverrides: isRecord(value.pricingOverrides)
      ? Object.fromEntries(
          Object.entries(value.pricingOverrides).map(([key, amount]) => [key, toNumber(amount)]),
        )
      : {},
    createdAt: toText(value.createdAt),
    updatedAt: toText(value.updatedAt),
  }
}

export async function getResellerProfile(workspaceId: string): Promise<ResellerProfile | null> {
  const payload = await invokeEdgeApi<{ profile?: unknown }>('commerce-hub', {
    action: 'get_reseller_profile',
    workspaceId,
  })

  return normalizeResellerProfile(payload.profile)
}

export async function saveResellerProfile(workspaceId: string, profile: ResellerProfile): Promise<ResellerProfile | null> {
  const payload = await invokeEdgeApi<{ profile?: unknown }>('commerce-hub', {
    action: 'save_reseller_profile',
    workspaceId,
    profile,
  })

  return normalizeResellerProfile(payload.profile)
}
