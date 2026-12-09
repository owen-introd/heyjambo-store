type OptionalPlanTypeQueryResult<T> = {
  data: T | null
  error: unknown
}

function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function isMissingPlanTypeColumnError(error: unknown, tableName?: string): boolean {
  const code = normalizeText((error as { code?: unknown } | null)?.code)
  const message = normalizeText((error as { message?: unknown } | null)?.message)
  if (!message.includes('plan_type') || !message.includes('does not exist')) return false
  if (code && code !== '42703') return false

  const normalizedTable = normalizeText(tableName)
  if (!normalizedTable) return true

  const directColumn = `${normalizedTable}.plan_type`
  if (message.includes(directColumn)) return true

  const aliasedColumnPattern = new RegExp(
    `${escapeRegExp(normalizedTable)}(?:_\\d+)?\\.plan_type`,
  )
  return aliasedColumnPattern.test(message)
}

export async function maybeSingleWithOptionalPlanType<T>(params: {
  tableName: string
  query: (includePlanType: boolean) => Promise<OptionalPlanTypeQueryResult<T>>
}): Promise<{ data: T | null; error: unknown; hasPlanType: boolean }> {
  const withPlanType = await params.query(true)
  if (!withPlanType.error || !isMissingPlanTypeColumnError(withPlanType.error, params.tableName)) {
    return {
      data: withPlanType.data ?? null,
      error: withPlanType.error ?? null,
      hasPlanType: true,
    }
  }

  const withoutPlanType = await params.query(false)
  return {
    data: withoutPlanType.data ?? null,
    error: withoutPlanType.error ?? null,
    hasPlanType: false,
  }
}

export async function listWithOptionalPlanType<T>(params: {
  tableName: string
  query: (includePlanType: boolean) => Promise<{ data: T[] | null; error: unknown }>
}): Promise<{ data: T[]; error: unknown; hasPlanType: boolean }> {
  const withPlanType = await params.query(true)
  if (!withPlanType.error || !isMissingPlanTypeColumnError(withPlanType.error, params.tableName)) {
    return {
      data: Array.isArray(withPlanType.data) ? withPlanType.data : [],
      error: withPlanType.error ?? null,
      hasPlanType: true,
    }
  }

  const withoutPlanType = await params.query(false)
  return {
    data: Array.isArray(withoutPlanType.data) ? withoutPlanType.data : [],
    error: withoutPlanType.error ?? null,
    hasPlanType: false,
  }
}

export function withDerivedPlanType<T extends Record<string, unknown>>(
  row: T | null | undefined,
  lifetimeField = 'lifetime_access',
): (T & { plan_type: string | null }) | null {
  if (!row) return null

  const explicitPlanType = normalizeText(row.plan_type)
  return {
    ...row,
    plan_type: explicitPlanType || (Boolean(row[lifetimeField]) ? 'ltd' : null),
  }
}

export function stripPlanTypeIfUnsupported<T extends Record<string, unknown>>(
  record: T,
  hasPlanType: boolean,
): T {
  if (hasPlanType) return record

  const { plan_type: _planType, ...rest } = record
  return rest as T
}
