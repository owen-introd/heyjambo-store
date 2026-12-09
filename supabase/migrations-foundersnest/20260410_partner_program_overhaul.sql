-- FoundersNest Partner Program overhaul
-- Expands affiliate foundation into partner marketplace + creator CRM + viral post feedback loop.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Upgrade partner tier model while preserving existing records.
ALTER TABLE public.affiliates
  ADD COLUMN IF NOT EXISTS display_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS partner_segment TEXT NOT NULL DEFAULT 'founder_influencer',
  ADD COLUMN IF NOT EXISTS monthly_referral_target INTEGER NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS notes TEXT NOT NULL DEFAULT '';

DO $$
DECLARE
  constraint_name TEXT;
BEGIN
  SELECT conname INTO constraint_name
  FROM pg_constraint
  WHERE conrelid = 'public.affiliates'::regclass
    AND contype = 'c'
    AND conname ILIKE '%tier%'
  LIMIT 1;

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.affiliates DROP CONSTRAINT %I', constraint_name);
  END IF;
END $$;

UPDATE public.affiliates
SET tier = CASE
  WHEN tier = 'influencer' THEN 'builder'
  WHEN tier = 'standard' THEN 'explorer'
  ELSE tier
END
WHERE tier IN ('standard', 'influencer');

ALTER TABLE public.affiliates
  ALTER COLUMN tier SET DEFAULT 'explorer';

ALTER TABLE public.affiliates
  ADD CONSTRAINT affiliates_tier_check
  CHECK (tier IN ('explorer', 'builder', 'ecosystem', 'nest_elite'));

-- Align payout defaults with recurring program model.
UPDATE public.affiliates
SET
  payout_type = 'recurring_percent',
  payout_value = CASE
    WHEN tier = 'explorer' THEN 20
    WHEN tier = 'builder' THEN 25
    WHEN tier = 'ecosystem' THEN 30
    WHEN tier = 'nest_elite' THEN 35
    ELSE payout_value
  END
WHERE payout_type = 'flat';

-- Creator Army CRM
CREATE TABLE IF NOT EXISTS public.partner_creator_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  creator_name TEXT NOT NULL,
  platform TEXT NOT NULL,
  profile_url TEXT NOT NULL DEFAULT '',
  audience_size INTEGER NOT NULL DEFAULT 0,
  contact_email TEXT NOT NULL DEFAULT '',
  contact_status TEXT NOT NULL DEFAULT 'new'
    CHECK (contact_status IN ('new', 'contacted', 'responded', 'nurturing', 'closed')),
  partner_status TEXT NOT NULL DEFAULT 'prospect'
    CHECK (partner_status IN ('prospect', 'applied', 'active', 'inactive')),
  referrals_generated INTEGER NOT NULL DEFAULT 0,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_creator_leads_workspace_status
  ON public.partner_creator_leads(workspace_id, partner_status, contact_status, created_at DESC);

-- Viral post generation + scoring ledger
CREATE TABLE IF NOT EXISTS public.partner_post_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  affiliate_id UUID REFERENCES public.affiliates(id) ON DELETE SET NULL,
  opportunity_id TEXT NOT NULL DEFAULT '',
  opportunity_title TEXT NOT NULL DEFAULT '',
  opportunity_category TEXT NOT NULL DEFAULT '',
  opportunity_link TEXT NOT NULL DEFAULT '',
  referral_link TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT 'linkedin'
    CHECK (platform IN ('linkedin', 'x', 'threads')),
  variation_label TEXT NOT NULL DEFAULT 'Variation A',
  content TEXT NOT NULL,
  viral_score INTEGER NOT NULL DEFAULT 0 CHECK (viral_score BETWEEN 0 AND 100),
  score_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  generated_by_ai BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_post_generations_workspace_created
  ON public.partner_post_generations(workspace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_partner_post_generations_workspace_opp
  ON public.partner_post_generations(workspace_id, opportunity_id, platform, created_at DESC);

CREATE TABLE IF NOT EXISTS public.partner_post_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  affiliate_id UUID REFERENCES public.affiliates(id) ON DELETE SET NULL,
  partner_post_generation_id UUID REFERENCES public.partner_post_generations(id) ON DELETE SET NULL,
  opportunity_id TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT 'linkedin'
    CHECK (platform IN ('linkedin', 'x', 'threads', 'generic')),
  event_type TEXT NOT NULL
    CHECK (event_type IN ('generated', 'copied', 'share_linkedin', 'share_x', 'share_threads', 'click', 'signup', 'engagement', 'conversion')),
  event_value NUMERIC(12,3),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_post_events_workspace_created
  ON public.partner_post_events(workspace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_partner_post_events_workspace_event
  ON public.partner_post_events(workspace_id, event_type, platform, created_at DESC);

-- Updated-at triggers
DROP TRIGGER IF EXISTS partner_creator_leads_updated_at ON public.partner_creator_leads;
CREATE TRIGGER partner_creator_leads_updated_at
  BEFORE UPDATE ON public.partner_creator_leads
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- RLS
ALTER TABLE public.partner_creator_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_creator_leads FORCE ROW LEVEL SECURITY;
ALTER TABLE public.partner_post_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_post_generations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.partner_post_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_post_events FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('partner_creator_leads', 'partner_post_generations', 'partner_post_events')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

CREATE POLICY partner_creator_leads_read
  ON public.partner_creator_leads FOR SELECT TO authenticated
  USING (public.user_has_workspace(workspace_id));

CREATE POLICY partner_creator_leads_write
  ON public.partner_creator_leads FOR ALL TO authenticated
  USING (public.user_has_workspace(workspace_id))
  WITH CHECK (public.user_has_workspace(workspace_id));

CREATE POLICY partner_post_generations_read
  ON public.partner_post_generations FOR SELECT TO authenticated
  USING (public.user_has_workspace(workspace_id));

CREATE POLICY partner_post_generations_write
  ON public.partner_post_generations FOR ALL TO authenticated
  USING (public.user_has_workspace(workspace_id))
  WITH CHECK (public.user_has_workspace(workspace_id));

CREATE POLICY partner_post_events_read
  ON public.partner_post_events FOR SELECT TO authenticated
  USING (public.user_has_workspace(workspace_id));

CREATE POLICY partner_post_events_write
  ON public.partner_post_events FOR ALL TO authenticated
  USING (public.user_has_workspace(workspace_id))
  WITH CHECK (public.user_has_workspace(workspace_id));
