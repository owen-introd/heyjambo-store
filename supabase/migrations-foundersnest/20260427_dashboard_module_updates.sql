-- =============================================================================
-- Dashboard Module Updates — MAIN · INTELLIGENCE · TOOLS
-- Supports: Morning Brief, Home Activity Feed, Funding News,
--           Rewards, PR & Media, Partners
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. MAIN MODULE — Morning Brief: Telegram delivery timestamp
-- ---------------------------------------------------------------------------

ALTER TABLE public.daily_briefs
  ADD COLUMN IF NOT EXISTS telegram_sent_at TIMESTAMPTZ;

-- Store per-brief task completion state alongside the brief payload
ALTER TABLE public.daily_briefs
  ADD COLUMN IF NOT EXISTS task_completions JSONB NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.daily_briefs.telegram_sent_at IS
  'When the brief was successfully delivered to the founder via Telegram.';
COMMENT ON COLUMN public.daily_briefs.task_completions IS
  'Map of task_index → completed_at ISO string for Today''s Plan task tracking.';

-- ---------------------------------------------------------------------------
-- 2. MAIN MODULE — Home Dashboard: Workspace Activity Log
-- Used by the Recent Activity feed on the Home page.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.workspace_activity_log (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT        NOT NULL,
  user_id      UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  category     TEXT        NOT NULL DEFAULT 'general'
                           CHECK (category IN (
                             'opportunity', 'pipeline', 'brief',
                             'perk', 'vault', 'content', 'intel', 'general'
                           )),
  title        TEXT        NOT NULL,
  icon         TEXT        NOT NULL DEFAULT '⚡',
  meta         JSONB       NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.workspace_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "activity_log_workspace_read"
  ON public.workspace_activity_log
  FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_memberships
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "activity_log_workspace_insert"
  ON public.workspace_activity_log
  FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_memberships
      WHERE user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_workspace_activity_log_workspace_created
  ON public.workspace_activity_log (workspace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_workspace_activity_log_category
  ON public.workspace_activity_log (workspace_id, category, created_at DESC);

COMMENT ON TABLE public.workspace_activity_log IS
  'Chronological activity feed per workspace — drives the Home page Recent Activity card.';

-- ---------------------------------------------------------------------------
-- 3. TOOLS MODULE — Rewards: Claimed state persistence
-- Stores which perks a founder has marked as claimed.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.claimed_perks (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT        NOT NULL,
  user_id      UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  perk_id      TEXT        NOT NULL,
  claimed_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, user_id, perk_id)
);

ALTER TABLE public.claimed_perks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "claimed_perks_self_read"
  ON public.claimed_perks
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "claimed_perks_self_insert"
  ON public.claimed_perks
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "claimed_perks_self_delete"
  ON public.claimed_perks
  FOR DELETE
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_claimed_perks_user
  ON public.claimed_perks (user_id, workspace_id);

COMMENT ON TABLE public.claimed_perks IS
  'Persists which perks a founder has claimed — prevents reset on navigation.';

-- ---------------------------------------------------------------------------
-- 4. TOOLS MODULE — Rewards: Click/claim URL analytics
-- Tracks when a founder clicks a perk claim link.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.perk_click_events (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT        NOT NULL,
  user_id      UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  perk_id      TEXT        NOT NULL,
  clicked_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.perk_click_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "perk_clicks_self_insert"
  ON public.perk_click_events
  FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_memberships
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "perk_clicks_workspace_read"
  ON public.perk_click_events
  FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_memberships
      WHERE user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_perk_clicks_perk_workspace
  ON public.perk_click_events (workspace_id, perk_id, clicked_at DESC);

COMMENT ON TABLE public.perk_click_events IS
  'Analytics: records each time a founder clicks a perk claim URL.';

-- ---------------------------------------------------------------------------
-- 5. INTELLIGENCE MODULE — PR & Media: Journalist contacts
-- Tracks journalists a founder is building relationships with.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.journalist_contacts (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id   TEXT        NOT NULL,
  name           TEXT        NOT NULL,
  outlet         TEXT        NOT NULL DEFAULT '',
  outlet_domain  TEXT        NOT NULL DEFAULT '',
  beat           TEXT        NOT NULL DEFAULT '',
  email          TEXT,
  last_contact_at TIMESTAMPTZ,
  status         TEXT        NOT NULL DEFAULT 'cold'
                             CHECK (status IN ('warm', 'cold', 'pitched', 'responded')),
  notes          TEXT        NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.journalist_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "journalist_contacts_workspace_crud"
  ON public.journalist_contacts
  FOR ALL
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_memberships
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_memberships
      WHERE user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_journalist_contacts_workspace_status
  ON public.journalist_contacts (workspace_id, status);

COMMENT ON TABLE public.journalist_contacts IS
  'Journalists being cultivated for PR coverage — drives the PR & Media page outreach list.';

-- ---------------------------------------------------------------------------
-- 6. INTELLIGENCE MODULE — PR & Media: Press pitches tracker
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.press_pitches (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id   TEXT        NOT NULL,
  journalist_id  UUID        REFERENCES public.journalist_contacts(id) ON DELETE SET NULL,
  headline       TEXT        NOT NULL,
  body           TEXT        NOT NULL DEFAULT '',
  sent_at        TIMESTAMPTZ,
  status         TEXT        NOT NULL DEFAULT 'draft'
                             CHECK (status IN ('draft', 'sent', 'opened', 'responded', 'passed')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.press_pitches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "press_pitches_workspace_crud"
  ON public.press_pitches
  FOR ALL
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_memberships
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_memberships
      WHERE user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_press_pitches_workspace_status
  ON public.press_pitches (workspace_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_press_pitches_journalist
  ON public.press_pitches (journalist_id);

COMMENT ON TABLE public.press_pitches IS
  'Active pitches sent to journalists — drives the PR & Media Active Pitches card.';

-- ---------------------------------------------------------------------------
-- 7. TOOLS MODULE — Partners: Affiliates display metadata columns
-- These fields are already used by AffiliatesPage but missing from the DB.
-- ---------------------------------------------------------------------------

ALTER TABLE public.affiliates
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS partner_segment TEXT,
  ADD COLUMN IF NOT EXISTS monthly_referral_target INTEGER;

COMMENT ON COLUMN public.affiliates.display_name IS
  'Public display name for the affiliate in the leaderboard.';
COMMENT ON COLUMN public.affiliates.partner_segment IS
  'Segment tag, e.g. solofounder, agency, accelerator.';
COMMENT ON COLUMN public.affiliates.monthly_referral_target IS
  'Self-declared monthly referral goal used for tier progress tracking.';

-- ---------------------------------------------------------------------------
-- 8. INTELLIGENCE MODULE — News: ensure period-filter index on fetched_at
-- The Market Trends period toggle filters news_articles by fetched_at.
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_news_articles_workspace_fetched
  ON public.news_articles (workspace_id, fetched_at DESC)
  WHERE fetched_at IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 9. TOOLS MODULE — Vault: ensure document search index on name
-- The document search input filters documents by name; index speeds it up.
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_documents_workspace_name
  ON public.documents (workspace_id, lower(name));

