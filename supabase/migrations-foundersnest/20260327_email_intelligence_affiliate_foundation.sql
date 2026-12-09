-- FoundersNest email intelligence + affiliate growth foundation.
-- Adds inbox intelligence tables and affiliate attribution ledger.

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

-- ── Email Intelligence ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.email_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  provider TEXT NOT NULL CHECK (provider IN ('gmail', 'office365')),
  connected_account TEXT NOT NULL DEFAULT '',
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  scopes TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'connected'
    CHECK (status IN ('connected', 'disconnected', 'error', 'pending')),
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, provider)
);

CREATE TABLE IF NOT EXISTS public.email_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('gmail', 'office365')),
  provider_thread_id TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  participants JSONB NOT NULL DEFAULT '[]'::jsonb,
  snippet TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, provider, provider_thread_id)
);

CREATE TABLE IF NOT EXISTS public.email_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('gmail', 'office365')),
  thread_id UUID NOT NULL REFERENCES public.email_threads(id) ON DELETE CASCADE,
  provider_message_id TEXT NOT NULL,
  internet_message_id TEXT NOT NULL DEFAULT '',
  from_email TEXT NOT NULL DEFAULT '',
  from_name TEXT NOT NULL DEFAULT '',
  to_emails TEXT[] NOT NULL DEFAULT '{}',
  cc_emails TEXT[] NOT NULL DEFAULT '{}',
  subject TEXT NOT NULL DEFAULT '',
  snippet TEXT NOT NULL DEFAULT '',
  body_preview TEXT NOT NULL DEFAULT '',
  has_attachments BOOLEAN NOT NULL DEFAULT FALSE,
  attachment_count INTEGER NOT NULL DEFAULT 0,
  web_link TEXT NOT NULL DEFAULT '',
  received_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, provider, provider_message_id)
);

CREATE TABLE IF NOT EXISTS public.email_intel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  message_id UUID NOT NULL REFERENCES public.email_messages(id) ON DELETE CASCADE,
  thread_id UUID NOT NULL REFERENCES public.email_threads(id) ON DELETE CASCADE,
  classification_type TEXT NOT NULL DEFAULT 'action_required'
    CHECK (
      classification_type IN (
        'warm_intro',
        'investor_interest',
        'funding_invite',
        'partnership_opportunity',
        'action_required',
        'newsletter_noise',
        'spam_noise'
      )
    ),
  confidence NUMERIC(4,3) NOT NULL DEFAULT 0.500,
  entities JSONB NOT NULL DEFAULT '{}'::jsonb,
  signals JSONB NOT NULL DEFAULT '[]'::jsonb,
  next_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  deadlines JSONB NOT NULL DEFAULT '[]'::jsonb,
  urgency_score INTEGER NOT NULL DEFAULT 0 CHECK (urgency_score BETWEEN 0 AND 100),
  summary TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'triaged', 'done', 'archived', 'ignored')),
  triaged_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  triaged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, message_id)
);

CREATE TABLE IF NOT EXISTS public.email_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  message_id UUID NOT NULL REFERENCES public.email_messages(id) ON DELETE CASCADE,
  intel_id UUID REFERENCES public.email_intel(id) ON DELETE SET NULL,
  assigned_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  task_type TEXT NOT NULL DEFAULT 'follow_up'
    CHECK (task_type IN ('reply', 'schedule', 'send_deck', 'follow_up', 'convert_opportunity')),
  title TEXT NOT NULL DEFAULT '',
  due_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'done', 'cancelled')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_connections_workspace_status
  ON public.email_connections(workspace_id, status, provider);
