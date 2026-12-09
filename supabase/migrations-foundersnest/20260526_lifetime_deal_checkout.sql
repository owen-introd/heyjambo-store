ALTER TABLE public.saas_organizations
  ADD COLUMN IF NOT EXISTS lifetime_access BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS lifetime_granted_at TIMESTAMPTZ NULL;

ALTER TABLE public.user_entitlements
  ADD COLUMN IF NOT EXISTS lifetime_member BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS lifetime_granted_at TIMESTAMPTZ NULL;

INSERT INTO public.playbook_products (
  slug,
  name,
  description,
  price_cents,
  currency,
  stripe_product_id,
  stripe_price_id,
  delivery_asset_path,
  active,
  billing_type,
  product_type,
  checkout_provider,
  entitlement_key,
  bundle_items,
  plan_unlocks,
  sort_order,
  marketing_badge,
  preview_path,
  active_public
)
VALUES (
  'lifetime-deal',
  'FoundersNest Lifetime Access',
  'One-time lifetime purchase for FoundersNest funded access with durable entitlement fulfillment.',
  9900,
  'usd',
  'prod_UKnVXQ0u077jEc',
  'price_1TM7ueIcpyYkhGrgqulhZIzt',
  '',
  true,
  'one_time',
  'playbook',
  'stripe',
  'plan:funded:lifetime',
  '[]'::jsonb,
  '{}'::text[],
  5,
  'Lifetime deal',
  '/lifetime-deal',
  false
)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_cents = EXCLUDED.price_cents,
  currency = EXCLUDED.currency,
  stripe_product_id = EXCLUDED.stripe_product_id,
  stripe_price_id = EXCLUDED.stripe_price_id,
  delivery_asset_path = EXCLUDED.delivery_asset_path,
  active = EXCLUDED.active,
  billing_type = EXCLUDED.billing_type,
  product_type = EXCLUDED.product_type,
  checkout_provider = EXCLUDED.checkout_provider,
  entitlement_key = EXCLUDED.entitlement_key,
  bundle_items = EXCLUDED.bundle_items,
  plan_unlocks = EXCLUDED.plan_unlocks,
  sort_order = EXCLUDED.sort_order,
  marketing_badge = EXCLUDED.marketing_badge,
  preview_path = EXCLUDED.preview_path,
  active_public = EXCLUDED.active_public,
  updated_at = now();
