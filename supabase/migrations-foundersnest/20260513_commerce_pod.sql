CREATE TABLE IF NOT EXISTS public.commerce_checkout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  affiliate_id UUID NULL REFERENCES public.affiliates(id) ON DELETE SET NULL,
  referral_id UUID NULL REFERENCES public.referrals(id) ON DELETE SET NULL,
  referral_code TEXT NULL,
  shopify_cart_id TEXT NOT NULL,
  shopify_checkout_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  claim_units INTEGER NOT NULL DEFAULT 0,
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'commerce_checkout_sessions'
      AND column_name = 'workspace_id'
      AND udt_name = 'uuid'
  ) THEN
    ALTER TABLE public.commerce_checkout_sessions
      ALTER COLUMN workspace_id TYPE TEXT USING workspace_id::text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'commerce_checkout_sessions_status_check'
  ) THEN
    ALTER TABLE public.commerce_checkout_sessions
      ADD CONSTRAINT commerce_checkout_sessions_status_check
      CHECK (status IN ('pending', 'converted', 'expired', 'cancelled'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_commerce_checkout_sessions_cart
  ON public.commerce_checkout_sessions (shopify_cart_id);

CREATE INDEX IF NOT EXISTS idx_commerce_checkout_sessions_workspace_created
  ON public.commerce_checkout_sessions (workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.commerce_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  checkout_session_id UUID NULL REFERENCES public.commerce_checkout_sessions(id) ON DELETE SET NULL,
  shopify_order_id TEXT NULL,
  shopify_cart_id TEXT NULL,
  printful_order_id TEXT NULL,
  product_id TEXT NULL,
  amount INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'draft',
  affiliate_id UUID NULL REFERENCES public.affiliates(id) ON DELETE SET NULL,
  referral_id UUID NULL REFERENCES public.referrals(id) ON DELETE SET NULL,
  checkout_url TEXT NULL,
  customer_email TEXT NULL,
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  fulfillment_status TEXT NULL,
  vault_document_id UUID NULL REFERENCES public.documents(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'commerce_orders'
      AND column_name = 'workspace_id'
      AND udt_name = 'uuid'
  ) THEN
    ALTER TABLE public.commerce_orders
      ALTER COLUMN workspace_id TYPE TEXT USING workspace_id::text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'commerce_orders_status_check'
  ) THEN
    ALTER TABLE public.commerce_orders
      ADD CONSTRAINT commerce_orders_status_check
      CHECK (
        status IN (
          'draft',
          'checkout_created',
          'pending_payment',
          'paid',
          'fulfilled',
          'partially_fulfilled',
          'cancelled',
          'refunded',
          'error'
        )
      );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_commerce_orders_shopify_order
  ON public.commerce_orders (shopify_order_id)
  WHERE shopify_order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_commerce_orders_workspace_created
  ON public.commerce_orders (workspace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_commerce_orders_user_created
  ON public.commerce_orders (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_commerce_orders_affiliate_created
  ON public.commerce_orders (affiliate_id, created_at DESC)
  WHERE affiliate_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.reseller_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL DEFAULT '',
  domain TEXT NULL,
  logo_url TEXT NULL,
  markup_percentage NUMERIC(6, 2) NOT NULL DEFAULT 0,
  pricing_overrides JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'reseller_profiles'
      AND column_name = 'workspace_id'
      AND udt_name = 'uuid'
  ) THEN
    ALTER TABLE public.reseller_profiles
      ALTER COLUMN workspace_id TYPE TEXT USING workspace_id::text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'reseller_profiles_markup_percentage_check'
  ) THEN
    ALTER TABLE public.reseller_profiles
      ADD CONSTRAINT reseller_profiles_markup_percentage_check
      CHECK (markup_percentage >= 0 AND markup_percentage <= 500);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_reseller_profiles_workspace_user
  ON public.reseller_profiles (workspace_id, user_id);

CREATE TABLE IF NOT EXISTS public.user_rewards_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month DATE NOT NULL,
  claims_used INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'user_rewards_usage'
      AND column_name = 'workspace_id'
      AND udt_name = 'uuid'
  ) THEN
    ALTER TABLE public.user_rewards_usage
      ALTER COLUMN workspace_id TYPE TEXT USING workspace_id::text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'user_rewards_usage_claims_used_check'
  ) THEN
    ALTER TABLE public.user_rewards_usage
      ADD CONSTRAINT user_rewards_usage_claims_used_check
      CHECK (claims_used >= 0);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_rewards_usage_workspace_user_month
  ON public.user_rewards_usage (workspace_id, user_id, month);