CREATE INDEX IF NOT EXISTS idx_email_threads_workspace_last_message
  ON public.email_threads(workspace_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_messages_workspace_received
  ON public.email_messages(workspace_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_messages_workspace_sender
  ON public.email_messages(workspace_id, lower(from_email));
CREATE INDEX IF NOT EXISTS idx_email_intel_workspace_status
  ON public.email_intel(workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_intel_workspace_type
  ON public.email_intel(workspace_id, classification_type, urgency_score DESC);
CREATE INDEX IF NOT EXISTS idx_email_tasks_workspace_status_due
  ON public.email_tasks(workspace_id, status, due_at);

-- Seed email_connections from connected integration registry rows.
INSERT INTO public.email_connections (
  workspace_id,
  provider,
  connected_account,
  access_token,
  refresh_token,
  token_expires_at,
  status,
  last_sync_at
)
WITH ranked AS (
  SELECT
    wi.workspace_id,
    CASE
      WHEN lower(COALESCE(NULLIF(wi.provider_name, ''), wi.provider)) IN ('gmail', 'google', 'google-workspace')
        THEN 'gmail'
      ELSE 'office365'
    END AS provider,
    COALESCE(wi.connected_account, '') AS connected_account,
    wi.access_token,
    wi.refresh_token,
    wi.token_expires_at,
    CASE lower(COALESCE(wi.connection_status, wi.status, 'disconnected'))
      WHEN 'connected' THEN 'connected'
      WHEN 'pending' THEN 'pending'
      WHEN 'error' THEN 'error'
      ELSE 'disconnected'
    END AS status,
    wi.last_sync,
    ROW_NUMBER() OVER (
      PARTITION BY
        wi.workspace_id,
        CASE
          WHEN lower(COALESCE(NULLIF(wi.provider_name, ''), wi.provider)) IN ('gmail', 'google', 'google-workspace')
            THEN 'gmail'
          ELSE 'office365'
        END
      ORDER BY COALESCE(wi.updated_at, wi.created_at, wi.last_sync, NOW()) DESC, wi.id DESC
    ) AS rn
  FROM public.workspace_integrations wi
  WHERE lower(COALESCE(NULLIF(wi.provider_name, ''), wi.provider)) IN ('gmail', 'google', 'google-workspace', 'office365')
)
SELECT
  workspace_id,
  provider,
  connected_account,
  access_token,
  refresh_token,
  token_expires_at,
  status,
  last_sync
FROM ranked
WHERE rn = 1
ON CONFLICT (workspace_id, provider) DO UPDATE SET
  connected_account = EXCLUDED.connected_account,
  access_token = COALESCE(NULLIF(EXCLUDED.access_token, ''), public.email_connections.access_token),
  refresh_token = COALESCE(NULLIF(EXCLUDED.refresh_token, ''), public.email_connections.refresh_token),
  token_expires_at = COALESCE(EXCLUDED.token_expires_at, public.email_connections.token_expires_at),
  status = EXCLUDED.status,
  last_sync_at = COALESCE(EXCLUDED.last_sync_at, public.email_connections.last_sync_at),
  updated_at = NOW();

-- ── Affiliate program foundation ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.affiliates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  referral_code TEXT NOT NULL UNIQUE,
  tier TEXT NOT NULL DEFAULT 'standard'
    CHECK (tier IN ('standard', 'influencer')),
  payout_type TEXT NOT NULL DEFAULT 'flat'
    CHECK (payout_type IN ('flat', 'recurring_percent')),
  payout_value NUMERIC(10,2) NOT NULL DEFAULT 20.00,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  visitor_id TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '',
  campaign TEXT NOT NULL DEFAULT '',
  landing_path TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  referral_id UUID REFERENCES public.referrals(id) ON DELETE SET NULL,
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  subscription_id TEXT NOT NULL DEFAULT '',
  revenue_cents INTEGER NOT NULL DEFAULT 0,
  commission_cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'paid', 'rejected')),
  converted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (referral_id, subscription_id)
);

CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'paid', 'failed')),
  payout_provider TEXT NOT NULL DEFAULT 'manual',
  payout_reference TEXT NOT NULL DEFAULT '',
  paid_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_affiliates_workspace_status
  ON public.affiliates(workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_referrals_workspace_clicked
  ON public.referrals(workspace_id, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_referrals_affiliate
  ON public.referrals(affiliate_id, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversions_workspace_created
  ON public.conversions(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversions_affiliate_status
  ON public.conversions(affiliate_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payouts_affiliate_period
  ON public.payouts(affiliate_id, period_start DESC, period_end DESC);

-- ── Updated-at triggers ──────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS email_connections_updated_at ON public.email_connections;
CREATE TRIGGER email_connections_updated_at
  BEFORE UPDATE ON public.email_connections
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS email_threads_updated_at ON public.email_threads;
CREATE TRIGGER email_threads_updated_at
  BEFORE UPDATE ON public.email_threads
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS email_messages_updated_at ON public.email_messages;
CREATE TRIGGER email_messages_updated_at
  BEFORE UPDATE ON public.email_messages
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS email_intel_updated_at ON public.email_intel;
CREATE TRIGGER email_intel_updated_at
  BEFORE UPDATE ON public.email_intel
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS email_tasks_updated_at ON public.email_tasks;
CREATE TRIGGER email_tasks_updated_at
  BEFORE UPDATE ON public.email_tasks
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS affiliates_updated_at ON public.affiliates;
CREATE TRIGGER affiliates_updated_at
  BEFORE UPDATE ON public.affiliates
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS payouts_updated_at ON public.payouts;
CREATE TRIGGER payouts_updated_at
  BEFORE UPDATE ON public.payouts
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ── Row-level security ───────────────────────────────────────────────────────
ALTER TABLE public.email_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_connections FORCE ROW LEVEL SECURITY;
ALTER TABLE public.email_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_threads FORCE ROW LEVEL SECURITY;
ALTER TABLE public.email_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_messages FORCE ROW LEVEL SECURITY;
ALTER TABLE public.email_intel ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_intel FORCE ROW LEVEL SECURITY;
ALTER TABLE public.email_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_tasks FORCE ROW LEVEL SECURITY;

ALTER TABLE public.affiliates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliates FORCE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals FORCE ROW LEVEL SECURITY;
ALTER TABLE public.conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
  pol RECORD;
BEGIN
  FOR t IN
    SELECT unnest(ARRAY[
      'email_connections',
      'email_threads',
      'email_messages',
      'email_intel',
      'email_tasks',
      'affiliates',
      'referrals',
      'conversions',
      'payouts'
    ])
  LOOP
    FOR pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, t);
    END LOOP;
  END LOOP;
END $$;

CREATE POLICY email_connections_read
  ON public.email_connections FOR SELECT TO authenticated
  USING (public.user_has_workspace(workspace_id));
CREATE POLICY email_connections_write
  ON public.email_connections FOR ALL TO authenticated
  USING (public.user_has_workspace(workspace_id))
  WITH CHECK (public.user_has_workspace(workspace_id));

CREATE POLICY email_threads_read
  ON public.email_threads FOR SELECT TO authenticated
  USING (public.user_has_workspace(workspace_id));
CREATE POLICY email_threads_write
  ON public.email_threads FOR ALL TO authenticated
  USING (public.user_has_workspace(workspace_id))
  WITH CHECK (public.user_has_workspace(workspace_id));

CREATE POLICY email_messages_read
  ON public.email_messages FOR SELECT TO authenticated
  USING (public.user_has_workspace(workspace_id));
CREATE POLICY email_messages_write
  ON public.email_messages FOR ALL TO authenticated
  USING (public.user_has_workspace(workspace_id))
  WITH CHECK (public.user_has_workspace(workspace_id));

CREATE POLICY email_intel_read
  ON public.email_intel FOR SELECT TO authenticated
  USING (public.user_has_workspace(workspace_id));
CREATE POLICY email_intel_write
  ON public.email_intel FOR ALL TO authenticated
  USING (public.user_has_workspace(workspace_id))
  WITH CHECK (public.user_has_workspace(workspace_id));

CREATE POLICY email_tasks_read
  ON public.email_tasks FOR SELECT TO authenticated
  USING (public.user_has_workspace(workspace_id));
CREATE POLICY email_tasks_write
  ON public.email_tasks FOR ALL TO authenticated
  USING (public.user_has_workspace(workspace_id))
  WITH CHECK (public.user_has_workspace(workspace_id));

CREATE POLICY affiliates_read
  ON public.affiliates FOR SELECT TO authenticated
  USING (public.is_workspace_owner(workspace_id));
CREATE POLICY affiliates_write
  ON public.affiliates FOR ALL TO authenticated
  USING (public.is_workspace_owner(workspace_id))
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY referrals_read
  ON public.referrals FOR SELECT TO authenticated
  USING (public.is_workspace_owner(workspace_id));
CREATE POLICY referrals_write
  ON public.referrals FOR ALL TO authenticated
  USING (public.is_workspace_owner(workspace_id))
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY conversions_read
  ON public.conversions FOR SELECT TO authenticated
  USING (public.is_workspace_owner(workspace_id));
CREATE POLICY conversions_write
  ON public.conversions FOR ALL TO authenticated
  USING (public.is_workspace_owner(workspace_id))
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY payouts_read
  ON public.payouts FOR SELECT TO authenticated
  USING (public.is_workspace_owner(workspace_id));
CREATE POLICY payouts_write
  ON public.payouts FOR ALL TO authenticated
  USING (public.is_workspace_owner(workspace_id))
  WITH CHECK (public.is_workspace_owner(workspace_id));
