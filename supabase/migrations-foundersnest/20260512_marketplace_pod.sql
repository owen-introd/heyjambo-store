ALTER TABLE public.playbook_products
  ADD COLUMN IF NOT EXISTS product_type TEXT NOT NULL DEFAULT 'playbook',
  ADD COLUMN IF NOT EXISTS checkout_provider TEXT NOT NULL DEFAULT 'stripe',
  ADD COLUMN IF NOT EXISTS entitlement_key TEXT NULL,
  ADD COLUMN IF NOT EXISTS bundle_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS plan_unlocks TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS marketing_badge TEXT NULL,
  ADD COLUMN IF NOT EXISTS preview_path TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS active_public BOOLEAN NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'playbook_products_product_type_check'
  ) THEN
    ALTER TABLE public.playbook_products
      ADD CONSTRAINT playbook_products_product_type_check
      CHECK (product_type IN ('template', 'playbook', 'bundle'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'playbook_products_checkout_provider_check'
  ) THEN
    ALTER TABLE public.playbook_products
      ADD CONSTRAINT playbook_products_checkout_provider_check
      CHECK (checkout_provider IN ('stripe'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_playbook_products_entitlement_key
  ON public.playbook_products (entitlement_key)
  WHERE entitlement_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_playbook_products_product_type_sort
  ON public.playbook_products (product_type, active_public, sort_order, created_at);

CREATE TABLE IF NOT EXISTS public.marketplace_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  workspace_id UUID NULL,
  product_slug TEXT NOT NULL,
  entitlement_key TEXT NOT NULL,
  access_mode TEXT NOT NULL DEFAULT 'purchase',
  source_order_id UUID NULL REFERENCES public.playbook_orders(id) ON DELETE SET NULL,
  source_product_slug TEXT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'marketplace_entitlements_access_mode_check'
  ) THEN
    ALTER TABLE public.marketplace_entitlements
      ADD CONSTRAINT marketplace_entitlements_access_mode_check
      CHECK (access_mode IN ('purchase', 'plan_unlock', 'admin_grant', 'bundle'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_entitlements_email_entitlement
  ON public.marketplace_entitlements (email, entitlement_key);

CREATE INDEX IF NOT EXISTS idx_marketplace_entitlements_user_id
  ON public.marketplace_entitlements (user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_marketplace_entitlements_product_slug
  ON public.marketplace_entitlements (product_slug, created_at DESC);

ALTER TABLE public.marketplace_entitlements ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'marketplace_entitlements'
      AND policyname = 'marketplace_entitlements_self_read'
  ) THEN
    CREATE POLICY marketplace_entitlements_self_read
      ON public.marketplace_entitlements
      FOR SELECT
      USING (
        auth.uid() = user_id
        OR lower(email) = lower(auth.jwt() ->> 'email')
      );
  END IF;
END $$;

UPDATE public.playbook_products
SET
  product_type = CASE
    WHEN slug = 'execution-system-2026' THEN 'bundle'
    WHEN slug = 'founders-nest-pro-monthly' THEN 'playbook'
    ELSE 'playbook'
  END,
  checkout_provider = 'stripe',
  entitlement_key = CASE
    WHEN slug = 'founder-funding-playbook-2026' THEN 'playbook:founder-funding-playbook-2026'
    WHEN slug = 'execution-system-2026' THEN 'bundle:execution-system-2026'
    WHEN slug = 'founders-nest-pro-monthly' THEN 'playbook:founders-nest-pro-monthly'
    ELSE COALESCE(entitlement_key, CONCAT(product_type, ':', slug))
  END,
  bundle_items = CASE
    WHEN slug = 'execution-system-2026'
      THEN '["template:kpi-tracker","template:strategic-roadmap","template:kpi-framework","template:compliance-checklist","template:mission-builder","template:uvp-builder","template:project-charter","template:values-worksheet","template:pipeline-review","template:growth-map"]'::jsonb
    ELSE COALESCE(bundle_items, '[]'::jsonb)
  END,
  plan_unlocks = CASE
    WHEN slug = 'founder-funding-playbook-2026' THEN ARRAY['funded', 'portfolio', 'ecosystem']::text[]
    WHEN slug = 'execution-system-2026' THEN ARRAY['portfolio', 'ecosystem']::text[]
    ELSE COALESCE(plan_unlocks, '{}'::text[])
  END,
  sort_order = CASE
    WHEN slug = 'founder-funding-playbook-2026' THEN 10
    WHEN slug = 'execution-system-2026' THEN 20
    WHEN slug = 'founders-nest-pro-monthly' THEN 30
    ELSE COALESCE(sort_order, 100)
  END,
  marketing_badge = CASE
    WHEN slug = 'execution-system-2026' THEN 'Bundle'
    WHEN slug = 'founders-nest-pro-monthly' THEN 'Subscription'
    ELSE marketing_badge
  END
WHERE slug IN ('founder-funding-playbook-2026', 'execution-system-2026', 'founders-nest-pro-monthly');

INSERT INTO public.playbook_products (
  slug,
  name,
  description,
  price_cents,
  currency,
  delivery_asset_path,
  active,
  billing_type,
  product_type,
  checkout_provider,
  entitlement_key,
  plan_unlocks,
  sort_order,
  marketing_badge,
  preview_path,
  active_public
)
VALUES
  (
    'kpi-tracker',
    'Startup Funding KPI Tracker',
    'Track every metric investors and funding bodies ask for before you write a single application word.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:kpi-tracker',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    110,
    'Template',
    '/templates/kpi-tracker',
    true
  ),
  (
    'strategic-roadmap',
    'Startup Strategic Roadmap for Funding Applications',
    'Map your 12-month strategy with a clear line of sight from funding to measurable outcome.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:strategic-roadmap',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    120,
    'Template',
    '/templates/strategic-roadmap',
    true
  ),
  (
    'kpi-framework',
    'Funding KPI Framework: Leading vs Lagging Metrics',
    'Separate vanity metrics from proof. Map both traction results and execution activities.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:kpi-framework',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    130,
    'Template',
    '/templates/kpi-framework',
    true
  ),
  (
    'compliance-checklist',
    'Funding Compliance & Financial Reporting Checklist',
    'Most funding is lost at compliance stage, not application stage. Stay audit-ready monthly.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:compliance-checklist',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    140,
    'Template',
    '/templates/compliance-checklist',
    true
  ),
  (
    'mission-builder',
    'Startup Mission Statement Builder',
    'Build a mission statement that funding bodies actually score on.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:mission-builder',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    150,
    'Template',
    '/templates/mission-builder',
    true
  ),
  (
    'uvp-builder',
    'UVP Builder: Why Only You Can Build This',
    'Answer "Why can only this team solve this problem?" — the question every NSF reviewer asks.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:uvp-builder',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    160,
    'Pro template',
    '/templates/uvp-builder',
    true
  ),
  (
    'project-charter',
    'Funding Award Project Charter',
    'Submit within 30 days of award. Funding officers review this at every check-in.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:project-charter',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    170,
    'Pro template',
    '/templates/project-charter',
    true
  ),
  (
    'values-worksheet',
    'Startup Values Worksheet for Funding Applications',
    'Impact-focused funders score values alignment heavily. Go beyond generic buzzwords.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:values-worksheet',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    180,
    'Pro template',
    '/templates/values-worksheet',
    true
  ),
  (
    'pipeline-review',
    'Quarterly Funding Pipeline Review',
    'Treat funding applications like a sales pipeline. Submit 8–12 per quarter.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:pipeline-review',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    190,
    'Pro template',
    '/templates/pipeline-review',
    true
  ),
  (
    'growth-map',
    'Growth Map for Investor & Accelerator Applications',
    'Accelerators score growth strategy hardest. Answer "how will you get your first 100 customers?" with numbers.',
    999,
    'usd',
    '',
    true,
    'one_time',
    'template',
    'stripe',
    'template:growth-map',
    ARRAY['funded', 'portfolio', 'ecosystem']::text[],
    200,
    'Pro template',
    '/templates/growth-map',
    true
  ),
  (
    'foundersnest-templates-bundle',
    'FoundersNest Templates Bundle',
    'All 10 funding templates in one purchase with immediate internal access and server-checked delivery.',
    8999,
    'usd',
    '',
    true,
    'one_time',
    'bundle',
    'stripe',
    'bundle:foundersnest-templates-bundle',
    ARRAY['portfolio', 'ecosystem']::text[],
    210,
    'Bundle',
    '/templates',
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
  billing_type = EXCLUDED.billing_type,
  product_type = EXCLUDED.product_type,
  checkout_provider = EXCLUDED.checkout_provider,
  entitlement_key = EXCLUDED.entitlement_key,
  plan_unlocks = EXCLUDED.plan_unlocks,
  sort_order = EXCLUDED.sort_order,
  marketing_badge = EXCLUDED.marketing_badge,
  preview_path = EXCLUDED.preview_path,
  active_public = EXCLUDED.active_public,
  updated_at = now();

UPDATE public.playbook_products
SET bundle_items = '["template:kpi-tracker","template:strategic-roadmap","template:kpi-framework","template:compliance-checklist","template:mission-builder","template:uvp-builder","template:project-charter","template:values-worksheet","template:pipeline-review","template:growth-map"]'::jsonb
WHERE slug = 'foundersnest-templates-bundle';
