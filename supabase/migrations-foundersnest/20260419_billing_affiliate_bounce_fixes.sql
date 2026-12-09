ALTER TABLE IF EXISTS public.subscriptions
  ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE IF EXISTS public.billing_subscriptions
  ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'sent_emails'
  ) THEN
    ALTER TABLE public.sent_emails
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

    UPDATE public.sent_emails
    SET updated_at = sent_at
    WHERE updated_at IS NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'affiliates'
  ) THEN
    ALTER TABLE public.affiliates
      ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'contacts'
  ) THEN
    ALTER TABLE public.contacts
      ADD COLUMN IF NOT EXISTS email_status TEXT NOT NULL DEFAULT 'valid'
        CHECK (email_status IN ('valid', 'bounced', 'complained', 'unsubscribed'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_usage_events_login
  ON public.saas_usage_events(event_type, created_at DESC)
  WHERE event_type = 'user_login';

ALTER TABLE IF EXISTS public.saas_organizations
  ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS billing_cycle TEXT,
  ADD COLUMN IF NOT EXISTS plan_starts_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS plan_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS past_due_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_saas_orgs_stripe_customer
  ON public.saas_organizations(stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;

ALTER TABLE IF EXISTS public.subscriptions
  ADD COLUMN IF NOT EXISTS next_billing_date TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_referrals_visitor_affiliate
  ON public.referrals(affiliate_id, visitor_id, clicked_at DESC);
