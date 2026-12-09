// src/lib/api-client.ts
// Single shared API client for the entire platform.
// Admin services import from here — never define their own fetch/axios instances.

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? ''

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  tenantId?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  // Attach tenant header if resolved
  if (tenantId) headers['X-Tenant-Id'] = tenantId

  // Auth token from cookie/session — the platform auth context
  // In prod this is read from the shared session store, not a local cookie
  if (typeof window !== 'undefined') {
    const token = document.cookie
      .split(';')
      .find(c => c.trim().startsWith('fn_token='))
      ?.split('=')[1]
    if (token) headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers })

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new ApiError(res.status, body || res.statusText)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const apiClient = {
  get:    <T>(path: string, tenantId?: string) =>
    request<T>(path, { method: 'GET' }, tenantId),

  post:   <T>(path: string, body: unknown, tenantId?: string) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }, tenantId),

  patch:  <T>(path: string, body: unknown, tenantId?: string) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }, tenantId),

  put:    <T>(path: string, body: unknown, tenantId?: string) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }, tenantId),

  delete: <T>(path: string, tenantId?: string) =>
    request<T>(path, { method: 'DELETE' }, tenantId),
}

export { ApiError }
