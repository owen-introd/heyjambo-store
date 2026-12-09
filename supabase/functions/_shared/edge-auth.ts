import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export type CorsHeaders = Record<string, string>

type EdgeAuthContext = {
  token: string
  role: string
  userId: string | null
  isServiceRole: boolean
}

type AuthResult =
  | { ok: true; auth: EdgeAuthContext }
  | { ok: false; response: Response }

// Known allowed origins for CORS. Wildcards are not used in production to
// prevent cross-origin requests from arbitrary untrusted domains.
const ALLOWED_ORIGINS: string[] = [
  'https://app.foundersnest.io',
  'https://docs.foundersnest.io',
]

/**
 * Returns CORS headers scoped to the request's Origin.
 * - Production origins (foundersnest.io subdomains) are allowlisted explicitly.
 * - localhost / 127.0.0.1 are allowed for local development.
 * - All other origins receive an empty Access-Control-Allow-Origin (browser will block).
 *
 * Use this instead of hardcoding { 'Access-Control-Allow-Origin': '*' }.
 */
export function buildCorsHeaders(req: Request): CorsHeaders {
  const origin = req.headers.get('Origin') || req.headers.get('origin') || ''
  let allowedOrigin = ''

  if (ALLOWED_ORIGINS.includes(origin)) {
    allowedOrigin = origin
  } else if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    allowedOrigin = origin
  }

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Vary': 'Origin',
  }
}

/**
 * Writes a security event to the authorization_audit_log table.
 * Fire-and-forget: errors are swallowed so auth paths are never blocked by logging.
 */
export function emitAuthAuditEvent(event: {
  userId?: string | null
  orgId?: string | null
  workspaceId?: string | null
  action: string
  result: 'denied' | 'fallback' | 'error' | 'allowed'
  reason?: string
  target?: string
  metadata?: Record<string, unknown>
}): void {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (!supabaseUrl || !serviceKey) return

  // Intentionally not awaited — audit writes must never block auth responses.
  ;(async () => {
    try {
      const admin = createClient(supabaseUrl, serviceKey)
      await (admin.from('authorization_audit_log') as any).insert({
        user_id: event.userId ?? null,
        org_id: event.orgId ?? null,
        workspace_id: event.workspaceId ?? null,
        action: event.action,
        result: event.result,
        reason: event.reason ?? null,
        target: event.target ?? null,
        metadata: event.metadata ?? {},
      })
    } catch {
      // Swallow — audit log must never break the auth flow
    }
  })()
}

