-- Product upgrades: trial conversion arc, living profile, ambassador tiers, win amplification, cohort intelligence.
-- Features 1-5 across FoundersNest Telegram/email bot.

-- ── Feature 1: Trial conversion arc ──────────────────────────────────────────
-- Expand lifecycle message type check to include trial arc types.

DO $$
DECLARE
  lifecycle_rel REGCLASS := to_regclass('public.telegram_founder_lifecycle');
  constraint_name TEXT;
BEGIN
  IF lifecycle_rel IS NULL THEN
    RAISE NOTICE 'telegram_founder_lifecycle is missing; skipping lifecycle type upgrade until migration 20260416 succeeds.';
  ELSE
    FOR constraint_name IN
      SELECT conname
      FROM pg_constraint
      WHERE conrelid = lifecycle_rel
        AND contype = 'c'
        AND conname ILIKE '%type%'
    LOOP
      EXECUTE format('ALTER TABLE public.telegram_founder_lifecycle DROP CONSTRAINT %I', constraint_name);
    END LOOP;

    EXECUTE $ddl$
      ALTER TABLE public.telegram_founder_lifecycle
        ADD CONSTRAINT telegram_founder_lifecycle_type_check
        CHECK (type IN (
          'day1_getting_started',
          'day3_grant_stacking',
          'day6_password_expiry',
          'feature_nudge',
          'trial_day3_best_match',
          'trial_day5_urgency',
          'trial_day7_extension'
        ))
    $ddl$;
  END IF;
END $$;

-- Trial conversion event tracking for operator dashboard (by cohort, referral source, sector).
CREATE TABLE IF NOT EXISTS public.telegram_trial_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  telegram_id TEXT NOT NULL,
  event_name TEXT NOT NULL
    CHECK (event_name IN (
      'trial_started',
      'draft_created',
      'opportunity_saved',
      'trial_converted',
      'trial_extended',
      'trial_expired',
      'profile_completed'
    )),
  cohort_segment TEXT NOT NULL DEFAULT '',
  referral_source TEXT NOT NULL DEFAULT '',
  sector TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telegram_trial_conversions_workspace
  ON public.telegram_trial_conversions (workspace_id, event_name, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_telegram_trial_conversions_cohort
  ON public.telegram_trial_conversions (workspace_id, cohort_segment, sector, stage, event_name);

CREATE INDEX IF NOT EXISTS idx_telegram_trial_conversions_referral
  ON public.telegram_trial_conversions (workspace_id, referral_source, event_name, created_at DESC);

-- Operator view: trial conversion funnel by cohort/referral/sector.
CREATE OR REPLACE VIEW public.trial_conversion_funnel AS
SELECT
  workspace_id,
  cohort_segment,
  referral_source,
  sector,
  stage,
  COUNT(*) FILTER (WHERE event_name = 'trial_started')        AS trials_started,
  COUNT(*) FILTER (WHERE event_name = 'opportunity_saved')    AS saved_opportunity,
  COUNT(*) FILTER (WHERE event_name = 'draft_created')        AS draft_created,
  COUNT(*) FILTER (WHERE event_name = 'trial_converted')      AS converted,
  COUNT(*) FILTER (WHERE event_name = 'trial_extended')       AS extended,
  COUNT(*) FILTER (WHERE event_name = 'trial_expired')        AS expired,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE event_name = 'trial_converted')
    / NULLIF(COUNT(*) FILTER (WHERE event_name = 'trial_started'), 0),
    1
  ) AS conversion_rate_pct
FROM public.telegram_trial_conversions
GROUP BY workspace_id, cohort_segment, referral_source, sector, stage;

-- ── Feature 2: Living founder profile ────────────────────────────────────────
-- Log of profile refresh questions asked to prevent repeated nudges.

CREATE TABLE IF NOT EXISTS public.telegram_profile_refresh_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  telegram_id TEXT NOT NULL,
  field_name TEXT NOT NULL,
  question_asked TEXT NOT NULL DEFAULT '',
  answer_received TEXT NOT NULL DEFAULT '',
  answered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, telegram_id, field_name)
);

CREATE INDEX IF NOT EXISTS idx_telegram_profile_refresh_log_workspace
  ON public.telegram_profile_refresh_log (workspace_id, telegram_id, created_at DESC);

-- ── Feature 3: Ambassador tier & streak system ────────────────────────────────
-- Tracks monthly referral streaks and display tier progression.

