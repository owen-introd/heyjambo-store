export type JsonRecord = Record<string, unknown>

export function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function toText(value: unknown, fallback = '', maxLength = 500): string {
  if (typeof value !== 'string') return fallback
  return value.trim().slice(0, maxLength)
}

export function toInteger(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value)
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return Math.trunc(parsed)
  }
  return fallback
}

export function toFloat(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

export function centsFromMoney(value: unknown): number {
  const amount = toFloat(value, 0)
  return Math.max(0, Math.round(amount * 100))
}

export function centsToCurrency(cents: number, currency = 'USD'): string {
  const normalizedCurrency = toText(currency, 'USD', 8).toUpperCase() || 'USD'
  const dollars = Number.isFinite(cents) ? cents / 100 : 0
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: normalizedCurrency,
      maximumFractionDigits: 2,
    }).format(dollars)
  } catch {
    return `${normalizedCurrency} ${(dollars || 0).toFixed(2)}`
  }
}

export function normalizeShopDomain(value: unknown): string {
  const raw = toText(value, '', 255).toLowerCase()
  if (!raw) return ''
  const withoutProtocol = raw.replace(/^https?:\/\//, '')
  return withoutProtocol.replace(/\/+$/, '')
}

export function createInlineDataUrl(content: string, mimeType = 'text/plain;charset=utf-8'): string {
  return `data:${mimeType},${encodeURIComponent(content)}`
}

export function toRecordArray(value: unknown): JsonRecord[] {
  return Array.isArray(value) ? value.filter(isRecord) : []
}

export function extractAttributeMap(value: unknown): Record<string, string> {
  const result: Record<string, string> = {}

  if (Array.isArray(value)) {
    for (const item of value) {
      if (!isRecord(item)) continue
      const key = toText(item.key, '', 120)
      if (!key) continue
      result[key] = toText(item.value, '', 500)
    }
    return result
  }

  if (isRecord(value)) {
    for (const [key, entry] of Object.entries(value)) {
      const normalizedKey = toText(key, '', 120)
      if (!normalizedKey) continue
      result[normalizedKey] = toText(entry, '', 500)
    }
  }

  return result
}

function describeLineItem(line: JsonRecord, currency: string): string {
  const title = toText(line.title, 'Product', 160)
  const variantTitle = toText(line.variantTitle, '', 120)
  const quantity = Math.max(1, toInteger(line.quantity, 1))
  const amount = toInteger(line.totalAmountCents, toInteger(line.amountCents, 0))
  const detail = variantTitle && variantTitle.toLowerCase() !== 'default title'
    ? `${title} (${variantTitle})`
    : title
  return `- ${detail} x${quantity} · ${centsToCurrency(amount, currency)}`
}

export function buildCommerceOrderMarkdown(order: {
  id: string
  status: string
  amount: number
  currency?: string | null
  customerEmail?: string | null
  checkoutUrl?: string | null
  fulfillmentStatus?: string | null
  productId?: string | null
  shopifyOrderId?: string | null
  printfulOrderId?: string | null
  affiliateId?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  lineItems?: JsonRecord[]
}): string {
  const currency = toText(order.currency, 'USD', 8) || 'USD'
  const lines = [
    `# Commerce Order ${order.id}`,
    '',
    `- Status: ${toText(order.status, 'unknown', 120)}`,
    `- Amount: ${centsToCurrency(order.amount, currency)}`,
    `- Customer: ${toText(order.customerEmail, 'Unassigned', 200) || 'Unassigned'}`,
    `- Product: ${toText(order.productId, 'Multiple items', 160) || 'Multiple items'}`,
    `- Shopify Order: ${toText(order.shopifyOrderId, 'Pending', 160) || 'Pending'}`,
    `- Printful Order: ${toText(order.printfulOrderId, 'Not created', 160) || 'Not created'}`,
    `- Fulfillment: ${toText(order.fulfillmentStatus, 'Not started', 120) || 'Not started'}`,
    `- Affiliate: ${toText(order.affiliateId, 'None', 120) || 'None'}`,
    `- Created: ${toText(order.createdAt, '', 120) || 'Unknown'}`,
    `- Updated: ${toText(order.updatedAt, '', 120) || 'Unknown'}`,
  ]

  const checkoutUrl = toText(order.checkoutUrl, '', 1000)
  if (checkoutUrl) {
    lines.push(`- Checkout URL: ${checkoutUrl}`)
  }

  const lineItems = Array.isArray(order.lineItems) ? order.lineItems.filter(isRecord) : []
  if (lineItems.length > 0) {
    lines.push('', '## Items', '')
    for (const item of lineItems) {
      lines.push(describeLineItem(item, currency))
    }
  }

  return lines.join('\n')
}

export async function persistCommerceOrderDocument(
  admin: any,
  order: {
    id: string
    workspaceId: string
    vaultDocumentId?: string | null
    status: string
    amount: number
    currency?: string | null
    customerEmail?: string | null
    checkoutUrl?: string | null
    fulfillmentStatus?: string | null
    productId?: string | null
    shopifyOrderId?: string | null
    printfulOrderId?: string | null
    affiliateId?: string | null
    createdAt?: string | null
    updatedAt?: string | null
    lineItems?: JsonRecord[]
  },
): Promise<string> {
  const markdown = buildCommerceOrderMarkdown(order)
  const payload = {
    workspace_id: order.workspaceId,
    name: `Commerce Order ${order.id}`,
    description: `Commerce transaction ledger for order ${order.id}.`,
    category: 'memory',
    file_path: `inline/commerce-orders/${order.id}.md`,
    file_name: `commerce-order-${order.id}.md`,
    file_size: markdown.length,
    file_type: 'text/markdown',
    public_url: createInlineDataUrl(markdown, 'text/markdown;charset=utf-8'),
  }

  const existingDocumentId = toText(order.vaultDocumentId, '', 120)
  if (existingDocumentId) {
    const { error } = await (admin.from('documents') as any)
      .update(payload)
      .eq('id', existingDocumentId)
      .eq('workspace_id', order.workspaceId)
    if (error) throw new Error(error.message)
    return existingDocumentId
  }

  const { data, error } = await (admin.from('documents') as any)
    .insert(payload)
    .select('id')
    .single()

  if (error || !data?.id) {
    throw new Error(error?.message ?? 'Unable to create vault commerce document')
  }

  return String(data.id)
}