async function verifyUserJwtViaAuthApi(params: {
  supabaseUrl: string
  apiKey: string
  token: string
}): Promise<{ ok: true; userId: string } | { ok: false; message: string }> {
  const endpoint = `${params.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: params.apiKey,
        Authorization: `Bearer ${params.token}`,
      },
    })

    const rawText = await response.text().catch(() => '')
    let payload: Record<string, unknown> = {}
    if (rawText.trim()) {
      try {
        payload = JSON.parse(rawText) as Record<string, unknown>
      } catch {
        payload = { message: rawText.trim() }
      }
    }

    if (!response.ok) {
      const message = String(payload.message || payload.error || 'Invalid or expired token').trim()
      return { ok: false, message: message || 'Invalid or expired token' }
    }

    const userId = String(payload.id || '').trim()
    if (!userId) {
      return { ok: false, message: 'Invalid or expired token' }
    }

    return { ok: true, userId }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid or expired token'
    return { ok: false, message }
  }
}

async function workspaceExists(
  admin: any,
  workspaceId: string,
): Promise<boolean> {
  const normalizedWorkspaceId = String(workspaceId || '').trim()
  if (!normalizedWorkspaceId) return false

  const [membershipRes, orgMapRes, profileRes, supportRes, telegramRes] = await Promise.all([
    (admin.from('workspace_memberships') as any)
      .select('id')
      .eq('workspace_id', normalizedWorkspaceId)
      .limit(1)
      .maybeSingle(),
    (admin.from('saas_workspace_org_map') as any)
      .select('workspace_id')
      .eq('workspace_id', normalizedWorkspaceId)
      .limit(1)
      .maybeSingle(),
    (admin.from('workspace_profiles') as any)
      .select('workspace_id')
      .eq('workspace_id', normalizedWorkspaceId)
      .limit(1)
      .maybeSingle(),
    (admin.from('workspace_support_profiles') as any)
      .select('workspace_id')
      .eq('workspace_id', normalizedWorkspaceId)
      .limit(1)
      .maybeSingle(),
    (admin.from('telegram_founder_profiles') as any)
      .select('workspace_id')
      .eq('workspace_id', normalizedWorkspaceId)
      .limit(1)
      .maybeSingle(),
  ])

  const responses = [membershipRes, orgMapRes, profileRes, supportRes, telegramRes]
  for (const response of responses) {
    const errorCode = String(response.error?.code || '')
    if (response.error && errorCode !== 'PGRST116' && errorCode !== '42P01') {
      throw new Error(response.error.message || 'Failed to resolve requested workspace')
    }
  }

  return responses.some((response) => Boolean(response.data))
}

function jsonError(message: string, status: number, corsHeaders: CorsHeaders): Response {
  return new Response(JSON.stringify({ success: false, error: message }), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function parseBearerToken(req: Request): string {
  const header = req.headers.get('authorization') || req.headers.get('Authorization') || ''
  const [scheme, token] = header.split(' ')
  if (!scheme || !token || scheme.toLowerCase() !== 'bearer') return ''
  return token.trim()
}

function decodeBase64Url(segment: string): ArrayBuffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padding = (4 - (normalized.length % 4)) % 4
  const padded = normalized + '='.repeat(padding)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes.buffer
}

function parseJwtSegment<T>(segment: string): T | null {
  try {
    return JSON.parse(new TextDecoder().decode(decodeBase64Url(segment))) as T
  } catch {
    return null
  }
}

async function verifyServiceRoleJwt(token: string, jwtSecret: string): Promise<boolean> {
  const [headerSegment, payloadSegment, signatureSegment] = token.split('.')
  if (!headerSegment || !payloadSegment || !signatureSegment) return false

  const header = parseJwtSegment<Record<string, unknown>>(headerSegment)
  const payload = parseJwtSegment<Record<string, unknown>>(payloadSegment)
  if (!header || !payload) return false
  if (String(header.alg || '') !== 'HS256') return false
  if (String(payload.role || '') !== 'service_role') return false

  const exp = Number(payload.exp ?? 0)
  if (Number.isFinite(exp) && exp > 0 && Date.now() >= exp * 1000) return false

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(jwtSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    )

    return await crypto.subtle.verify(
      'HMAC',
      key,
      decodeBase64Url(signatureSegment),
      new TextEncoder().encode(`${headerSegment}.${payloadSegment}`),
    )
  } catch {
    return false
  }
}

/**
 * Verifies the caller is either:
 * 1. Using the service_role key (compared by value against SUPABASE_SERVICE_ROLE_KEY env var)
 * 2. An authenticated user with a valid JWT (verified server-side via getUser())
 *
 * SECURITY: This function performs cryptographic JWT verification.
 * - Service role: raw token is compared against the known service key (not JWT decode)
 * - User JWTs: verified via supabase.auth.getUser() which validates the JWT signature
 *   server-side. Local base64 decode is NOT used for security decisions.
 */
export async function requireUserOrServiceRole(req: Request, corsHeaders: CorsHeaders): Promise<AuthResult> {
  const token = parseBearerToken(req)
  if (!token) {
    emitAuthAuditEvent({
      action: 'backend_auth_failure',
      result: 'denied',
      reason: 'Missing bearer token',
    })
    return {
      ok: false,
      response: jsonError('Missing bearer token', 401, corsHeaders),
    }
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const jwtSecret = Deno.env.get('SUPABASE_JWT_SECRET') ?? Deno.env.get('JWT_SECRET') ?? ''

  // Service role: compare raw token value against the known service role key.
  // This is the ONLY safe way to identify service role callers without a forged JWT.
  if (serviceKey && token === serviceKey) {
    return {
      ok: true,
      auth: { token, role: 'service_role', userId: null, isServiceRole: true },
    }
  }

  // Some service-to-service callers hold a valid service_role JWT that does not
  // byte-match the single env-var token string. Verify the JWT signature and role
  // explicitly so scheduled jobs and external workers can authenticate safely.
  if (jwtSecret && await verifyServiceRoleJwt(token, jwtSecret)) {
    return {
      ok: true,
      auth: { token, role: 'service_role', userId: null, isServiceRole: true },
    }
  }

  // User JWT: verify server-side against Supabase Auth. A direct auth/v1/user
  // request is more reliable in Deno edge runtime than supabase-js getUser(token)
  // for these function calls and still preserves server-side JWT verification.
  const authApiKey =
    serviceKey ||
    Deno.env.get('SUPABASE_ANON_KEY') ||
    Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ||
    ''

  if (!supabaseUrl || !authApiKey) {
    emitAuthAuditEvent({
      action: 'backend_auth_failure',
      result: 'error',
      reason: 'Server misconfiguration: missing Supabase config',
    })
    return {
      ok: false,
      response: jsonError('Server misconfiguration: missing Supabase config', 500, corsHeaders),
    }
  }

  const verifiedUser = await verifyUserJwtViaAuthApi({ supabaseUrl, apiKey: authApiKey, token })

  if (!verifiedUser.ok) {
    emitAuthAuditEvent({
      action: 'backend_auth_failure',
      result: 'denied',
      reason: verifiedUser.message,
    })
    return {
      ok: false,
      response: jsonError('Invalid or expired token', 401, corsHeaders),
    }
  }

  return {
    ok: true,
    auth: {
      token,
      role: 'authenticated',
      userId: verifiedUser.userId,
      isServiceRole: false,
    },
  }
}

export async function requireWorkspaceAccess(
  auth: EdgeAuthContext,
  workspaceId: string,
  corsHeaders: CorsHeaders,
  supabaseUrl: string,
  supabaseServiceKey: string
): Promise<Response | null> {
  if (!workspaceId) {
    emitAuthAuditEvent({
      userId: auth.userId,
      action: 'backend_auth_failure',
      result: 'denied',
      reason: 'workspaceId is required',
    })
    return jsonError('workspaceId is required', 400, corsHeaders)
  }

  if (auth.isServiceRole) return null

  if (!auth.userId) {
    emitAuthAuditEvent({
      action: 'backend_auth_failure',
      result: 'denied',
      reason: 'User identity missing from token',
      workspaceId,
    })
    return jsonError('User identity missing from token', 401, corsHeaders)
  }

  if (!supabaseUrl || !supabaseServiceKey) {
    return jsonError('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured', 500, corsHeaders)
  }

  const admin = createClient(supabaseUrl, supabaseServiceKey)
  const platformAdmin = await isPlatformAdmin(admin, auth.userId)
  if (platformAdmin) {
    const exists = await workspaceExists(admin, workspaceId)
    if (!exists) {
      emitAuthAuditEvent({
        userId: auth.userId,
        workspaceId,
        action: 'backend_auth_failure',
        result: 'denied',
        reason: 'Requested workspace does not exist',
        target: 'workspace_access',
      })
      return jsonError('Workspace access denied', 403, corsHeaders)
    }
    emitAuthAuditEvent({
      userId: auth.userId,
      workspaceId,
      action: 'admin_access',
      result: 'allowed',
      reason: 'Platform admin workspace override',
      target: 'workspace_access',
    })
    return null
  }

  const { data, error } = await (admin.from('workspace_memberships') as any)
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('user_id', auth.userId)
    .eq('status', 'active')
    .maybeSingle()

  if (error) {
    if (error.code === '42P01') {
      return jsonError('workspace_memberships table not found; run security migration', 500, corsHeaders)
    }
    return jsonError(error.message || 'Failed workspace membership check', 500, corsHeaders)
  }

  if (!data) {
    emitAuthAuditEvent({
      userId: auth.userId,
      workspaceId,
      action: 'cross_workspace_denied',
      result: 'denied',
      reason: 'User is not a member of the requested workspace',
      target: 'workspace_access',
    })
    return jsonError('Workspace access denied', 403, corsHeaders)
  }

  return null
}

export async function isPlatformAdmin(
  admin: any,
  userId: string | null | undefined
): Promise<boolean> {
  if (!userId) return false

  const { data, error } = await (admin.from('saas_admin_users') as any)
    .select('id')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle()

  if (error) return false
  return Boolean(data)
}
