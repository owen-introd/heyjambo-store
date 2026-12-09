INSERT INTO storage.buckets (id, name, public)
VALUES ('playbooks', 'playbooks', false)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public;

CREATE TABLE IF NOT EXISTS public.playbook_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'usd',
  stripe_product_id TEXT NULL,
  stripe_price_id TEXT NULL,
  delivery_asset_path TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.playbook_products ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.playbook_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  playbook_product_id UUID NOT NULL REFERENCES public.playbook_products(id) ON DELETE RESTRICT,
  email TEXT NOT NULL DEFAULT '',
  customer_name TEXT NOT NULL DEFAULT '',
  stripe_checkout_session_id TEXT NULL UNIQUE,
  stripe_customer_id TEXT NULL,
  stripe_payment_intent_id TEXT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'usd',
  access_token TEXT NOT NULL UNIQUE DEFAULT md5(gen_random_uuid()::text || clock_timestamp()::text || random()::text),
  status TEXT NOT NULL DEFAULT 'pending',
  purchased_at TIMESTAMPTZ NULL,
  last_accessed_at TIMESTAMPTZ NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.playbook_orders ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'playbook_orders_status_check'
  ) THEN
    ALTER TABLE public.playbook_orders
      ADD CONSTRAINT playbook_orders_status_check
      CHECK (status IN ('pending', 'checkout_created', 'paid', 'cancelled', 'expired', 'failed'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_playbook_products_active
  ON public.playbook_products (active, slug);

CREATE INDEX IF NOT EXISTS idx_playbook_orders_status_created
  ON public.playbook_orders (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_playbook_orders_email
  ON public.playbook_orders (email, created_at DESC);

INSERT INTO public.playbook_products (
  slug,
  name,
  description,
  price_cents,
  currency,
  delivery_asset_path,
  active
)
VALUES (
  'founder-funding-playbook-2026',
  'Founder Funding Playbook 2026',
  'The flagship funding toolkit for startup founders who need non-dilutive capital, clearer prioritisation, and a faster path to application-ready work.',
  2999,
  'usd',
  'founder-funding-playbook-2026/founder_funding_playbook_2026_complete.docx',
  true
)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_cents = EXCLUDED.price_cents,
  currency = EXCLUDED.currency,
  delivery_asset_path = EXCLUDED.delivery_asset_path,
  active = EXCLUDED.active,
  updated_at = now();
