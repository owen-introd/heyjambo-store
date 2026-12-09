import { invokeEdgeApi } from '@/lib/api'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export async function syncProducts(workspaceId: string): Promise<Record<string, unknown>[]> {
  const payload = await invokeEdgeApi<{ products?: unknown[] }>('commerce-hub', {
    action: 'sync_printful_products',
    workspaceId,
  })

  return Array.isArray(payload.products)
    ? payload.products.filter(isRecord)
    : []
}

export async function createOrder(
  workspaceId: string,
  order: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const payload = await invokeEdgeApi<{ order?: unknown }>('commerce-hub', {
    action: 'create_printful_order',
    workspaceId,
    order,
  })

  return isRecord(payload.order) ? payload.order : {}
}

export async function getOrderStatus(
  workspaceId: string,
  printfulOrderId: string,
): Promise<Record<string, unknown>> {
  const payload = await invokeEdgeApi<{ order?: unknown }>('commerce-hub', {
    action: 'get_printful_order_status',
    workspaceId,
    printfulOrderId,
  })

  return isRecord(payload.order) ? payload.order : {}
}
