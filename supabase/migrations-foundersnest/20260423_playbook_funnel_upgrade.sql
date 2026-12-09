ALTER TABLE public.playbook_products
  ADD COLUMN IF NOT EXISTS billing_type TEXT NOT NULL DEFAULT 'one_time';

CREATE TABLE IF NOT EXISTS public.user_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  has_playbook BOOLEAN NOT NULL DEFAULT false,
  has_templates BOOLEAN NOT NULL DEFAULT false,
  has_pro BOOLEAN NOT NULL DEFAULT false,
  subscription_status TEXT NOT NULL DEFAULT 'none',
  stripe_subscription_id TEXT NULL,
  stripe_customer_id TEXT NULL,
  pro_expires_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_entitlements_email
  ON public.user_entitlements (lower(email));

CREATE INDEX IF NOT EXISTS idx_user_entitlements_user_id
  ON public.user_entitlements (user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_entitlements'
      AND policyname = 'user_entitlements_self_read'
  ) THEN
    CREATE POLICY user_entitlements_self_read
      ON public.user_entitlements
      FOR SELECT
      USING (
        auth.uid() = user_id
        OR lower(email) = lower(auth.jwt() ->> 'email')
      );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name TEXT NOT NULL,
  session_id TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  properties JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_name_created
  ON public.analytics_events (event_name, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_session
  ON public.analytics_events (session_id)
  WHERE session_id != '';

CREATE INDEX IF NOT EXISTS idx_analytics_events_email
  ON public.analytics_events (email)
  WHERE email != '';

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

INSERT INTO public.playbook_products (
  slug, name, description, price_cents, currency,
  delivery_asset_path, active, billing_type
)
VALUES (
  'founder-funding-playbook-2026',
  'Founder Funding Playbook 2026',
  'The flagship funding toolkit for founders who need non-dilutive capital, clearer prioritisation, and a faster path to application-ready work.',
  2900,
  'usd',
  'founder-funding-playbook-2026/founder_funding_playbook_2026_complete.docx',
  true,
  'one_time'
)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_cents = EXCLUDED.price_cents,
  delivery_asset_path = EXCLUDED.delivery_asset_path,
  billing_type = EXCLUDED.billing_type,
  updated_at = now();

INSERT INTO public.playbook_products (
  slug, name, description, price_cents, currency,
  delivery_asset_path, active, billing_type
)
VALUES (
  'execution-system-2026',
  'Execution System — Templates Bundle 2026',
  'The complete startup funding execution toolkit: scorecards, calculators, application templates, and outreach scripts used in live $100K+ grant applications.',
  4900,
  'usd',
  'execution-system-2026/execution_system_2026_complete.zip',
  true,
  'one_time'
)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_cents = EXCLUDED.price_cents,
  delivery_asset_path = EXCLUDED.delivery_asset_path,
  billing_type = EXCLUDED.billing_type,
  updated_at = now();

INSERT INTO public.playbook_products (
  slug, name, description, price_cents, currency,
  delivery_asset_path, active, billing_type
)
VALUES (
  'founders-nest-pro-monthly',
  'FoundersNest Pro — Monthly',
  'Live funding intelligence: daily matched grants, accelerator deadlines, application drafting, and the full playbook stack. $9/month, cancel anytime.',
  900,
  'usd',
  '',
  true,
  'subscription_monthly'
)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_cents = EXCLUDED.price_cents,
  billing_type = EXCLUDED.billing_type,
  updated_at = now();
