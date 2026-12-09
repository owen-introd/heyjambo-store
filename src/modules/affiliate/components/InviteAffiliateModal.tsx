import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { toast } from '@/components/ui/sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { sendAffiliateInviteEmail } from '../services/inviteAffiliateService'

type InviteAffiliateModalProps = {
  open: boolean
  onClose: () => void
  workspaceId: string
  inviterUserId: string | null
  inviterName: string
  inviterEmail?: string | null
  referralLink: string | null
  rewardContext?: {
    rewardId?: string
    rewardName?: string
  } | null
  onGenerateLink: () => Promise<void> | void
}

const PURPLE = '#9b30ff'
const PURPLE_LIGHT = 'rgba(155,48,255,0.10)'
const BORDER = '#e2e8f0'

async function copyToClipboard(value: string, successMessage: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(successMessage)
  } catch {
    toast.error('Unable to copy the referral link.')
  }
}

function buildNestingInviteMessage(
  templateIndex: number,
  inviteeName: string,
  inviterName: string,
  referralLink: string,
): string {
  const safeName = String(inviteeName || '').trim() || 'there'
  const sender = String(inviterName || '').trim() || 'Founder'

  if (templateIndex === 0) {
    return `Hey ${safeName}!\n\nI've been using FoundersNest and it's honestly been a game-changer — AI-powered funding discovery inside Telegram. Non-dilutive grants, accelerators, and government programs across 40+ countries, matched to your stage.\n\nNo equity. No VC gatekeeping. Just real signal.\n\nThought of you — here's my link to get you in:\n${referralLink}\n\nWould love to compare notes once you're inside!\n\n— ${sender}`
  }

  if (templateIndex === 1) {
    return `Hi ${safeName},\n\nHad to share this with you — I've been using FoundersNest and it's one of the most useful tools I've found as a founder.\n\nIt surfaces non-dilutive funding across 40+ countries (grants, accelerators, gov programs) right inside Telegram. No pitch decks to VCs, no equity.\n\nUse my link to get in:\n${referralLink}\n\nLet me know what you think!\n\n— ${sender}`
  }

  return `${safeName}!\n\nQuick one — I've been using FoundersNest to surface funding opportunities and wanted to bring you in.\n\nNon-dilutive grants, accelerators, and government programs across 40+ countries. Zero equity, zero gatekeepers. Lives inside Telegram.\n\nMy invite link:\n${referralLink}\n\nLet's build together!\n\n— ${sender}`
}

