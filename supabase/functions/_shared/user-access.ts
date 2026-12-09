import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { emitAuthAuditEvent, isPlatformAdmin } from './edge-auth.ts'
import { listWithOptionalPlanType, withDerivedPlanType } from './plan-type-compat.ts'
import {
  getPlanLabel,
  resolveCanonicalPlan,
  resolvePaidPlan,
} from '../../../src/lib/plans/catalog.js'
import { resolvePlanType } from '../../../src/lib/access/fullAccess.js'

export type AccessRole = 'admin' | 'member'
export type AccessPlan = 'nest' | 'funded' | 'portfolio' | 'ecosystem'
export type PlatformRole = 'platform_admin' | 'user'
export type ScopeRole = 'owner' | 'admin' | 'member' | 'viewer'
export type TrialStatus = 'active' | 'expired' | 'none'

export type AccessScope = {
  role: AccessRole
  plan: AccessPlan
  permissions: string[]
  workspaceId: string
  orgId: string | null
  rawPlanId: string
  planType?: string | null
}

export type AuthorizationOrgSummary = {
  id: string
  name: string
  slug: string
  plan_id: string
  plan_type?: string | null
  plan_name: string
  status: string
  seats_used: number
  mrr_cents: number
  trial_ends_at: string | null
  billing_cycle: string | null
  billing_email: string | null
  plan_starts_at: string | null
  plan_ends_at: string | null
  lifetime_access?: boolean
  lifetime_granted_at?: string | null
}

export type AuthorizationOrg = {
  org_id: string
  role: ScopeRole
  org: AuthorizationOrgSummary
}

export type WorkspaceProfileSummary = {
  workspace_id: string
  company_name: string | null
  owner_user_id: string | null
  founder_name: string | null
  founder_role: string | null
  tagline: string | null
  description: string | null
  from_email: string | null
  products: string[] | null
  target_markets: string[] | null
  grant_keywords: string[] | null
  competitor_keywords: string[] | null
  news_topics: string[] | null
}

export type AuthorizationWorkspace = {
  workspaceId: string
  orgId: string | null
  workspaceRole: ScopeRole
  orgRole: ScopeRole | null
  joinedViaInvite: boolean
  name: string | null
  profile: WorkspaceProfileSummary | null
  access: AccessScope
}

export type AuthorizationContext = {
  userId: string
  platformRole: PlatformRole
  isAdmin: boolean
  currentOrgId: string | null
  currentWorkspaceId: string | null
  currentOrg: AuthorizationOrgSummary | null
  orgRole: ScopeRole | null
  workspaceRole: ScopeRole | null
  plan: ProductPlan | null
  trialStatus: TrialStatus
  permissions: string[]
  featureEntitlements: Record<string, boolean>
  memberships: AuthorizationOrg[]
  workspaces: AuthorizationWorkspace[]
  access: AccessScope | null
  trialExpired: boolean
  needsProvisioning: boolean
}

type ProductPlan = 'trial' | 'nest' | 'funded' | 'portfolio' | 'ecosystem'

type ResolveAuthorizationContextParams = {
  userId: string | null
  requestedOrgId?: string | null
  requestedWorkspaceId?: string | null
}

type ResolveUserAccessParams = {
  userId: string | null
  workspaceId: string
  isServiceRole?: boolean
}

type OrgSummaryRow = {
  id: string
  name: string
  slug: string
  plan_id: string
  plan_type: string | null
  status: string
  seats_used: number
  mrr_cents: number
  trial_ends_at: string | null
  billing_cycle: string | null
  billing_email: string | null
  plan_starts_at: string | null
  plan_ends_at: string | null
  lifetime_access: boolean | null
  lifetime_granted_at: string | null
  saas_plans: { name: string } | null
}

type OrgMembershipRow = {
  org_id: string
  role: string
  status: string
  saas_organizations: OrgSummaryRow | null
}

type WorkspaceMembershipRow = {
  workspace_id: string
  role: ScopeRole
  status: string
}

type WorkspaceKeyRow = {
  workspace_id: string
}

type WorkspaceRepairProfileRow = {
  workspace_id: string
  company_name: string | null
  owner_user_id: string | null
  from_email: string | null
}

type WorkspaceInviteRepairRow = {
  workspace_id: string
  role: ScopeRole
}

const ROLE_WEIGHT: Record<ScopeRole, number> = {
  owner: 4,
  admin: 3,
  member: 2,
  viewer: 1,
}

const CANONICAL_FEATURES = [
  'home_access',
  'inbox_access',
  'morning_brief_access',
  'opportunities_access',
  'funding_access',
  'scholarships_access',
  'events_access',
  'signals_access',
  'ai_scoring',
  'signal_depth',
  'trend_analysis',
  'priority_ranking',
  'application_tracking',
  'deadline_alerts',
  'auto_apply',
  'saved_opportunities',
  'export_data',
  'advanced_filters',
  'geo_filtering',
  'sector_filtering',
  'multi_workspace',
  'team_members',
  'portfolio_dashboard',
  'admin_controls',
  'private_opportunities',
  'internal_feeds',
  'template_access',
  'playbook_access',
  'bundle_access',
  'purchase_access',
  'custom_branding',
  'custom_domain',
  'network_control',
  'founder_management',
  'partner_visibility',
  'priority_ingestion',
  'profile_access',
  'settings_access',
  'billing_access',
  'pr_media_access',
  'content_studio_access',
  'workflow_access',
  'partners_access',
  'perks_access',
  'vault_access',
  'integrations_access',
] as const

