-- Affiliate program funnel: public applications for partner.foundersnest.io

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.affiliate_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_normalized TEXT GENERATED ALWAYS AS (lower(trim(email))) STORED,
  company_name TEXT NOT NULL DEFAULT '',
  role_title TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  audience_size INTEGER NOT NULL DEFAULT 0,
  expected_referrals INTEGER NOT NULL DEFAULT 0,
  channels TEXT[] NOT NULL DEFAULT '{}',
  promo_plan TEXT NOT NULL DEFAULT '',
  motivation TEXT NOT NULL DEFAULT '',
  agreed_to_terms BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'reviewing', 'approved', 'rejected', 'waitlist')),
  source TEXT NOT NULL DEFAULT 'partner.foundersnest.io',
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  workspace_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  review_notes TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT affiliate_applications_full_name_len CHECK (char_length(trim(full_name)) >= 2),
  CONSTRAINT affiliate_applications_email_shape CHECK (position('@' in email) > 1),
  CONSTRAINT affiliate_applications_audience_size_non_negative CHECK (audience_size >= 0),
  CONSTRAINT affiliate_applications_expected_referrals_non_negative CHECK (expected_referrals >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_affiliate_applications_email_unique
  ON public.affiliate_applications(email_normalized);

CREATE INDEX IF NOT EXISTS idx_affiliate_applications_status_created
  ON public.affiliate_applications(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_affiliate_applications_workspace_created
  ON public.affiliate_applications(workspace_id, created_at DESC)
  WHERE workspace_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_affiliate_applications_user_created
  ON public.affiliate_applications(user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.affiliate_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_applications FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'affiliate_applications'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.affiliate_applications', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY affiliate_applications_insert_public
  ON public.affiliate_applications FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'submitted'
    AND agreed_to_terms = TRUE
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
  );

CREATE POLICY affiliate_applications_select_owner
  ON public.affiliate_applications FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR (workspace_id IS NOT NULL AND public.user_has_workspace(workspace_id))
    OR email_normalized = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY affiliate_applications_update_owner
  ON public.affiliate_applications FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    OR email_normalized = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
  WITH CHECK (
    auth.uid() = user_id
    OR email_normalized = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY affiliate_applications_admin_manage
  ON public.affiliate_applications FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.saas_admin_users sau
      WHERE sau.user_id = auth.uid()
        AND sau.is_active = TRUE
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.saas_admin_users sau
      WHERE sau.user_id = auth.uid()
        AND sau.is_active = TRUE
    )
  );

DROP TRIGGER IF EXISTS affiliate_applications_updated_at ON public.affiliate_applications;
CREATE TRIGGER affiliate_applications_updated_at
  BEFORE UPDATE ON public.affiliate_applications
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

GRANT INSERT ON public.affiliate_applications TO anon, authenticated;
GRANT SELECT, UPDATE ON public.affiliate_applications TO authenticated;