export function InviteAffiliateModal({
  open,
  onClose,
  workspaceId,
  inviterUserId,
  inviterName,
  inviterEmail,
  referralLink,
  rewardContext,
  onGenerateLink,
}: InviteAffiliateModalProps) {
  const [inviteeName, setInviteeName] = useState('')
  const [inviteeEmail, setInviteeEmail] = useState('')
  const [customMessage, setCustomMessage] = useState('')
  const [messageDirty, setMessageDirty] = useState(false)
  const [templateIndex, setTemplateIndex] = useState(0)
  const [step, setStep] = useState<'compose' | 'sent'>('compose')
  const [busy, setBusy] = useState<'generateLink' | 'copy' | 'send' | 'ai' | null>(null)

  useEffect(() => {
    if (!open) return
    setInviteeName('')
    setInviteeEmail('')
    setCustomMessage('')
    setMessageDirty(false)
    setTemplateIndex(0)
    setStep('compose')
    setBusy(null)
  }, [open])

  const resolvedLink = String(referralLink || '').trim()

  useEffect(() => {
    if (!open || resolvedLink) return
    setBusy('generateLink')
    Promise.resolve(onGenerateLink())
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : 'Unable to generate the referral link.')
      })
      .finally(() => setBusy((current) => (current === 'generateLink' ? null : current)))
  }, [onGenerateLink, open, resolvedLink])

  const generatedMessage = useMemo(
    () => buildNestingInviteMessage(templateIndex, inviteeName, inviterName, resolvedLink),
    [inviteeName, inviterName, resolvedLink, templateIndex],
  )
  const messageValue = messageDirty ? customMessage : generatedMessage

  if (!open) return null

  const handleCopyLink = () => {
    if (!resolvedLink) {
      toast.error('Generate a referral link before copying it.')
      return
    }
    setBusy('copy')
    void copyToClipboard(resolvedLink, 'Referral link copied!').finally(() => {
      setBusy((current) => (current === 'copy' ? null : current))
    })
  }

  const handleGenerateAi = () => {
    if (!inviteeName.trim()) {
      toast.error("Enter the founder's name first")
      return
    }
    setBusy('ai')
    setMessageDirty(true)
    setCustomMessage(buildNestingInviteMessage(templateIndex, inviteeName, inviterName, resolvedLink))
    toast.success('AI email ready!')
    setBusy(null)
  }

  const handleReset = () => {
    setCustomMessage('')
    setMessageDirty(false)
    setTemplateIndex(0)
    if (!inviteeName.trim()) return
    setCustomMessage(buildNestingInviteMessage(0, inviteeName || '[Name]', inviterName, resolvedLink))
    setMessageDirty(true)
  }

  const handleSendInvite = () => {
    if (!resolvedLink) {
      toast.error('Generate a referral link before sending the invite.')
      return
    }
    if (!inviterUserId) {
      toast.error('Your account session is required to send invites.')
      return
    }
    if (!inviteeName.trim() || !inviteeEmail.trim()) {
      toast.error('Fill in name and email first')
      return
    }

    setBusy('send')
    void sendAffiliateInviteEmail({
      workspaceId,
      inviterUserId,
      inviterName,
      inviterEmail,
      inviteeName,
      inviteeEmail,
      personalMessage: messageValue,
      referralLink: resolvedLink,
      rewardContext,
    })
      .then((result) => {
        if (!result.success) {
          throw new Error(result.error || 'Invite email failed to send.')
        }
        toast.success(
          result.deliveryMode === 'transactional'
            ? 'Referral invite sent through Customer.io.'
            : 'Referral invite queued for Customer.io.',
        )
        setStep('sent')
      })
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : 'Invite email failed to send.')
      })
      .finally(() => setBusy((current) => (current === 'send' ? null : current)))
  }

  const fieldStyle: CSSProperties = {
    fontFamily: 'var(--font-sans)',
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    color: 'var(--text-dark)',
    fontSize: 13,
    padding: '9px 12px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  }

  const textareaStyle: CSSProperties = {
    ...fieldStyle,
    display: 'block',
    width: '100%',
    minWidth: '100%',
    maxWidth: '100%',
    minHeight: 220,
    fontSize: 12,
    lineHeight: 1.65,
    resize: 'vertical',
    marginBottom: 12,
  }

  if (step === 'sent') {
    return (
      <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : null)}>
        <DialogContent hideClose className="max-w-[440px] rounded-[24px] border-slate-200 bg-white p-9 text-center shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
          <DialogHeader className="sr-only">
            <DialogTitle>Referral invite sent</DialogTitle>
            <DialogDescription>Referral invite delivery confirmation.</DialogDescription>
          </DialogHeader>
          <div
            style={{
              fontSize: 54,
              marginBottom: 16,
              display: 'inline-block',
              animation: 'floatY 2.5s ease-in-out infinite',
            }}
          >
            🪺
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Referral invite sent!</div>
          <div style={{ color: 'var(--text-mid)', fontSize: 13, marginBottom: 28, lineHeight: 1.7 }}>
            Your invite to <strong>{inviteeName || 'the founder'}</strong> is on its way.
            <br />
            You earn commissions the moment they join and convert.
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              onClick={() => {
                setStep('compose')
                setInviteeName('')
                setInviteeEmail('')
                setCustomMessage('')
                setMessageDirty(false)
                setTemplateIndex(0)
              }}
              style={{
                background: PURPLE,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '9px 20px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >
              Refer Another Founder
            </button>
            <button
              onClick={onClose}
              style={{
                background: '#fff',
                color: 'var(--text-mid)',
                border: `1px solid ${BORDER}`,
                borderRadius: 8,
                padding: '9px 16px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >
              Close
            </button>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : null)}>
      <DialogContent hideClose className="max-h-[90vh] max-w-[560px] overflow-y-auto rounded-[24px] border-slate-200 bg-white p-7 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
        <DialogHeader className="sr-only">
          <DialogTitle>Affiliate Program Invite</DialogTitle>
          <DialogDescription>Invite a founder and earn when they join.</DialogDescription>
        </DialogHeader>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: PURPLE_LIGHT,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
              }}
            >
              🪺
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Affiliate Program Invite</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Invite a founder. Earn when they join.</div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#f3f4f6',
              border: 'none',
              borderRadius: 8,
              width: 30,
              height: 30,
              cursor: 'pointer',
              fontSize: 16,
              color: '#6b7280',
              lineHeight: '30px',
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div
          style={{
            background: '#f5f3ff',
            border: '1px solid #ddd6fe',
            borderRadius: 10,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18,
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 9,
                color: '#7c3aed',
                fontFamily: 'var(--font-mono)',
                letterSpacing: '.08em',
                marginBottom: 2,
              }}
            >
              YOUR REFERRAL LINK
            </div>
            <div
              id="invite-affiliate-link"
              style={{
                fontSize: 12,
                color: PURPLE,
                fontFamily: 'var(--font-mono)',
                fontWeight: 600,
                wordBreak: 'break-all',
              }}
            >
              {resolvedLink || 'Generating your referral link…'}
            </div>
          </div>
          <button
            onClick={handleCopyLink}
            disabled={!resolvedLink || busy === 'generateLink' || busy === 'copy'}
            style={{
              background: PURPLE_LIGHT,
              color: PURPLE,
              border: '1px solid #ddd6fe',
              borderRadius: 6,
              padding: '5px 12px',
              fontSize: 11,
              fontWeight: 700,
              cursor: !resolvedLink || busy === 'generateLink' ? 'not-allowed' : 'pointer',
              fontFamily: 'var(--font-sans)',
              opacity: !resolvedLink || busy === 'generateLink' ? 0.6 : 1,
              flexShrink: 0,
            }}
          >
            {busy === 'copy' ? 'Copying…' : 'Copy'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <label
              htmlFor="invite-affiliate-name"
              style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-mid)', marginBottom: 5 }}
            >
              Founder's Name
            </label>
            <input
              id="invite-affiliate-name"
              value={inviteeName}
              onChange={(event) => setInviteeName(event.target.value)}
              placeholder="Alex Chen"
              style={fieldStyle}
            />
          </div>
          <div>
            <label
              htmlFor="invite-affiliate-email"
              style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-mid)', marginBottom: 5 }}
            >
              Email Address
            </label>
            <input
              id="invite-affiliate-email"
              type="email"
              value={inviteeEmail}
              onChange={(event) => setInviteeEmail(event.target.value)}
              placeholder="alex@startup.io"
              style={fieldStyle}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-mid)' }}>Invite Message</div>
          <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
            {[0, 1, 2].map((index) => (
              <button
                key={index}
                onClick={() => {
                  setTemplateIndex(index)
                  setCustomMessage('')
                  setMessageDirty(false)
                }}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  border: `2px solid ${templateIndex === index ? PURPLE : BORDER}`,
                  background: templateIndex === index ? PURPLE_LIGHT : '#fff',
                  color: templateIndex === index ? PURPLE : '#9ca3af',
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: 'pointer',
                  lineHeight: 1,
                }}
              >
                {index + 1}
              </button>
            ))}
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>templates</span>
          </div>
        </div>

        <div style={{ width: '100%' }}>
          <textarea
            id="invite-affiliate-message"
            value={messageValue}
            onChange={(event) => {
              setCustomMessage(event.target.value)
              setMessageDirty(true)
            }}
            rows={9}
            style={textareaStyle}
            placeholder={`Write or generate a message for ${inviteeName || 'your founder friend'}...`}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <button
            onClick={handleGenerateAi}
            disabled={busy === 'ai'}
            style={{
              flex: 1,
              background: PURPLE,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px',
              fontSize: 12,
              fontWeight: 700,
              cursor: busy === 'ai' ? 'default' : 'pointer',
              fontFamily: 'var(--font-sans)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            {busy === 'ai' ? (
              <>
                <span
                  style={{
                    display: 'inline-block',
                    width: 13,
                    height: 13,
                    border: '2px solid rgba(255,255,255,.4)',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    animation: 'spin .7s linear infinite',
                  }}
                />
                Generating...
              </>
            ) : (
              '✦ AI Generate Email'
            )}
          </button>
          <button
            onClick={handleReset}
            style={{
              background: '#fff',
              color: 'var(--text-mid)',
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              padding: '10px 14px',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
            }}
          >
            Reset
          </button>
        </div>

        <div
          style={{
            background: 'var(--surface2)',
            borderRadius: 10,
            padding: '12px 0',
            marginBottom: 20,
            display: 'flex',
            border: `1px solid ${BORDER}`,
          }}
        >
          {[
            ['🎁', '$5', 'signup'],
            ['💳', '20%', '1st paid'],
            ['🔄', '15%', 'MRR'],
            ['📖', '25%', 'playbook'],
            ['👕', '12%', 'gear'],
          ].map(([icon, value, label]) => (
            <div
              key={label}
              style={{
                flex: 1,
                textAlign: 'center',
                borderRight: `1px solid ${BORDER}`,
              }}
            >
              <div style={{ fontSize: 16, marginBottom: 2 }}>{icon}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: PURPLE }}>{value}</div>
              <div style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{label}</div>
            </div>
          ))}
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 16, marginBottom: 2 }}>🪺</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#0d9488' }}>Refer</div>
            <div style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>them all</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleSendInvite}
            disabled={busy === 'send'}
            style={{
              flex: 1,
              background: PURPLE,
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              padding: '12px',
              fontSize: 13,
              fontWeight: 700,
              cursor: busy === 'send' ? 'default' : 'pointer',
              fontFamily: 'var(--font-sans)',
            }}
          >
            {busy === 'send' ? 'Sending...' : 'Refer a Founder'}
          </button>
          <button
            onClick={onClose}
            style={{
              background: '#fff',
              color: 'var(--text-mid)',
              border: `1px solid ${BORDER}`,
              borderRadius: 10,
              padding: '12px 18px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
            }}
          >
            Cancel
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
