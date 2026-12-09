import type { Plan } from '@/modules/entitlements'
import type { MarketplaceProduct } from './types'

export function isPlanUnlocked(product: MarketplaceProduct, plan: Plan | null | undefined): boolean {
  if (!plan) return false
  return (product.planUnlocks ?? []).includes(plan)
}

export function requiresHigherPlan(product: MarketplaceProduct, plan: Plan | null | undefined): boolean {
  if (!product.planUnlocks?.length) return false
  if (!plan) return true
  return !product.planUnlocks.includes(plan)
}
