import type { ProductType } from './types'

export function buildProductEntitlementKey(productType: ProductType, slug: string): string {
  return `${productType}:${slug}`
}

export function productTypeFromEntitlementKey(entitlementKey: string): ProductType | null {
  const [productType] = String(entitlementKey || '').trim().split(':')
  if (productType === 'template' || productType === 'playbook' || productType === 'bundle') {
    return productType
  }
  return null
}

export function legacyEntitlementFlagsForSlug(slug: string): {
  hasPlaybook?: boolean
  hasTemplates?: boolean
  hasPro?: boolean
} {
  if (slug === 'founders-nest-pro-monthly') {
    return { hasPro: true }
  }

  if (slug === 'execution-system-2026' || slug === 'foundersnest-templates-bundle') {
    return { hasTemplates: true }
  }

  if (
    slug === 'kpi-tracker' ||
    slug === 'strategic-roadmap' ||
    slug === 'kpi-framework' ||
    slug === 'compliance-checklist' ||
    slug === 'mission-builder' ||
    slug === 'uvp-builder' ||
    slug === 'project-charter' ||
    slug === 'values-worksheet' ||
    slug === 'pipeline-review' ||
    slug === 'growth-map'
  ) {
    return { hasTemplates: true }
  }

  return { hasPlaybook: true }
}