CREATE TABLE IF NOT EXISTS public.telegram_ambassador_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  affiliate_id UUID NOT NULL,
  telegram_id TEXT NOT NULL DEFAULT '',
  monthly_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_active_month TEXT NOT NULL DEFAULT '',
  last_streak_notified_at TIMESTAMPTZ,
  total_paid_conversions INTEGER NOT NULL DEFAULT 0,
  current_display_tier TEXT NOT NULL DEFAULT 'Starter'
    CHECK (current_display_tier IN ('Starter', 'Growth', 'Gold')),
  tier_achieved_at JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_tier_notified TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, affiliate_id)
);

CREATE INDEX IF NOT EXISTS idx_telegram_ambassador_streaks_affiliate
  ON public.telegram_ambassador_streaks (affiliate_id);

-- ── Feature 4: Founder win amplification ──────────────────────────────────────
-- Records win events and optional share decisions.

CREATE TABLE IF NOT EXISTS public.telegram_win_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  telegram_id TEXT NOT NULL,
  event_type TEXT NOT NULL
    CHECK (event_type IN (
      'application_submitted',
      'quality_match_unlocked',
      'acceptance_reported'
    )),
  opportunity_id TEXT NOT NULL DEFAULT '',
  opportunity_title TEXT NOT NULL DEFAULT '',
  shared BOOLEAN NOT NULL DEFAULT FALSE,
  win_card_text TEXT NOT NULL DEFAULT '',
  referral_code TEXT NOT NULL DEFAULT '',
  referring_affiliate_id UUID,
  ambassador_notified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telegram_win_events_workspace
  ON public.telegram_win_events (workspace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_telegram_win_events_affiliate
  ON public.telegram_win_events (referring_affiliate_id, created_at DESC)
  WHERE referring_affiliate_id IS NOT NULL;

-- ── Feature 5: Cohort intelligence layer ──────────────────────────────────────
-- Stores pre-computed cohort acceptance rates and top opportunity types.

CREATE TABLE IF NOT EXISTS public.telegram_cohort_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id TEXT NOT NULL,
  sector TEXT NOT NULL,
  stage TEXT NOT NULL,
  opportunity_type TEXT NOT NULL DEFAULT '',
  application_count INTEGER NOT NULL DEFAULT 0,
  acceptance_count INTEGER NOT NULL DEFAULT 0,
  acceptance_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  top_opportunity_type TEXT NOT NULL DEFAULT '',
  weekly_active_founders INTEGER NOT NULL DEFAULT 0,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, sector, stage, opportunity_type)
);

CREATE INDEX IF NOT EXISTS idx_telegram_cohort_stats_workspace
  ON public.telegram_cohort_stats (workspace_id, sector, stage, computed_at DESC);

-- ── RLS: service role only for all new tables ──────────────────────────────────

ALTER TABLE IF EXISTS public.telegram_trial_conversions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.telegram_profile_refresh_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.telegram_ambassador_streaks  ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.telegram_win_events          ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.telegram_cohort_stats        ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF to_regclass('public.telegram_trial_conversions') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'service_role_trial_conversions'   AND schemaname = 'public' AND tablename = 'telegram_trial_conversions') THEN
    CREATE POLICY service_role_trial_conversions   ON public.telegram_trial_conversions   USING (auth.role() = 'service_role');
  END IF;
  IF to_regclass('public.telegram_profile_refresh_log') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'service_role_profile_refresh_log' AND schemaname = 'public' AND tablename = 'telegram_profile_refresh_log') THEN
    CREATE POLICY service_role_profile_refresh_log ON public.telegram_profile_refresh_log USING (auth.role() = 'service_role');
  END IF;
  IF to_regclass('public.telegram_ambassador_streaks') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'service_role_ambassador_streaks'  AND schemaname = 'public' AND tablename = 'telegram_ambassador_streaks') THEN
    CREATE POLICY service_role_ambassador_streaks  ON public.telegram_ambassador_streaks  USING (auth.role() = 'service_role');
  END IF;
  IF to_regclass('public.telegram_win_events') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'service_role_win_events'          AND schemaname = 'public' AND tablename = 'telegram_win_events') THEN
    CREATE POLICY service_role_win_events          ON public.telegram_win_events          USING (auth.role() = 'service_role');
  END IF;
  IF to_regclass('public.telegram_cohort_stats') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'service_role_cohort_stats'        AND schemaname = 'public' AND tablename = 'telegram_cohort_stats') THEN
    CREATE POLICY service_role_cohort_stats        ON public.telegram_cohort_stats        USING (auth.role() = 'service_role');
  END IF;
END $$;
