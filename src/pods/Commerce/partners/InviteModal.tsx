import React from 'react';
import { ModalWrapper, CTAButton } from '@/pods/ui';
import { useInviteFounder } from './useInviteFounder';
import { COMMISSION_STRUCTURE } from './partners.adapter';

interface InviteModalProps {
  onClose: () => void;
  senderName: string;
  onToast: (msg: string, type?: string) => void;
  onConfetti: () => void;
}

export const InviteModal: React.FC<InviteModalProps> = ({ onClose, senderName, onToast, onConfetti }) => {
  const {
    fname, femail, emailBody, tmplIdx, loading, step,
    setFname, setFemail, setEmailBody, setTmplIdx,
    resetEmail, generateAIEmail, sendInvite, resetFlow,
    currentBody, refCode, referralLink, copyLink,
  } = useInviteFounder(senderName);

  const handleGenerateAI = async () => {
    try {
      await generateAIEmail();
      onToast('AI email ready!', 'nest');
    } catch (e: unknown) {
      onToast((e as Error).message, 'warning');
    }
  };

  const handleSend = () => {
    try {
      sendInvite();
      onConfetti();
    } catch (e: unknown) {
      onToast((e as Error).message, 'warning');
    }
  };

  const handleCopy = () => {
    copyLink();
    onToast('Referral link copied!', 'success');
  };

  if (step === 2) {
    return (
      <ModalWrapper onClose={onClose} width={440}>
        <div className="invite-modal__success">
          <div className="invite-modal__nest-icon">🪺</div>
          <h2 className="invite-modal__success-title">Nest sent!</h2>
          <p className="invite-modal__success-body">
            Your invite to <strong>{fname}</strong> is on its way.
            <br />
            You earn commissions the moment they join and convert.
          </p>
          <div className="invite-modal__success-actions">
            <CTAButton label="Nest Another Founder" variant="primary" onClick={resetFlow} />
            <CTAButton label="Close" variant="secondary" onClick={onClose} />
          </div>
        </div>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper onClose={onClose} width={560}>
      {/* Header */}
      <div className="invite-modal__header">
        <div className="invite-modal__header-icon">🪺</div>
        <div>
          <h2 className="invite-modal__title">Nesting Invite</h2>
          <p className="invite-modal__subtitle">Invite a founder. Earn when they join.</p>
        </div>
      </div>

      {/* Ref Link */}
      <div className="invite-modal__ref-link">
        <div>
          <div className="invite-modal__ref-label">YOUR NEST LINK</div>
          <div className="invite-modal__ref-value">{referralLink}</div>
        </div>
        <CTAButton label="Copy" variant="ghost" size="sm" onClick={handleCopy} />
      </div>

      {/* Name + Email */}
      <div className="invite-modal__fields">
        <div className="invite-modal__field">
          <label className="invite-modal__field-label">Founder's Name</label>
          <input value={fname} onChange={(e) => setFname(e.target.value)} placeholder="Alex Chen" />
        </div>
        <div className="invite-modal__field">
          <label className="invite-modal__field-label">Email Address</label>
          <input type="email" value={femail} onChange={(e) => setFemail(e.target.value)} placeholder="alex@startup.io" />
        </div>
      </div>

      {/* Template Picker */}
      <div className="invite-modal__template-row">
        <span className="invite-modal__field-label">Invite Message</span>
        <div className="invite-modal__template-dots">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              className={['invite-modal__dot', tmplIdx === i ? 'invite-modal__dot--active' : ''].join(' ')}
              onClick={() => { setTmplIdx(i); setEmailBody(''); }}
            >
              {i + 1}
            </button>
          ))}
          <span className="invite-modal__dot-label">templates</span>
        </div>
      </div>

      <textarea
        className="invite-modal__textarea"
        value={currentBody}
        onChange={(e) => setEmailBody(e.target.value)}
        rows={9}
        placeholder={`Write or generate a message for ${fname || 'your founder friend'}...`}
      />

      {/* AI + Reset */}
      <div className="invite-modal__ai-row">
        <CTAButton
          label={loading ? 'Generating...' : '✦ AI Generate Email'}
          variant="primary"
          fullWidth
          disabled={loading}
          loading={loading}
          onClick={handleGenerateAI}
        />
        <CTAButton label="Reset" variant="secondary" onClick={resetEmail} />
      </div>

      {/* Commission Strip */}
      <div className="invite-modal__commission-strip">
        {COMMISSION_STRUCTURE.map((item) => (
          <div key={item.key} className="invite-modal__commission-item">
            <div className="invite-modal__commission-icon">{item.icon}</div>
            <div className="invite-modal__commission-value">{item.value}</div>
            <div className="invite-modal__commission-label">{item.key}</div>
          </div>
        ))}
        <div className="invite-modal__commission-item">
          <div className="invite-modal__commission-icon">🪺</div>
          <div className="invite-modal__commission-value invite-modal__commission-value--teal">Nest</div>
          <div className="invite-modal__commission-label">them all</div>
        </div>
      </div>

      <div className="invite-modal__actions">
        <CTAButton label="🪺 Send Nesting Invite" variant="primary" fullWidth onClick={handleSend} />
        <CTAButton label="Cancel" variant="secondary" onClick={onClose} />
      </div>
    </ModalWrapper>
  );
};
