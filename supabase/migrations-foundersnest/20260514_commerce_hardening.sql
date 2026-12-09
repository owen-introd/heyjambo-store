-- Commerce Pod hardening:
-- 1) add client checkout idempotency + recovery metadata
-- 2) extend checkout session statuses for abandonment tracking
-- 3) add supporting indexes for order/session reconciliation
-- 4) seed new automation events for fulfillment and affiliate-sale follow-up

ALTER TABLE IF EXISTS public.commerce_checkout_sessions
  ADD COLUMN IF NOT EXISTS client_checkout_id TEXT NULL;

ALTER TABLE IF EXISTS public.commerce_checkout_sessions
  ADD COLUMN IF NOT EXISTS last_recovered_at TIMESTAMPTZ NULL;

DO $$
BEGIN
  IF to_regclass('public.commerce_checkout_sessions') IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'commerce_checkout_sessions_status_check'
      AND conrelid = 'public.commerce_checkout_sessions'::regclass
  ) THEN
    ALTER TABLE public.commerce_checkout_sessions
      DROP CONSTRAINT commerce_checkout_sessions_status_check;
  END IF;

  ALTER TABLE public.commerce_checkout_sessions
    ADD CONSTRAINT commerce_checkout_sessions_status_check
    CHECK (status IN ('pending', 'converted', 'expired', 'cancelled', 'abandoned'));
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_commerce_checkout_sessions_client_checkout
  ON public.commerce_checkout_sessions (workspace_id, client_checkout_id)
  WHERE client_checkout_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_commerce_orders_checkout_session
  ON public.commerce_orders (checkout_session_id)
  WHERE checkout_session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_commerce_orders_shopify_cart
  ON public.commerce_orders (shopify_cart_id)
  WHERE shopify_cart_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_messaging_events_workspace_event_created
  ON public.messaging_events (workspace_id, event_name, created_at DESC);

INSERT INTO public.workspace_integration_event_subscriptions (
  workspace_id,
  provider_name,
  event_name,
  enabled
)
SELECT
  wi.workspace_id,
  wi.provider_name,
  events.event_name,
  FALSE
FROM public.workspace_integrations wi
CROSS JOIN (
  VALUES
    ('order_fulfilled'),
    ('affiliate_sale_recorded')
) AS events(event_name)
WHERE wi.integration_type = 'automation'
  AND wi.connection_status IN ('connected', 'pending')
ON CONFLICT (workspace_id, provider_name, event_name) DO NOTHING;
