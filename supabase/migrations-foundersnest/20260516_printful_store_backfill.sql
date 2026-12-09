-- HeyJambo note: FoundersNest store identifiers (Shopify domain, Printful store id, pixel client id)
-- were redacted on import. This migration seeded the FoundersNest workspace only; do not apply as-is.

-- Normalize Printful integration metadata for the FoundersNest commerce workspace.
-- Intentionally does not write API tokens into git-tracked SQL.

DO $$
DECLARE
  has_secret BOOLEAN;
BEGIN
  IF to_regclass('public.workspace_integrations') IS NULL
     OR to_regclass('public.workspace_memberships') IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.workspace_memberships
    WHERE workspace_id = 'introd'
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.workspace_integrations (
    workspace_id,
    provider,
    provider_name,
    integration_type,
    connection_status,
    status,
    connected_account,
    error_message,
    config
  )
  VALUES (
    'introd',
    'printful',
    'printful',
    'productivity',
    'needs_setup',
    'needs_setup',
    'Founders Uniform',
    'Add a Printful private API token via secure integration settings or secret management.',
    jsonb_build_object(
      'api_base_url', 'https://api.printful.com',
      'app_installed', TRUE,
      'detected_from', 'shopify_storefront_pixel',
      'pixel_endpoint', 'https://api.printful.com/shopify-pixels',
      'pixel_api_client_id', 'REDACTED_PIXEL_CLIENT_ID',
      'setup_required', TRUE,
      'shopify_domain', 'REDACTED-STORE.myshopify.com',
      'store_identity', 'REDACTED-STORE.myshopify.com',
      'storefront_domain', 'shop.foundersnest.io',
      'store_id', 'REDACTED_PRINTFUL_STORE_ID',
      'store_name', 'Founders Uniform',
      'store_type', 'shopify',
      'verified_with', 'migration_metadata'
    )
  )
  ON CONFLICT (workspace_id, provider_name) DO UPDATE
  SET
    provider = 'printful',
    integration_type = 'productivity',
    connected_account = COALESCE(NULLIF(public.workspace_integrations.connected_account, ''), 'Founders Uniform'),
    config = COALESCE(public.workspace_integrations.config, '{}'::jsonb) || jsonb_build_object(
      'api_base_url', 'https://api.printful.com',
      'app_installed', TRUE,
      'detected_from', 'shopify_storefront_pixel',
      'pixel_endpoint', 'https://api.printful.com/shopify-pixels',
      'pixel_api_client_id', 'REDACTED_PIXEL_CLIENT_ID',
      'shopify_domain', 'REDACTED-STORE.myshopify.com',
      'store_identity', 'REDACTED-STORE.myshopify.com',
      'storefront_domain', 'shop.foundersnest.io',
      'store_id', 'REDACTED_PRINTFUL_STORE_ID',
      'store_name', 'Founders Uniform',
      'store_type', 'shopify'
    );

  SELECT COALESCE(
    NULLIF(api_key_encrypted, ''),
    NULLIF(access_token, '')
  ) IS NOT NULL
  INTO has_secret
  FROM public.workspace_integrations
  WHERE workspace_id = 'introd'
    AND provider_name = 'printful'
  LIMIT 1;

  UPDATE public.workspace_integrations
  SET
    connection_status = CASE WHEN has_secret THEN 'connected' ELSE 'needs_setup' END,
    status = CASE WHEN has_secret THEN 'connected' ELSE 'needs_setup' END,
    error_message = CASE
      WHEN has_secret THEN NULL
      ELSE 'Add a Printful private API token via secure integration settings or secret management.'
    END,
    connected_account = COALESCE(NULLIF(connected_account, ''), 'Founders Uniform'),
    config = COALESCE(config, '{}'::jsonb) || jsonb_build_object(
      'setup_required', NOT has_secret,
      'verified_with', CASE WHEN has_secret THEN 'private_token' ELSE 'migration_metadata' END
    )
  WHERE workspace_id = 'introd'
    AND provider_name = 'printful';
END $$;
