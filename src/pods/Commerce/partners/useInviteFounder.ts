import { useState, useCallback } from 'react';
import type { InvitePayload } from './partners.types';
import { getEmailTemplate, buildReferralLink, deriveRefCode } from './partners.adapter';
import { callLlm } from '@/lib/llmClient';

// API: POST /api/partners/invite
// Customer.io payload prepared but not dispatched — wire into SDK when ready.

interface UseInviteFounderReturn {
  fname: string;
  femail: string;
  emailBody: string;
  tmplIdx: number;
  loading: boolean;
  step: 1 | 2;
  setFname: (v: string) => void;
  setFemail: (v: string) => void;
  setEmailBody: (v: string) => void;
  setTmplIdx: (i: number) => void;
  resetEmail: () => void;
  generateAIEmail: () => Promise<void>;
  sendInvite: () => void;
  resetFlow: () => void;
  currentBody: string;
  refCode: string;
  referralLink: string;
  copyLink: () => void;
}

export function useInviteFounder(senderName: string): UseInviteFounderReturn {
  const refCode = deriveRefCode(senderName);
  const referralLink = buildReferralLink(refCode);

  const [step, setStep] = useState<1 | 2>(1);
  const [fname, setFname] = useState('');
  const [femail, setFemail] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [tmplIdx, setTmplIdx] = useState(0);
  const [loading, setLoading] = useState(false);

  const currentBody = emailBody || (fname ? getEmailTemplate(tmplIdx, fname, senderName, refCode) : '');

  const resetEmail = useCallback(() => {
    setEmailBody(getEmailTemplate(tmplIdx, fname || '[Name]', senderName, refCode));
  }, [tmplIdx, fname, senderName, refCode]);

  const generateAIEmail = useCallback(async () => {
    if (!fname.trim()) throw new Error('Enter the founder\'s name first');
    setLoading(true);
    try {
      const generated = await callLlm({
        workspaceId: 'elloe',
        model: 'meta/llama-3.1-70b-instruct',
        input: `Write a short first-person referral email from ${senderName} inviting their friend ${fname} to join FoundersNest (foundersnest.io) — a Telegram AI platform for non-dilutive grants and accelerators across 40+ countries. Write as the sender themselves (affiliate), not as the FoundersNest team. Use "I", "my link", "I've been using it". Include: ${referralLink}. Casual and warm, max 110 words. No subject line. Start with greeting. Sign off as — ${senderName}`,
        instructions: 'Return only the email body. No markdown fences, no extra commentary.',
        maxTokens: 500,
      });
      setEmailBody(generated.trim() || getEmailTemplate(tmplIdx, fname, senderName, refCode));
    } catch {
      setEmailBody(getEmailTemplate(tmplIdx, fname, senderName, refCode));
    } finally {
      setLoading(false);
    }
  }, [fname, senderName, referralLink, tmplIdx, refCode]);

  const sendInvite = useCallback(() => {
    if (!fname.trim() || !femail.trim()) throw new Error('Fill in name and email first');

    // Customer.io payload — wire to SDK when ready
    const _customerIOPayload: InvitePayload = {
      email: femail,
      name: fname,
      referral_code: refCode,
      message: currentBody,
    };
    // await customerio.track('affiliate_invite_sent', _customerIOPayload);

    const subject = encodeURIComponent('You should be on FoundersNest');
    window.open(`mailto:${femail}?subject=${subject}&body=${encodeURIComponent(currentBody)}`);
    setStep(2);
  }, [fname, femail, refCode, currentBody]);

  const resetFlow = useCallback(() => {
    setStep(1);
    setFname('');
    setFemail('');
    setEmailBody('');
    setTmplIdx(0);
  }, []);

  const copyLink = useCallback(() => {
    navigator.clipboard.writeText(referralLink);
  }, [referralLink]);

  return {
    fname, femail, emailBody, tmplIdx, loading, step,
    setFname, setFemail, setEmailBody, setTmplIdx,
    resetEmail, generateAIEmail, sendInvite, resetFlow,
    currentBody, refCode, referralLink, copyLink,
  };
}
