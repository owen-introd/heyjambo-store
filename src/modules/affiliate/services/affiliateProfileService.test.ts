import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUserMock = vi.hoisted(() => vi.fn())
const fromMock = vi.hoisted(() => vi.fn())
const invokeEdgeApiMock = vi.hoisted(() => vi.fn())

vi.mock('@/config/brand', () => ({
  brand: {
    appUrl: 'https://app.foundersnest.io',
  },
}))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: getUserMock,
    },
    from: fromMock,
  },
}))

vi.mock('@/lib/api', () => ({
  invokeEdgeApi: invokeEdgeApiMock,
}))

import { ensureAffiliateProfile } from './affiliateProfileService'

type TableScenario = {
  selectResult?: { data: any; error: any }
  updateResult?: { data: any; error: any }
  insertResults?: Array<{ data: any; error: any }>
}

function configureAffiliatesTable(scenario: TableScenario) {
  const insertQueue = [...(scenario.insertResults ?? [])]

  const selectChain = {
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(async () => scenario.selectResult ?? { data: null, error: null }),
  }

  const updateSelectChain = {
    single: vi.fn(async () => scenario.updateResult ?? { data: null, error: null }),
  }

  const updateEqChain = {
    select: vi.fn(() => updateSelectChain),
  }

  const updateChain = {
    eq: vi.fn(() => updateEqChain),
  }

  const insertSelectChain = {
    single: vi.fn(async () => insertQueue.shift() ?? { data: null, error: null }),
  }

  const insertChain = {
    select: vi.fn(() => insertSelectChain),
  }

  fromMock.mockImplementation((table: string) => {
    if (table !== 'affiliates') {
      throw new Error(`Unexpected table: ${table}`)
    }

    return {
      select: vi.fn(() => selectChain),
      update: vi.fn(() => updateChain),
      insert: vi.fn(() => insertChain),
    }
  })
}

describe('ensureAffiliateProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUserMock.mockResolvedValue({
      error: null,
      data: {
        user: {
          id: 'user_123',
          email: 'founder@example.com',
          user_metadata: {
            full_name: 'Ava Founder',
          },
        },
      },
    })
  })

  it('creates an affiliate profile directly for workspace owners without hitting messaging-bus', async () => {
    configureAffiliatesTable({
      selectResult: { data: null, error: null },
      insertResults: [
        {
          data: {
            id: 'affiliate_123',
            referral_code: 'ava-founder',
            display_name: 'Ava Founder',
            status: 'active',
          },
          error: null,
        },
      ],
    })

    const result = await ensureAffiliateProfile('ws_affiliate_direct')

    expect(result.success).toBe(true)
    expect(result.affiliate?.referral_code).toBe('ava-founder')
    expect(result.referralLink).toBe('https://app.foundersnest.io/signup?r=ava-founder')
    expect(invokeEdgeApiMock).not.toHaveBeenCalled()
  })

  it('falls back to messaging-bus only when direct database access is blocked by policy', async () => {
    configureAffiliatesTable({
      selectResult: {
        data: null,
        error: {
          message: 'new row violates row-level security policy',
        },
      },
    })
    invokeEdgeApiMock.mockResolvedValue({
      success: true,
      affiliate: {
        id: 'affiliate_edge',
        referral_code: 'edge-code',
      },
      referralLink: 'https://app.foundersnest.io/signup?r=edge-code',
    })

    const result = await ensureAffiliateProfile('ws_affiliate_edge')

    expect(invokeEdgeApiMock).toHaveBeenCalledWith('messaging-bus', {
      action: 'ensure_affiliate_profile',
      workspaceId: 'ws_affiliate_edge',
      source: 'partners',
      module: 'affiliate',
    })
    expect(result.success).toBe(true)
    expect(result.affiliate?.referral_code).toBe('edge-code')
  })
})