const LEGACY_PERMISSION_ALIASES: Record<string, string> = {
  dashboard: 'home_access',
  basic_dashboard: 'home_access',
  limited_opportunities: 'opportunities_access',
  full_opportunities: 'opportunities_access',
  opportunity_discovery_engine: 'opportunities_access',
  opportunity_explorer: 'opportunities_access',
  personalized_opportunity_feed: 'opportunities_access',
  country_specific_discovery: 'opportunities_access',
  ai_opportunity_assistant: 'ai_scoring',
  opportunity_alerts: 'deadline_alerts',
  opportunity_tracking: 'application_tracking',
  grant_radar: 'funding_access',
  content_engine: 'content_studio_access',
  basic_content_engine: 'content_studio_access',
  carousel_generator: 'content_studio_access',
  daily_founder_briefs: 'morning_brief_access',
  discovery_feed: 'signals_access',
  document_vault: 'vault_access',
  community_support: 'signals_access',
  opportunity_scoring: 'ai_scoring',
  opportunity_pipeline_management: 'application_tracking',
  smart_opportunity_recommendations: 'priority_ranking',
  media_podcast_discovery: 'pr_media_access',
  opportunity_alerts_automation: 'workflow_access',
  email_intelligence: 'signals_access',
  viral_carousel_engine: 'content_studio_access',
  momentum_engine: 'workflow_access',
  autopilot_access: 'workflow_access',
  trend_scanner: 'trend_analysis',
  authority_score: 'priority_ranking',
  priority_support: 'priority_ingestion',
  team_accounts: 'team_members',
  multi_workspace_management: 'multi_workspace',
  advanced_integrations: 'integrations_access',
  advanced_analytics: 'portfolio_dashboard',
  organization_level_discovery: 'founder_management',
  priority_ai_processing: 'priority_ingestion',
  premium_support: 'partner_visibility',
  admin_mission_control: 'admin_controls',
  api_access: 'internal_feeds',
  launch_readiness: 'admin_controls',
  affiliate_program: 'partners_access',
  settings_center: 'settings_access',
  billing_center: 'billing_access',
  workspace_profile: 'profile_access',
}

const FEATURE_ALIASES = Object.entries(LEGACY_PERMISSION_ALIASES).reduce<Record<string, string[]>>((acc, [legacyPermission, canonicalFeature]) => {
  acc[canonicalFeature] = [...(acc[canonicalFeature] ?? []), legacyPermission]
  return acc
}, {})

const NEST_PERMISSIONS = [
  'home_access',
  'inbox_access',
  'morning_brief_access',
  'opportunities_access',
  'scholarships_access',
  'events_access',
  'signals_access',
  'profile_access',
  'settings_access',
  'billing_access',
  'pr_media_access',
  'partners_access',
  'perks_access',
  'vault_access',
  'integrations_access',
]

const FUNDED_PERMISSIONS = [
  ...NEST_PERMISSIONS,
  'funding_access',
  'ai_scoring',
  'signal_depth',
  'priority_ranking',
  'application_tracking',
  'deadline_alerts',
  'saved_opportunities',
  'advanced_filters',
  'geo_filtering',
  'sector_filtering',
  'template_access',
  'playbook_access',
  'purchase_access',
  'content_studio_access',
  'workflow_access',
  'priority_ingestion',
]

const PORTFOLIO_PERMISSIONS = [
  ...FUNDED_PERMISSIONS,
  'trend_analysis',
  'auto_apply',
  'export_data',
  'multi_workspace',
  'team_members',
  'portfolio_dashboard',
  'bundle_access',
]

const ECOSYSTEM_PERMISSIONS = [
  ...PORTFOLIO_PERMISSIONS,
  'admin_controls',
  'private_opportunities',
  'internal_feeds',
  'custom_branding',
  'custom_domain',
  'network_control',
  'founder_management',
  'partner_visibility',
]

function expandPermissions(permissions: string[]): string[] {
  return uniqueStrings(
    permissions.flatMap((permission) => [permission, ...(FEATURE_ALIASES[permission] ?? [])]),
  )
}

export const ALL_ACCESS_PERMISSIONS = expandPermissions(ECOSYSTEM_PERMISSIONS)

const PERMISSIONS_BY_PLAN: Record<ProductPlan, string[]> = {
  trial: [],
  nest: expandPermissions(NEST_PERMISSIONS),
  funded: expandPermissions(FUNDED_PERMISSIONS),
  portfolio: expandPermissions(PORTFOLIO_PERMISSIONS),
  ecosystem: expandPermissions(ECOSYSTEM_PERMISSIONS),
}

function normalizeProductPlan(rawPlan: string | null | undefined): ProductPlan {
  return resolveCanonicalPlan(rawPlan, 'trial') as ProductPlan
}

function toAccessPlan(productPlan: ProductPlan): AccessPlan {
  return resolvePaidPlan(productPlan, 'nest') as AccessPlan
}

function normalizeScopeRole(rawRole: string | null | undefined): ScopeRole {
  const normalized = String(rawRole || '').trim().toLowerCase()
  if (normalized === 'owner' || normalized === 'admin' || normalized === 'member' || normalized === 'viewer') {
    return normalized
  }
  return 'member'
}

function strongerRole(left: ScopeRole | null | undefined, right: ScopeRole | null | undefined): ScopeRole {
  const normalizedLeft = left ? normalizeScopeRole(left) : 'viewer'
  const normalizedRight = right ? normalizeScopeRole(right) : 'viewer'
  return ROLE_WEIGHT[normalizedLeft] >= ROLE_WEIGHT[normalizedRight] ? normalizedLeft : normalizedRight
}

function isAdminRole(role: ScopeRole | null | undefined): boolean {
  if (!role) return false
  const normalized = normalizeScopeRole(role)
  return normalized === 'owner' || normalized === 'admin'
}

function uniqueStrings(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => String(value || '').trim())
        .filter(Boolean),
    ),
  )
}

