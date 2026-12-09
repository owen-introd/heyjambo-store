import React from 'react';
import { ModalWrapper, CTAButton } from '@/pods/ui';
import { Stepper, SelectableList, MetricRow } from '@/pods/ui/index.primitives';
import { usePayoutFlow } from './usePayoutFlow';
import { TIER_META } from './partners.adapter';
import type { Affiliate, PayoutMethod } from './partners.types';
import { Badge } from '@/pods/ui';

const PAYOUT_METHODS: PayoutMethod[] = ['Bank Transfer', 'PayPal', 'Stripe Connect', 'Wise'];
const STEPS = [{ label: 'Select' }, { label: 'Confirm' }, { label: 'Done' }];

interface PayoutFlowModalProps {
  affiliates: Affiliate[];
  onClose: () => void;
  onToast: (msg: string, type?: string) => void;
}

export const PayoutFlowModal: React.FC<PayoutFlowModalProps> = ({ affiliates, onClose, onToast }) => {
  const { step, eligible, selected, method, total, processing, setMethod, toggleAll, toggleOne, advance, goBack, submitPayout } =
    usePayoutFlow(affiliates);

  const handleAdvance = () => {
    try {
      advance();
    } catch (e: unknown) {
      onToast((e as Error).message, 'warning');
    }
  };

  const handleSubmit = async () => {
    await submitPayout();
  };

  return (
    <ModalWrapper onClose={onClose} width={500}>
      <Stepper steps={STEPS} current={step} />

      {step === 1 && (
        <div className="payout-modal__step">
          <h2 className="payout-modal__title">Request Payout</h2>
          <p className="payout-modal__subtitle">Select your earnings — processed within 2 business days.</p>

          <div className="payout-modal__method-field">
            <label className="payout-modal__field-label">Payout Method</label>
            <select value={method} onChange={(e) => setMethod(e.target.value as PayoutMethod)}>
              {PAYOUT_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>

          <SelectableList
            items={eligible.map((a) => {
              const tm = TIER_META[a.tier];
              return {
                id: a.id,
                primaryText: a.name,
                secondaryText: a.email,
                metaText: `$${a.commission.toFixed(2)}`,
                metaBadge: <Badge label={`${tm.emoji} ${a.tier}`} bg={tm.bg} color={tm.c} />,
                avatarLetter: a.name[0],
                avatarColor: `hsl(${a.id * 70 + 260},60%,55%)`,
              };
            })}
            selected={selected}
            onToggle={toggleOne}
            onToggleAll={toggleAll}
            allSelected={selected.size === eligible.length}
          />

          <div className="payout-modal__total-row">
            <span className="payout-modal__total-label">Total · {selected.size} earning{selected.size !== 1 ? 's' : ''}</span>
            <span className="payout-modal__total-value">${total.toFixed(2)}</span>
          </div>

          <div className="payout-modal__actions">
            <CTAButton label="Review Request →" variant="primary" fullWidth onClick={handleAdvance} />
            <CTAButton label="Cancel" variant="secondary" onClick={onClose} />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="payout-modal__step">
          <h2 className="payout-modal__title">Confirm Request</h2>
          <p className="payout-modal__subtitle">Review your payout request before submitting.</p>

          {eligible.filter((a) => selected.has(a.id)).map((a) => (
            <div key={a.id} className="payout-modal__confirm-row">
              <div className="payout-modal__avatar" style={{ background: `hsl(${a.id * 70 + 260},60%,55%)` }}>
                {a.name[0]}
              </div>
              <div className="payout-modal__confirm-info">
                <div className="payout-modal__confirm-name">{a.name}</div>
                <div className="payout-modal__confirm-method">{method}</div>
              </div>
              <span className="payout-modal__confirm-amount">${a.commission.toFixed(2)}</span>
            </div>
          ))}

          <div className="payout-modal__total-box">
            <MetricRow label="Total request" value={`$${total.toFixed(2)}`} valueColor="var(--green)" />
          </div>

          <div className="payout-modal__actions">
            <CTAButton
              label={processing ? 'Submitting...' : 'Submit Payout Request'}
              variant="success"
              fullWidth
              disabled={processing}
              loading={processing}
              onClick={handleSubmit}
            />
            <CTAButton label="Back" variant="secondary" onClick={goBack} />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="payout-modal__success">
          <div className="payout-modal__success-icon">✅</div>
          <h2 className="payout-modal__success-title">Request Submitted!</h2>
          <p className="payout-modal__success-body">
            Your payout request for <strong>${total.toFixed(2)}</strong> has been submitted.
          </p>
          <p className="payout-modal__success-note">We'll process within 2 business days via {method}</p>
          <CTAButton label="Done" variant="primary" onClick={onClose} />
        </div>
      )}
    </ModalWrapper>
  );
};