DROP TRIGGER IF EXISTS tr_commerce_checkout_sessions_updated_at ON public.commerce_checkout_sessions;
CREATE TRIGGER tr_commerce_checkout_sessions_updated_at
  BEFORE UPDATE ON public.commerce_checkout_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at_column();

DROP TRIGGER IF EXISTS tr_commerce_orders_updated_at ON public.commerce_orders;
CREATE TRIGGER tr_commerce_orders_updated_at
  BEFORE UPDATE ON public.commerce_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at_column();

DROP TRIGGER IF EXISTS tr_reseller_profiles_updated_at ON public.reseller_profiles;
CREATE TRIGGER tr_reseller_profiles_updated_at
  BEFORE UPDATE ON public.reseller_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at_column();

DROP TRIGGER IF EXISTS tr_user_rewards_usage_updated_at ON public.user_rewards_usage;
CREATE TRIGGER tr_user_rewards_usage_updated_at
  BEFORE UPDATE ON public.user_rewards_usage
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at_column();

ALTER TABLE public.commerce_checkout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reseller_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_rewards_usage ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'commerce_checkout_sessions'
      AND policyname = 'commerce_checkout_sessions_self_or_workspace_admin_read'
  ) THEN
    CREATE POLICY commerce_checkout_sessions_self_or_workspace_admin_read
      ON public.commerce_checkout_sessions
      FOR SELECT
      USING (
        auth.uid() = user_id
        OR EXISTS (
          SELECT 1
          FROM public.workspace_memberships AS wm
          WHERE wm.workspace_id = commerce_checkout_sessions.workspace_id::text
            AND wm.user_id = auth.uid()
            AND wm.status = 'active'
            AND wm.role IN ('owner', 'admin')
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'commerce_orders'
      AND policyname = 'commerce_orders_self_or_workspace_admin_read'
  ) THEN
    CREATE POLICY commerce_orders_self_or_workspace_admin_read
      ON public.commerce_orders
      FOR SELECT
      USING (
        auth.uid() = user_id
        OR EXISTS (
          SELECT 1
          FROM public.workspace_memberships AS wm
          WHERE wm.workspace_id = commerce_orders.workspace_id::text
            AND wm.user_id = auth.uid()
            AND wm.status = 'active'
            AND wm.role IN ('owner', 'admin')
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reseller_profiles'
      AND policyname = 'reseller_profiles_self_or_workspace_admin_read'
  ) THEN
    CREATE POLICY reseller_profiles_self_or_workspace_admin_read
      ON public.reseller_profiles
      FOR SELECT
      USING (
        auth.uid() = user_id
        OR EXISTS (
          SELECT 1
          FROM public.workspace_memberships AS wm
          WHERE wm.workspace_id = reseller_profiles.workspace_id::text
            AND wm.user_id = auth.uid()
            AND wm.status = 'active'
            AND wm.role IN ('owner', 'admin')
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reseller_profiles'
      AND policyname = 'reseller_profiles_self_upsert'
  ) THEN
    CREATE POLICY reseller_profiles_self_upsert
      ON public.reseller_profiles
      FOR INSERT
      WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
          SELECT 1
          FROM public.workspace_memberships AS wm
          WHERE wm.workspace_id = reseller_profiles.workspace_id::text
            AND wm.user_id = auth.uid()
            AND wm.status = 'active'
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reseller_profiles'
      AND policyname = 'reseller_profiles_self_update'
  ) THEN
    CREATE POLICY reseller_profiles_self_update
      ON public.reseller_profiles
      FOR UPDATE
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_rewards_usage'
      AND policyname = 'user_rewards_usage_self_or_workspace_admin_read'
  ) THEN
    CREATE POLICY user_rewards_usage_self_or_workspace_admin_read
      ON public.user_rewards_usage
      FOR SELECT
      USING (
        auth.uid() = user_id
        OR EXISTS (
          SELECT 1
          FROM public.workspace_memberships AS wm
          WHERE wm.workspace_id = user_rewards_usage.workspace_id::text
            AND wm.user_id = auth.uid()
            AND wm.status = 'active'
            AND wm.role IN ('owner', 'admin')
        )
      );
  END IF;
END $$;