function titleizeWorkspaceId(value: string): string {
  return (
    String(value || '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (char) => char.toUpperCase()) || 'Workspace'
  )
}

function isTrialExpired(trialEndsAt: string | null | undefined, mrrCents: number): boolean {
  if (mrrCents > 0) return false
  if (!trialEndsAt) return false
  const parsed = new Date(trialEndsAt)
  if (Number.isNaN(parsed.getTime())) return false
  return parsed.getTime() <= Date.now()
}

function toTrialStatus(org: AuthorizationOrgSummary | null | undefined): TrialStatus {
  if (resolvePlanType(org) === 'ltd') return 'none'
  if (!org?.trial_ends_at) return 'none'
  return isTrialExpired(org.trial_ends_at, Number(org.mrr_cents || 0)) ? 'expired' : 'active'
}

function sortOrgMemberships(rows: AuthorizationOrg[]): AuthorizationOrg[] {
  return [...rows].sort((left, right) => {
    const roleDiff = ROLE_WEIGHT[right.role] - ROLE_WEIGHT[left.role]
    if (roleDiff !== 0) return roleDiff
    const nameDiff = String(left.org.name || '').localeCompare(String(right.org.name || ''))
    if (nameDiff !== 0) return nameDiff
    return String(left.org_id || '').localeCompare(String(right.org_id || ''))
  })
}

function sortWorkspaceMemberships(rows: AuthorizationWorkspace[]): AuthorizationWorkspace[] {
  return [...rows].sort((left, right) => {
    const roleDiff = ROLE_WEIGHT[strongerRole(right.workspaceRole, right.orgRole)] - ROLE_WEIGHT[strongerRole(left.workspaceRole, left.orgRole)]
    if (roleDiff !== 0) return roleDiff
    const nameDiff = String(left.name || '').localeCompare(String(right.name || ''))
    if (nameDiff !== 0) return nameDiff
    return String(left.workspaceId || '').localeCompare(String(right.workspaceId || ''))
  })
}

function buildFeatureEntitlements(permissions: string[]): Record<string, boolean> {
  const entitlementSet = new Set(permissions)
  return CANONICAL_FEATURES.reduce<Record<string, boolean>>((acc, permission) => {
    acc[permission] = entitlementSet.has(permission)
    return acc
  }, {})
}

function normalizeOrgSummary(row: OrgSummaryRow | null | undefined): AuthorizationOrgSummary | null {
  if (!row) return null
  const id = String(row.id || '').trim()
  if (!id) return null

  return {
    id,
    name: String(row.name || '').trim(),
    slug: String(row.slug || '').trim(),
    plan_id: normalizeProductPlan(row.plan_id),
    plan_type: resolvePlanType({
      plan_type: row.plan_type,
      lifetime_access: row.lifetime_access,
    }),
    plan_name: getPlanLabel(row.plan_id, 'trial'),
    status: String(row.status || '').trim(),
    seats_used: Number(row.seats_used || 0),
    mrr_cents: Number(row.mrr_cents || 0),
    trial_ends_at: row.trial_ends_at || null,
    billing_cycle: row.billing_cycle || null,
    billing_email: row.billing_email || null,
    plan_starts_at: row.plan_starts_at || null,
    plan_ends_at: row.plan_ends_at || null,
    lifetime_access: Boolean(row.lifetime_access),
    lifetime_granted_at: row.lifetime_granted_at || null,
  }
}

function normalizeOrgMemberships(rows: OrgMembershipRow[]): AuthorizationOrg[] {
  return sortOrgMemberships(
    rows
      .map((membership) => {
        const org = normalizeOrgSummary(membership.saas_organizations)
        if (!org) return null
        return {
          org_id: String(membership.org_id || '').trim(),
          role: normalizeScopeRole(membership.role),
          org,
        } satisfies AuthorizationOrg
      })
      .filter((membership): membership is AuthorizationOrg => Boolean(membership && membership.org_id)),
  )
}

async function loadOrgMemberships(
  admin: ReturnType<typeof createClient>,
  userId: string,
): Promise<AuthorizationOrg[]> {
  const result = await listWithOptionalPlanType<OrgMembershipRow>({
    tableName: 'saas_organizations',
    query: (includePlanType) =>
      (admin.from('saas_memberships') as any)
        .select(`
          org_id,
          role,
          status,
          saas_organizations (
            id,
            name,
            slug,
            plan_id,
            ${includePlanType ? 'plan_type,' : ''}
            status,
            seats_used,
            mrr_cents,
            trial_ends_at,
            billing_cycle,
            billing_email,
            plan_starts_at,
            plan_ends_at,
            lifetime_access,
            lifetime_granted_at,
            saas_plans ( name )
          )
        `)
        .eq('user_id', userId)
        .eq('status', 'active'),
  })

  if (result.error) {
    throw new Error(String((result.error as { message?: unknown } | null)?.message || 'Failed to load organization memberships'))
  }

  return normalizeOrgMemberships(
    result.data.map((membership) => ({
      ...membership,
      saas_organizations: withDerivedPlanType(membership.saas_organizations),
    })) as OrgMembershipRow[],
  )
}

async function loadOrganizationsByIds(
  admin: ReturnType<typeof createClient>,
  orgIds: string[],
): Promise<Map<string, AuthorizationOrgSummary>> {
  const normalizedOrgIds = uniqueStrings(orgIds)
  const orgsById = new Map<string, AuthorizationOrgSummary>()
  if (normalizedOrgIds.length === 0) return orgsById

  const result = await listWithOptionalPlanType<OrgSummaryRow>({
    tableName: 'saas_organizations',
    query: (includePlanType) =>
      (admin.from('saas_organizations') as any)
        .select(`
          id,
          name,
          slug,
          plan_id,
          ${includePlanType ? 'plan_type,' : ''}
          status,
          seats_used,
          mrr_cents,
          trial_ends_at,
          billing_cycle,
          billing_email,
          plan_starts_at,
          plan_ends_at,
          lifetime_access,
          lifetime_granted_at,
          saas_plans ( name )
        `)
        .in('id', normalizedOrgIds),
  })

  if (result.error) {
    throw new Error(String((result.error as { message?: unknown } | null)?.message || 'Failed to load organization catalog'))
  }

  for (const row of result.data.map((org) => withDerivedPlanType(org) as OrgSummaryRow)) {
    const normalized = normalizeOrgSummary(row)
    if (!normalized) continue
    orgsById.set(normalized.id, normalized)
  }

  return orgsById
}

async function loadWorkspaceMemberships(
  admin: ReturnType<typeof createClient>,
  userId: string,
): Promise<WorkspaceMembershipRow[]> {
  const { data, error } = await (admin.from('workspace_memberships') as any)
    .select('workspace_id,role,status')
    .eq('user_id', userId)
    .eq('status', 'active')

  if (error) {
    throw new Error(error.message || 'Failed to load workspace memberships')
  }

  return ((data ?? []) as WorkspaceMembershipRow[])
    .map((membership) => ({
      workspace_id: String(membership.workspace_id || '').trim(),
      role: normalizeScopeRole(membership.role),
      status: String(membership.status || '').trim(),
    }))
    .filter((membership) => membership.workspace_id)
}

async function loadPlatformAdminWorkspaceIds(
  admin: ReturnType<typeof createClient>,
): Promise<string[]> {
  const [membershipsRes, orgMapRes, profileRes, supportRes, telegramRes] = await Promise.all([
    (admin.from('workspace_memberships') as any).select('workspace_id').limit(5000),
    (admin.from('saas_workspace_org_map') as any).select('workspace_id').limit(5000),
    (admin.from('workspace_profiles') as any).select('workspace_id').limit(5000),
    (admin.from('workspace_support_profiles') as any).select('workspace_id').limit(5000),
    (admin.from('telegram_founder_profiles') as any).select('workspace_id').limit(5000),
  ])

  const responses = [membershipsRes, orgMapRes, profileRes, supportRes, telegramRes]
  for (const response of responses) {
    if (response.error) {
      throw new Error(response.error.message || 'Failed to load platform workspace registry')
    }
  }

  return uniqueStrings(
    responses.flatMap((response) =>
      ((response.data ?? []) as WorkspaceKeyRow[]).map((row) => row.workspace_id),
    ),
  )
}

async function loadWorkspaceOrgMap(
  admin: ReturnType<typeof createClient>,
  workspaceIds: string[],
): Promise<Map<string, string>> {
  const normalizedWorkspaceIds = uniqueStrings(workspaceIds)
  const mapByWorkspace = new Map<string, string>()
  if (normalizedWorkspaceIds.length === 0) return mapByWorkspace

  const { data, error } = await (admin.from('saas_workspace_org_map') as any)
    .select('workspace_id,org_id')
    .in('workspace_id', normalizedWorkspaceIds)

  if (error) {
    throw new Error(error.message || 'Failed to load workspace organization map')
  }

  for (const row of data ?? []) {
    const workspaceId = String(row?.workspace_id || '').trim()
    const orgId = String(row?.org_id || '').trim()
    if (!workspaceId || !orgId || mapByWorkspace.has(workspaceId)) continue
    mapByWorkspace.set(workspaceId, orgId)
  }

  return mapByWorkspace
}

async function loadWorkspaceProfiles(
  admin: ReturnType<typeof createClient>,
  workspaceIds: string[],
): Promise<Map<string, WorkspaceProfileSummary>> {
  const normalizedWorkspaceIds = uniqueStrings(workspaceIds)
  const profilesByWorkspace = new Map<string, WorkspaceProfileSummary>()
  if (normalizedWorkspaceIds.length === 0) return profilesByWorkspace

  const { data, error } = await (admin.from('workspace_profiles') as any)
    .select('workspace_id,company_name,owner_user_id,founder_name,founder_role,tagline,description,from_email,products,target_markets,grant_keywords,competitor_keywords,news_topics')
    .in('workspace_id', normalizedWorkspaceIds)

  if (error) {
    throw new Error(error.message || 'Failed to load workspace profiles')
  }

  for (const row of data ?? []) {
    const workspaceId = String(row?.workspace_id || '').trim()
    if (!workspaceId) continue
    profilesByWorkspace.set(workspaceId, {
      workspace_id: workspaceId,
      company_name: typeof row?.company_name === 'string' ? row.company_name : null,
      owner_user_id: typeof row?.owner_user_id === 'string' ? row.owner_user_id : null,
      founder_name: typeof row?.founder_name === 'string' ? row.founder_name : null,
      founder_role: typeof row?.founder_role === 'string' ? row.founder_role : null,
      tagline: typeof row?.tagline === 'string' ? row.tagline : null,
      description: typeof row?.description === 'string' ? row.description : null,
      from_email: typeof row?.from_email === 'string' ? row.from_email : null,
      products: Array.isArray(row?.products) ? row.products.map((item: unknown) => String(item || '').trim()).filter(Boolean) : null,
      target_markets: Array.isArray(row?.target_markets) ? row.target_markets.map((item: unknown) => String(item || '').trim()).filter(Boolean) : null,
      grant_keywords: Array.isArray(row?.grant_keywords) ? row.grant_keywords.map((item: unknown) => String(item || '').trim()).filter(Boolean) : null,
      competitor_keywords: Array.isArray(row?.competitor_keywords) ? row.competitor_keywords.map((item: unknown) => String(item || '').trim()).filter(Boolean) : null,
      news_topics: Array.isArray(row?.news_topics) ? row.news_topics.map((item: unknown) => String(item || '').trim()).filter(Boolean) : null,
    })
  }

  return profilesByWorkspace
}

async function loadAcceptedWorkspaceInviteIds(
  admin: ReturnType<typeof createClient>,
  userId: string,
  workspaceIds: string[],
): Promise<Set<string>> {
  const normalizedWorkspaceIds = uniqueStrings(workspaceIds)
  const acceptedWorkspaceIds = new Set<string>()
  if (!userId || normalizedWorkspaceIds.length === 0) return acceptedWorkspaceIds

  const { data, error } = await (admin.from('workspace_team_invites') as any)
    .select('workspace_id')
    .eq('accepted_by_user_id', userId)
    .eq('status', 'accepted')
    .in('workspace_id', normalizedWorkspaceIds)

  if (error) {
    throw new Error(error.message || 'Failed to load accepted workspace invites')
  }

  for (const row of (data ?? []) as Array<{ workspace_id?: string | null }>) {
    const workspaceId = String(row.workspace_id || '').trim()
    if (workspaceId) {
      acceptedWorkspaceIds.add(workspaceId)
    }
  }

  return acceptedWorkspaceIds
}

async function loadAcceptedWorkspaceInviteRepairs(
  admin: ReturnType<typeof createClient>,
  userId: string,
): Promise<WorkspaceInviteRepairRow[]> {
  const normalizedUserId = String(userId || '').trim()
  if (!normalizedUserId) return []

  const { data, error } = await (admin.from('workspace_team_invites') as any)
    .select('workspace_id,role')
    .eq('accepted_by_user_id', normalizedUserId)
    .eq('status', 'accepted')

  if (error) {
    throw new Error(error.message || 'Failed to load accepted workspace invite repairs')
  }

  return ((data ?? []) as Array<{ workspace_id?: string | null; role?: string | null }>)
    .map((row) => ({
      workspace_id: String(row.workspace_id || '').trim(),
      role: normalizeScopeRole(row.role),
    }))
    .filter((row) => row.workspace_id)
}

async function loadOwnedWorkspaceIds(
  admin: ReturnType<typeof createClient>,
  params: {
    userId: string
  },
): Promise<string[]> {
  const normalizedUserId = String(params.userId || '').trim()
  if (!normalizedUserId) return []

  const { data, error } = await (admin.from('workspace_profiles') as any)
    .select('workspace_id')
    .eq('owner_user_id', normalizedUserId)

  if (error) {
    throw new Error(error.message || 'Failed to load owned workspace candidates')
  }

  return uniqueStrings(
    ((data ?? []) as Array<{ workspace_id?: string | null }>).map((row) => row.workspace_id ?? null),
  )
}

async function loadWorkspaceIdsByOrg(
  admin: ReturnType<typeof createClient>,
  orgIds: string[],
): Promise<Map<string, string[]>> {
  const normalizedOrgIds = uniqueStrings(orgIds)
  const workspaceIdsByOrg = new Map<string, string[]>()
  if (normalizedOrgIds.length === 0) return workspaceIdsByOrg

  const { data, error } = await (admin.from('saas_workspace_org_map') as any)
    .select('workspace_id,org_id')
    .in('org_id', normalizedOrgIds)

  if (error) {
    throw new Error(error.message || 'Failed to load workspace ids by organization')
  }

  for (const row of (data ?? []) as Array<{ workspace_id?: string | null; org_id?: string | null }>) {
    const orgId = String(row.org_id || '').trim()
    const workspaceId = String(row.workspace_id || '').trim()
    if (!orgId || !workspaceId) continue
    const current = workspaceIdsByOrg.get(orgId) ?? []
    if (!current.includes(workspaceId)) {
      workspaceIdsByOrg.set(orgId, [...current, workspaceId])
    }
  }

  return workspaceIdsByOrg
}

async function loadWorkspaceRepairProfiles(
  admin: ReturnType<typeof createClient>,
  workspaceIds: string[],
): Promise<Map<string, WorkspaceRepairProfileRow>> {
  const normalizedWorkspaceIds = uniqueStrings(workspaceIds)
  const profilesByWorkspace = new Map<string, WorkspaceRepairProfileRow>()
  if (normalizedWorkspaceIds.length === 0) return profilesByWorkspace

  const { data, error } = await (admin.from('workspace_profiles') as any)
    .select('workspace_id,company_name,owner_user_id,from_email')
    .in('workspace_id', normalizedWorkspaceIds)

  if (error) {
    throw new Error(error.message || 'Failed to load workspace repair profiles')
  }

  for (const row of data ?? []) {
    const workspaceId = String(row?.workspace_id || '').trim()
    if (!workspaceId) continue

    profilesByWorkspace.set(workspaceId, {
      workspace_id: workspaceId,
      company_name: typeof row?.company_name === 'string' ? row.company_name : null,
      owner_user_id: typeof row?.owner_user_id === 'string' ? row.owner_user_id : null,
      from_email: typeof row?.from_email === 'string' ? row.from_email : null,
    })
  }

  return profilesByWorkspace
}

async function upsertWorkspaceMembership(
  admin: ReturnType<typeof createClient>,
  params: {
    workspaceId: string
    userId: string
    role: ScopeRole
  },
): Promise<boolean> {
  const workspaceId = String(params.workspaceId || '').trim()
  const userId = String(params.userId || '').trim()
  if (!workspaceId || !userId) return false

  const existingMembership = await (admin.from('workspace_memberships') as any)
    .select('role,status')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  if (existingMembership.error && String(existingMembership.error.code || '') !== 'PGRST116') {
    throw new Error(existingMembership.error.message || 'Failed to resolve workspace membership')
  }

  const nextRole = strongerRole(existingMembership.data?.role ?? null, params.role)
  const nextStatus = 'active'
  const currentRole = existingMembership.data?.role ? normalizeScopeRole(existingMembership.data.role) : null
  const currentStatus = String(existingMembership.data?.status || '').trim().toLowerCase()

  if (currentRole === nextRole && currentStatus === nextStatus) {
    return false
  }

  const { error } = await (admin.from('workspace_memberships') as any).upsert(
    {
      workspace_id: workspaceId,
      user_id: userId,
      role: nextRole,
      status: nextStatus,
    },
    { onConflict: 'workspace_id,user_id' },
  )

  if (error) {
    throw new Error(error.message || 'Failed to repair workspace membership')
  }

  return true
}

async function loadUserOrgIds(
  admin: ReturnType<typeof createClient>,
  userId: string,
): Promise<string[]> {
  const normalizedUserId = String(userId || '').trim()
  if (!normalizedUserId) return []

  const { data, error } = await (admin.from('saas_memberships') as any)
    .select('org_id')
    .eq('user_id', normalizedUserId)
    .eq('status', 'active')

  if (error) {
    throw new Error(error.message || 'Failed to load user organization memberships')
  }

  return uniqueStrings(
    ((data ?? []) as Array<{ org_id?: string | null }>).map((row) => row.org_id ?? null),
  )
}

async function loadOrgIdBySlug(
  admin: ReturnType<typeof createClient>,
  workspaceId: string,
): Promise<string | null> {
  const normalizedWorkspaceId = String(workspaceId || '').trim()
  if (!normalizedWorkspaceId) return null

  const { data, error } = await (admin.from('saas_organizations') as any)
    .select('id')
    .eq('slug', normalizedWorkspaceId)
    .limit(1)
    .maybeSingle()

  if (error && String(error.code || '') !== 'PGRST116') {
    throw new Error(error.message || 'Failed to resolve workspace organization by slug')
  }

  const orgId = String(data?.id || '').trim()
  return orgId || null
}

async function ensureWorkspaceSeedOrganization(
  admin: ReturnType<typeof createClient>,
  params: {
    workspaceId: string
    userId: string
    profile: WorkspaceRepairProfileRow | null
  },
): Promise<string> {
  const workspaceId = String(params.workspaceId || '').trim()
  if (!workspaceId) {
    throw new Error('workspaceId is required to seed organization')
  }

  const ownerUserId = String(params.profile?.owner_user_id || params.userId || '').trim() || null
  const billingEmail = String(params.profile?.from_email || '').trim() || null
  const orgName = String(params.profile?.company_name || '').trim() || titleizeWorkspaceId(workspaceId)

  const trialEnd = new Date()
  trialEnd.setDate(trialEnd.getDate() + 7)

  const insertResult = await (admin.from('saas_organizations') as any)
    .insert({
      name: orgName,
      slug: workspaceId,
      owner_id: ownerUserId,
      billing_email: billingEmail,
      plan_id: 'trial',
      trial_ends_at: trialEnd.toISOString(),
      status: 'active',
    })
    .select('id')
    .maybeSingle()

  if (insertResult.data?.id) {
    return String(insertResult.data.id)
  }

  if (insertResult.error && String(insertResult.error.code || '') !== '23505') {
    throw new Error(insertResult.error.message || 'Failed to create workspace organization')
  }

  const existingOrgId = await loadOrgIdBySlug(admin, workspaceId)
  if (!existingOrgId) {
    throw new Error('Failed to resolve seeded workspace organization')
  }

  return existingOrgId
}

async function upsertOrgMembershipFromWorkspace(
  admin: ReturnType<typeof createClient>,
  params: {
    orgId: string
    userId: string
    workspaceRole: ScopeRole
  },
): Promise<boolean> {
  const orgId = String(params.orgId || '').trim()
  const userId = String(params.userId || '').trim()
  if (!orgId || !userId) return false

  const existingMembership = await (admin.from('saas_memberships') as any)
    .select('role,status')
    .eq('org_id', orgId)
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  if (existingMembership.error && String(existingMembership.error.code || '') !== 'PGRST116') {
    throw new Error(existingMembership.error.message || 'Failed to resolve organization membership')
  }

  const nextRole = strongerRole(existingMembership.data?.role ?? null, params.workspaceRole)
  const nextStatus = 'active'
  const currentRole = existingMembership.data?.role ? normalizeScopeRole(existingMembership.data.role) : null
  const currentStatus = String(existingMembership.data?.status || '').trim().toLowerCase()

  if (currentRole === nextRole && currentStatus === nextStatus) {
    return false
  }

  const { error } = await (admin.from('saas_memberships') as any).upsert(
    {
      org_id: orgId,
      user_id: userId,
      role: nextRole,
      status: nextStatus,
    },
    { onConflict: 'org_id,user_id' },
  )

  if (error) {
    throw new Error(error.message || 'Failed to sync organization membership from workspace membership')
  }

  return true
}

async function refreshOrganizationSeatCounts(
  admin: ReturnType<typeof createClient>,
  orgIds: string[],
): Promise<void> {
  for (const orgId of uniqueStrings(orgIds)) {
    const { count, error: countError } = await (admin.from('saas_memberships') as any)
      .select('id', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .eq('status', 'active')

    if (countError) {
      throw new Error(countError.message || 'Failed to count active organization memberships')
    }

    const { error: updateError } = await (admin.from('saas_organizations') as any)
      .update({ seats_used: Number(count ?? 0) })
      .eq('id', orgId)

    if (updateError) {
      throw new Error(updateError.message || 'Failed to refresh organization seat count')
    }
  }
}

async function repairAuthorizationTenantLinks(
  admin: ReturnType<typeof createClient>,
  userId: string,
  requestedWorkspaceId?: string | null,
): Promise<void> {
  const normalizedUserId = String(userId || '').trim()
  const normalizedRequestedWorkspaceId = String(requestedWorkspaceId || '').trim()
  if (!normalizedUserId) return

  let workspaceMemberships = await loadWorkspaceMemberships(admin, normalizedUserId)
  const prelinkedWorkspaceIds = new Set<string>()

  if (workspaceMemberships.length === 0) {
    const prelinkedActions: Array<{ workspaceId: string; role: ScopeRole; source: string }> = []

    const acceptedInviteRepairs = await loadAcceptedWorkspaceInviteRepairs(admin, normalizedUserId)
    for (const invite of acceptedInviteRepairs) {
      const changed = await upsertWorkspaceMembership(admin, {
        workspaceId: invite.workspace_id,
        userId: normalizedUserId,
        role: invite.role,
      })
      if (changed) {
        prelinkedWorkspaceIds.add(invite.workspace_id)
        prelinkedActions.push({
          workspaceId: invite.workspace_id,
          role: invite.role,
          source: 'accepted_invite',
        })
      }
    }

    const ownedWorkspaceIds = await loadOwnedWorkspaceIds(admin, {
      userId: normalizedUserId,
    })
    for (const workspaceId of ownedWorkspaceIds) {
      const changed = await upsertWorkspaceMembership(admin, {
        workspaceId,
        userId: normalizedUserId,
        role: 'owner',
      })
      if (changed) {
        prelinkedWorkspaceIds.add(workspaceId)
        prelinkedActions.push({
          workspaceId,
          role: 'owner',
          source: 'workspace_profile_owner',
        })
      }
    }

    const orgMemberships = await loadOrgMemberships(admin, normalizedUserId)
    const workspaceIdsByOrg = await loadWorkspaceIdsByOrg(
      admin,
      orgMemberships.map((membership) => membership.org_id),
    )

    for (const orgMembership of orgMemberships) {
      const orgWorkspaceIds = workspaceIdsByOrg.get(orgMembership.org_id) ?? []
      if (orgWorkspaceIds.length !== 1) continue

      const workspaceId = orgWorkspaceIds[0]
      if (!workspaceId) continue

      const changed = await upsertWorkspaceMembership(admin, {
        workspaceId,
        userId: normalizedUserId,
        role: orgMembership.role,
      })
      if (changed) {
        prelinkedWorkspaceIds.add(workspaceId)
        prelinkedActions.push({
          workspaceId,
          role: orgMembership.role,
          source:
            normalizedRequestedWorkspaceId && normalizedRequestedWorkspaceId === workspaceId
              ? 'requested_single_workspace_org'
              : 'single_workspace_org',
        })
      }
    }

    if (prelinkedActions.length > 0) {
      for (const action of prelinkedActions) {
        emitAuthAuditEvent({
          userId: normalizedUserId,
          workspaceId: action.workspaceId,
          action: 'fallback_triggered',
          result: 'fallback',
          reason: 'Recovered workspace membership from canonical workspace ownership evidence',
          target: 'workspace_memberships',
          metadata: {
            strategy: action.source,
            role: action.role,
          },
        })
      }
    }

    workspaceMemberships = await loadWorkspaceMemberships(admin, normalizedUserId)
  }

  if (workspaceMemberships.length === 0) return

  const workspaceMembershipById = new Map(
    workspaceMemberships.map((membership) => [membership.workspace_id, membership]),
  )
  const workspaceIds = uniqueStrings(workspaceMemberships.map((membership) => membership.workspace_id))
  const workspaceOrgMap = await loadWorkspaceOrgMap(admin, workspaceIds)
  const repairProfiles = await loadWorkspaceRepairProfiles(admin, workspaceIds)
  let userOrgIds = await loadUserOrgIds(admin, normalizedUserId)
  const touchedOrgIds = new Set<string>()

  for (const workspaceId of workspaceIds) {
    const workspaceMembership = workspaceMembershipById.get(workspaceId)
    if (!workspaceMembership) continue

    let orgId = workspaceOrgMap.get(workspaceId) ?? null
    let mappingStrategy: string | null = null

    if (!orgId) {
      if (
        userOrgIds.length === 1 &&
        (workspaceIds.length === 1 || workspaceId === normalizedRequestedWorkspaceId)
      ) {
        orgId = userOrgIds[0] ?? null
        mappingStrategy = orgId ? 'single_user_org' : null
      }

      if (!orgId) {
        const ownerUserId = String(repairProfiles.get(workspaceId)?.owner_user_id || '').trim()
        if (ownerUserId) {
          const ownerOrgIds = await loadUserOrgIds(admin, ownerUserId)
          if (ownerOrgIds.length === 1) {
            orgId = ownerOrgIds[0] ?? null
            mappingStrategy = orgId ? 'single_owner_org' : null
          }
        }
      }

      if (!orgId) {
        orgId = await loadOrgIdBySlug(admin, workspaceId)
        mappingStrategy = orgId ? 'workspace_slug' : null
      }

      if (!orgId && userOrgIds.length === 0) {
        orgId = await ensureWorkspaceSeedOrganization(admin, {
          workspaceId,
          userId: normalizedUserId,
          profile: repairProfiles.get(workspaceId) ?? null,
        })
        mappingStrategy = orgId ? 'workspace_seed' : null
      }

      if (!orgId) {
        emitAuthAuditEvent({
          userId: normalizedUserId,
          workspaceId,
          action: 'fallback_triggered',
          result: 'error',
          reason: 'Workspace organization mapping is ambiguous',
          target: 'saas_workspace_org_map',
          metadata: {
            strategiesTried: ['single_user_org', 'single_owner_org', 'workspace_slug', 'workspace_seed'],
          },
        })
        continue
      }

      const { error } = await (admin.from('saas_workspace_org_map') as any).upsert(
        {
          workspace_id: workspaceId,
          org_id: orgId,
        },
        { onConflict: 'workspace_id,org_id' },
      )

      if (error) {
        throw new Error(error.message || 'Failed to repair workspace organization mapping')
      }

      workspaceOrgMap.set(workspaceId, orgId)
      touchedOrgIds.add(orgId)

      emitAuthAuditEvent({
        userId: normalizedUserId,
        orgId,
        workspaceId,
        action: 'fallback_triggered',
        result: 'fallback',
        reason: 'Recovered workspace organization mapping from canonical workspace evidence',
        target: 'saas_workspace_org_map',
        metadata: {
          strategy: mappingStrategy,
        },
      })
    }

    if (!orgId) continue

    const membershipChanged = await upsertOrgMembershipFromWorkspace(admin, {
      orgId,
      userId: normalizedUserId,
      workspaceRole: workspaceMembership.role,
    })

    if (!userOrgIds.includes(orgId)) {
      userOrgIds = [...userOrgIds, orgId]
    }

    if (membershipChanged) {
      touchedOrgIds.add(orgId)
      emitAuthAuditEvent({
        userId: normalizedUserId,
        orgId,
        workspaceId,
        action: 'fallback_triggered',
        result: 'fallback',
        reason: 'Recovered organization membership from active workspace membership',
        target: 'saas_memberships',
        metadata: {
          workspaceRole: workspaceMembership.role,
        },
      })
    }
  }

  if (prelinkedWorkspaceIds.size > 0) {
    for (const workspaceId of prelinkedWorkspaceIds) {
      const orgId = workspaceOrgMap.get(workspaceId) ?? null
      emitAuthAuditEvent({
        userId: normalizedUserId,
        orgId,
        workspaceId,
        action: 'fallback_triggered',
        result: 'fallback',
        reason: 'Resolved authorization context after reattaching workspace membership',
        target: 'resolve_authorization_context',
        metadata: {
          repairedMembership: true,
        },
      })
    }
  }

  if (touchedOrgIds.size > 0) {
    await refreshOrganizationSeatCounts(admin, Array.from(touchedOrgIds))
  }
}

function buildAccessScope(params: {
  workspaceId: string
  orgId: string | null
  rawPlanId: string | null | undefined
  planType?: string | null
  workspaceRole: ScopeRole | null | undefined
  orgRole: ScopeRole | null | undefined
  platformAdmin: boolean
  trialEndsAt?: string | null
  mrrCents?: number
  lifetimeAccess?: boolean | null
}): AccessScope {
  const normalizedPlan = normalizeProductPlan(params.rawPlanId)
  const resolvedPlanType = resolvePlanType({
    plan_type: params.planType,
    lifetime_access: params.lifetimeAccess,
  })
  const expiredTrial =
    Boolean(params.trialEndsAt) &&
    (params.mrrCents ?? 0) <= 0 &&
    isTrialExpired(params.trialEndsAt, params.mrrCents ?? 0)

  // During an active trial, grant at least Pro-tier permissions so users
  // can access the full feature set they are trialing.
  let effectivePlan = resolvedPlanType === 'ltd' ? 'ecosystem' : toAccessPlan(normalizedPlan)
  if (!params.platformAdmin && resolvedPlanType !== 'ltd' && expiredTrial) {
    effectivePlan = 'nest'
  } else if (
    !params.platformAdmin &&
    resolvedPlanType !== 'ltd' &&
    !['funded', 'portfolio', 'ecosystem'].includes(effectivePlan)
  ) {
    const onTrial = params.trialEndsAt && !isTrialExpired(params.trialEndsAt, params.mrrCents ?? 0)
    if (onTrial) {
      effectivePlan = 'funded'
    }
  }

  const permissions =
    params.platformAdmin || resolvedPlanType === 'ltd'
      ? ALL_ACCESS_PERMISSIONS
      : PERMISSIONS_BY_PLAN[effectivePlan]

  return {
    role: params.platformAdmin ? 'admin' : 'member',
    plan: effectivePlan,
    permissions: Array.from(new Set(permissions)),
    workspaceId: params.workspaceId,
    orgId: params.orgId,
    rawPlanId: normalizedPlan,
    planType: resolvedPlanType,
  }
}

export async function resolveAuthorizationContext(
  admin: ReturnType<typeof createClient>,
  params: ResolveAuthorizationContextParams,
): Promise<AuthorizationContext> {
  const userId = String(params.userId || '').trim()
  if (!userId) {
    throw new Error('User identity missing from token')
  }

  const requestedOrgId = String(params.requestedOrgId || '').trim()
  const requestedWorkspaceId = String(params.requestedWorkspaceId || '').trim()
  const platformAdmin = await isPlatformAdmin(admin, userId)
  await repairAuthorizationTenantLinks(admin, userId, requestedWorkspaceId)
  const memberships = await loadOrgMemberships(admin, userId)
  const orgMembershipById = new Map(memberships.map((membership) => [membership.org_id, membership]))
  const orgCatalogById = new Map(memberships.map((membership) => [membership.org_id, membership.org]))
  const workspaceMemberships = await loadWorkspaceMemberships(admin, userId)
  const workspaceMembershipById = new Map(workspaceMemberships.map((membership) => [membership.workspace_id, membership]))

  const platformWorkspaceIds = platformAdmin ? await loadPlatformAdminWorkspaceIds(admin) : []
  const workspaceIds = uniqueStrings([
    ...workspaceMemberships.map((membership) => membership.workspace_id),
    ...platformWorkspaceIds,
  ])

  const workspaceOrgMap = await loadWorkspaceOrgMap(admin, workspaceIds)
  const extraOrgIds = uniqueStrings(
    Array.from(workspaceOrgMap.values()).filter((orgId) => !orgCatalogById.has(orgId)),
  )
  const extraOrgsById = await loadOrganizationsByIds(admin, extraOrgIds)
  for (const [orgId, org] of extraOrgsById.entries()) {
    orgCatalogById.set(orgId, org)
  }

  const workspaceProfiles = await loadWorkspaceProfiles(admin, workspaceIds)
  const acceptedInviteWorkspaceIds = await loadAcceptedWorkspaceInviteIds(admin, userId, workspaceIds)

  const workspaces = sortWorkspaceMemberships(
    workspaceIds
      .map((workspaceId) => {
        const membership = workspaceMembershipById.get(workspaceId) ?? null
        if (!membership && !platformAdmin) return null

        const orgId = workspaceOrgMap.get(workspaceId) ?? null
        const orgMembership = orgId ? orgMembershipById.get(orgId) ?? null : null
        const orgSummary = orgId ? orgCatalogById.get(orgId) ?? null : null
        const profile = workspaceProfiles.get(workspaceId) ?? null
        const name = String(profile?.company_name || '').trim() || null
        const workspaceRole = membership ? normalizeScopeRole(membership.role) : 'admin'
        const access = buildAccessScope({
          workspaceId,
          orgId,
          rawPlanId: orgSummary?.plan_id,
          planType: orgSummary?.plan_type ?? null,
          workspaceRole,
          orgRole: orgMembership?.role ?? null,
          platformAdmin,
          trialEndsAt: orgSummary?.trial_ends_at ?? null,
          mrrCents: orgSummary?.mrr_cents ?? 0,
          lifetimeAccess: orgSummary?.lifetime_access ?? false,
        })

        return {
          workspaceId,
          orgId,
          workspaceRole,
          orgRole: orgMembership?.role ?? null,
          joinedViaInvite: acceptedInviteWorkspaceIds.has(workspaceId),
          name,
          profile,
          access,
        } satisfies AuthorizationWorkspace
      })
      .filter((workspace): workspace is AuthorizationWorkspace => Boolean(workspace)),
  )

  const requestedWorkspace = requestedWorkspaceId
    ? workspaces.find((workspace) => workspace.workspaceId === requestedWorkspaceId) ?? null
    : null
  const requestedOrgMembership = requestedOrgId ? orgMembershipById.get(requestedOrgId) ?? null : null
  const currentWorkspace =
    requestedWorkspace
    ?? (requestedOrgMembership
      ? workspaces.find((workspace) => workspace.orgId === requestedOrgMembership.org_id) ?? null
      : null)
    ?? workspaces[0]
    ?? null

  const currentOrgId =
    currentWorkspace?.orgId
    ?? requestedOrgMembership?.org_id
    ?? memberships[0]?.org_id
    ?? null
  const currentOrgSummary = currentOrgId ? orgCatalogById.get(currentOrgId) ?? null : null
  const currentOrgMembership = currentOrgId ? orgMembershipById.get(currentOrgId) ?? null : null
  const currentAccess = currentWorkspace?.access ?? null
  const trialStatus = toTrialStatus(currentOrgSummary)
  const permissions = currentAccess?.permissions ?? (platformAdmin ? ALL_ACCESS_PERMISSIONS : [])
  const featureEntitlements = buildFeatureEntitlements(permissions)

  const authorization: AuthorizationContext = {
    userId,
    platformRole: platformAdmin ? 'platform_admin' : 'user',
    isAdmin: platformAdmin,
    currentOrgId,
    currentWorkspaceId: currentWorkspace?.workspaceId ?? null,
    currentOrg: currentOrgSummary,
    orgRole: currentWorkspace?.orgRole ?? currentOrgMembership?.role ?? null,
    workspaceRole: currentWorkspace?.workspaceRole ?? null,
    plan: currentOrgSummary?.plan_id ? normalizeProductPlan(currentOrgSummary.plan_id) : null,
    trialStatus,
    permissions,
    featureEntitlements,
    memberships,
    workspaces,
    access: currentAccess,
    trialExpired: trialStatus === 'expired',
    needsProvisioning: !platformAdmin && workspaces.length === 0,
  }

  emitAuthAuditEvent({
    userId,
    orgId: authorization.currentOrgId,
    workspaceId: authorization.currentWorkspaceId,
    action: 'role_resolved',
    result: 'allowed',
    reason: 'Authorization context resolved',
    metadata: {
      platformRole: authorization.platformRole,
      orgRole: authorization.orgRole,
      workspaceRole: authorization.workspaceRole,
      workspaces: workspaces.length,
      memberships: memberships.length,
      needsProvisioning: authorization.needsProvisioning,
    },
  })

  return authorization
}

export async function resolveUserAccess(
  admin: any,
  params: ResolveUserAccessParams,
): Promise<AccessScope> {
  const workspaceId = String(params.workspaceId || '').trim()
  if (!workspaceId) {
    throw new Error('workspaceId is required')
  }

  if (params.isServiceRole) {
    return {
      role: 'admin',
      plan: 'ecosystem',
      permissions: ALL_ACCESS_PERMISSIONS,
      workspaceId,
      orgId: null,
      rawPlanId: 'ecosystem',
      planType: 'subscription',
    }
  }

  const authorization = await resolveAuthorizationContext(admin, {
    userId: params.userId,
    requestedWorkspaceId: workspaceId,
  })

  const access = authorization.workspaces.find((workspace) => workspace.workspaceId === workspaceId)?.access ?? null
  if (!access) {
    emitAuthAuditEvent({
      userId: authorization.userId,
      orgId: authorization.currentOrgId,
      workspaceId,
      action: 'access_denied',
      result: 'denied',
      reason: 'Workspace access denied',
      target: 'resolve_user_access',
    })
    throw new Error('Workspace access denied')
  }

  if (authorization.platformRole === 'platform_admin') {
    emitAuthAuditEvent({
      userId: authorization.userId,
      orgId: authorization.currentOrgId,
      workspaceId,
      action: 'admin_access',
      result: 'allowed',
      reason: 'Platform admin workspace access granted',
      target: 'resolve_user_access',
    })
  }

  return access
}

export function hasAccessPermission(access: AccessScope, permission: string): boolean {
  if (access.permissions.includes(permission)) return true
  const normalized = LEGACY_PERMISSION_ALIASES[permission] ?? permission
  if (access.permissions.includes(normalized)) return true
  return (FEATURE_ALIASES[normalized] ?? []).some((alias) => access.permissions.includes(alias))
}
