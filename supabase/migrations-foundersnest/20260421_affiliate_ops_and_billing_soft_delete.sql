ALTER TABLE IF EXISTS public.affiliate_applications
  ADD COLUMN IF NOT EXISTS source_ip_hash TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS source_user_agent TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS submission_fingerprint TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_affiliate_applications_ip_created
  ON public.affiliate_applications (source_ip_hash, created_at DESC)
  WHERE source_ip_hash <> '';

CREATE INDEX IF NOT EXISTS idx_affiliate_applications_fingerprint_created
  ON public.affiliate_applications (submission_fingerprint, created_at DESC)
  WHERE submission_fingerprint <> '';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'affiliate_applications'
      AND policyname = 'affiliate_applications_insert_public'
  ) THEN
    DROP POLICY affiliate_applications_insert_public ON public.affiliate_applications;
  END IF;
END $$;

REVOKE INSERT ON public.affiliate_applications FROM anon, authenticated;

ALTER TABLE IF EXISTS public.conversions
  ADD COLUMN IF NOT EXISTS payout_id UUID REFERENCES public.payouts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_conversions_payout_status
  ON public.conversions (payout_id, status, created_at DESC);

ALTER TABLE IF EXISTS public.payouts
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_payouts_status_period
  ON public.payouts (status, created_at DESC)
  WHERE deleted_at IS NULL;

ALTER TABLE IF EXISTS public.invoices
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE IF EXISTS public.payments
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_invoices_active_org_issued
  ON public.invoices (org_id, issued_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_payments_active_org_created
  ON public.payments (org_id, created_at DESC)
  WHERE deleted_at IS NULL;
