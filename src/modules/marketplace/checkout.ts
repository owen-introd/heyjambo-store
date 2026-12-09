import { invokePublicEdgeApi } from '@/lib/api'
import type { MarketplaceCatalogResponse, MarketplaceCheckoutStatus, MarketplaceProductAccess } from './types'

export function buildMarketplaceCheckoutBase(): string {
  return '/playbooks/checkout'
}

export function buildMarketplaceCheckoutPath(productSlug: string, extraParams: Record<string, string> = {}): string {
  const params = new URLSearchParams({ product: productSlug, ...extraParams })
  return `${buildMarketplaceCheckoutBase()}?${params.toString()}`
}

export function buildMarketplaceCheckoutUrl(productSlug: string, extraParams: Record<string, string> = {}): string {
  return `${window.location.origin}${buildMarketplaceCheckoutPath(productSlug, extraParams)}`
}

export function buildMarketplaceSuccessUrl(productSlug: string): string {
  return buildMarketplaceCheckoutUrl(productSlug, {
    checkout: 'success',
    session_id: '{CHECKOUT_SESSION_ID}',
  })
}

export function buildMarketplaceCancelUrl(productSlug: string): string {
  return buildMarketplaceCheckoutUrl(productSlug, {
    checkout: 'cancelled',
  })
}

export async function fetchMarketplaceCatalog(): Promise<MarketplaceCatalogResponse> {
  return invokePublicEdgeApi<MarketplaceCatalogResponse>('playbook-checkout', {
    action: 'catalog',
  })
}

export async function createMarketplaceCheckoutSession(params: {
  slug: string
  email: string
  customerName?: string
  source?: string
  successUrl?: string
  cancelUrl?: string
}) {
  return invokePublicEdgeApi<{ success?: boolean; url?: string; sessionId?: string }>('playbook-checkout', {
    action: 'create_checkout_session',
    slug: params.slug,
    email: params.email,
    customerName: params.customerName ?? '',
    source: params.source ?? 'marketplace',
    successUrl: params.successUrl ?? buildMarketplaceSuccessUrl(params.slug),
    cancelUrl: params.cancelUrl ?? buildMarketplaceCancelUrl(params.slug),
  })
}

export async function createMarketplaceCheckoutSessionWithBump(params: {
  slug: string
  email: string
  customerName?: string
  source?: string
  successUrl?: string
  cancelUrl?: string
}) {
  return invokePublicEdgeApi<{ success?: boolean; url?: string; sessionId?: string }>('playbook-checkout', {
    action: 'create_checkout_session_with_bump',
    slug: params.slug,
    email: params.email,
    customerName: params.customerName ?? '',
    source: params.source ?? 'marketplace',
    successUrl: params.successUrl ?? buildMarketplaceSuccessUrl(params.slug),
    cancelUrl: params.cancelUrl ?? buildMarketplaceCancelUrl(params.slug),
  })
}

export async function getMarketplaceCheckoutStatus(sessionId: string): Promise<MarketplaceCheckoutStatus> {
  return invokePublicEdgeApi<MarketplaceCheckoutStatus>('playbook-checkout', {
    action: 'checkout_status',
    sessionId,
  })
}

export async function getMarketplaceAccess(params: {
  slug: string
  workspaceId?: string | null
}): Promise<MarketplaceProductAccess> {
  return invokePublicEdgeApi<MarketplaceProductAccess>(
    'playbook-checkout',
    {
      action: 'product_access',
      slug: params.slug,
      workspaceId: params.workspaceId ?? null,
    },
    { includeAuth: true },
  )
}
