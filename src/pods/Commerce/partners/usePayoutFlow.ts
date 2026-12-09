import { useState, useCallback } from 'react';
import type { Affiliate, PayoutMethod, PayoutStep, PayoutRequest } from './partners.types';
import { getEligibleAffiliates } from './partners.adapter';

// API: POST /api/partners/payout/request

interface UsePayoutFlowReturn {
  step: PayoutStep;
  eligible: Affiliate[];
  selected: Set<number>;
  method: PayoutMethod;
  total: number;
  processing: boolean;
  setMethod: (m: PayoutMethod) => void;
  toggleAll: () => void;
  toggleOne: (id: number) => void;
  advance: () => void;
  goBack: () => void;
  submitPayout: () => Promise<void>;
}

export function usePayoutFlow(affiliates: Affiliate[]): UsePayoutFlowReturn {
  const eligible = getEligibleAffiliates(affiliates);
  const [step, setStep] = useState<PayoutStep>(1);
  const [selected, setSelected] = useState<Set<number>>(new Set(eligible.map((a) => a.id)));
  const [method, setMethod] = useState<PayoutMethod>('Bank Transfer');
  const [processing, setProcessing] = useState(false);

  const total = eligible.filter((a) => selected.has(a.id)).reduce((s, a) => s + a.commission, 0);

  const toggleAll = useCallback(() => {
    setSelected((prev) =>
      prev.size === eligible.length ? new Set() : new Set(eligible.map((a) => a.id))
    );
  }, [eligible]);

  const toggleOne = useCallback((id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const advance = useCallback(() => {
    if (step === 1 && selected.size === 0) throw new Error('Select at least one affiliate');
    setStep((s) => Math.min(s + 1, 3) as PayoutStep);
  }, [step, selected]);

  const goBack = useCallback(() => {
    setStep((s) => Math.max(s - 1, 1) as PayoutStep);
  }, []);

  const submitPayout = useCallback(async () => {
    setProcessing(true);
    try {
      // POST /api/partners/payout/request
      const _payload: Omit<PayoutRequest, 'id' | 'requestedAt' | 'status' | 'estimatedDate'> = {
        affiliateIds: Array.from(selected),
        total,
        method,
      };
      // const res = await fetch('/api/partners/payout/request', { method: 'POST', body: JSON.stringify(_payload) });
      await new Promise((r) => setTimeout(r, 2400)); // remove when API is live
      setStep(3);
    } finally {
      setProcessing(false);
    }
  }, [selected, total, method]);

  return { step, eligible, selected, method, total, processing, setMethod, toggleAll, toggleOne, advance, goBack, submitPayout };
}
