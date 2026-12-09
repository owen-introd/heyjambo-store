import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { InviteAffiliateModal } from './InviteAffiliateModal'

const sendAffiliateInviteEmail = vi.fn()
const toastSuccess = vi.fn()
const toastError = vi.fn()

vi.mock('../services/inviteAffiliateService', () => ({
  sendAffiliateInviteEmail: (...args: unknown[]) => sendAffiliateInviteEmail(...args),
}))

vi.mock('@/components/ui/sonner', () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccess(...args),
    error: (...args: unknown[]) => toastError(...args),
  },
}))

describe('InviteAffiliateModal', () => {
  beforeEach(() => {
    sendAffiliateInviteEmail.mockReset()
    toastSuccess.mockReset()
    toastError.mockReset()
    vi.stubGlobal('navigator', {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    })
  })

  it('generates the referral link through the provided callback when a referral link is missing', async () => {
    const onGenerateLink = vi.fn().mockResolvedValue(undefined)

    render(
      <InviteAffiliateModal
        open
        onClose={vi.fn()}
        workspaceId="workspace_alpha"
        inviterUserId="user_123"
        inviterName="Alex Founder"
        inviterEmail="alex@foundersnest.io"
        referralLink={null}
        onGenerateLink={onGenerateLink}
      />,
    )

    await waitFor(() => expect(onGenerateLink).toHaveBeenCalled())
  })

  it('sends the invite email with the generated payload', async () => {
    sendAffiliateInviteEmail.mockResolvedValue({ success: true, deliveryMode: 'transactional' })

    render(
      <InviteAffiliateModal
        open
        onClose={vi.fn()}
        workspaceId="workspace_alpha"
        inviterUserId="user_123"
        inviterName="Alex Founder"
        inviterEmail="alex@foundersnest.io"
        referralLink="https://app.foundersnest.io/signup?r=alex"
        rewardContext={{ rewardId: 'aws', rewardName: 'AWS Activate' }}
        onGenerateLink={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText(/Founder's Name/i), { target: { value: 'Jamie' } })
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'jamie@startup.com' } })
    fireEvent.click(screen.getByRole('button', { name: /refer a founder/i }))

    await waitFor(() =>
      expect(sendAffiliateInviteEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: 'workspace_alpha',
          inviterUserId: 'user_123',
          inviterName: 'Alex Founder',
          inviterEmail: 'alex@foundersnest.io',
          inviteeName: 'Jamie',
          inviteeEmail: 'jamie@startup.com',
          personalMessage: expect.stringContaining("Hey Jamie!"),
          referralLink: 'https://app.foundersnest.io/signup?r=alex',
          rewardContext: { rewardId: 'aws', rewardName: 'AWS Activate' },
        }),
      ),
    )

    expect(screen.getByText(/Referral invite sent!/i)).toBeInTheDocument()
    expect(toastSuccess).toHaveBeenCalledWith('Referral invite sent through Customer.io.')
  })
})
