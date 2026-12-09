/**
 * Shared lifecycle automation catalog for FoundersNest.
 *
 * This module is intentionally plain JavaScript so the same definitions can be
 * consumed by the frontend, Supabase edge functions, and local Node scripts.
 */

/**
 * @typedef {'live' | 'ready' | 'partial' | 'needs_event' | 'needs_segment'} WorkflowStatus
 * @typedef {'supabase' | 'github_actions' | 'make' | 'customerio'} WorkflowOwner
 * @typedef {'event' | 'delay' | 'schedule' | 'segment'} WorkflowTriggerType
 *
 * @typedef {{
 *   key: string
 *   label: string
 *   category: string
 *   source: string
 * }} AutomationEventDefinition
 *
 * @typedef {{
 *   label: string
 *   templatePath: string
 *   envVar?: string
 *   triggerEvent?: string
 *   delayHours?: number
 *   notes?: string
 * }} CustomerIoWorkflowStep
 *
 * @typedef {{
 *   id: string
 *   title: string
 *   category: string
 *   owner: WorkflowOwner
 *   status: WorkflowStatus
 *   messageSlug: string
 *   triggerType: WorkflowTriggerType
 *   triggerEvent?: string
 *   schedule?: string
 *   scenarioId?: string
 *   steps: CustomerIoWorkflowStep[]
 *   notes?: string
 * }} CustomerIoWorkflowDefinition
 *
 * @typedef {{
 *   id: string
 *   title: string
 *   owner: 'make'
 *   cadence: string
 *   triggerEvents: string[]
 *   workflowIds: string[]
 *   dependencies: string[]
 *   notes?: string
 * }} MakeScenarioDefinition
 */

const ROOT_EMAILS = 'templates/emails'
const PLAYBOOK_EMAILS = `${ROOT_EMAILS}/Playbook & Template Store Emails`
const VIRAL_EMAILS = `${ROOT_EMAILS}/Viral & Referral Emails`
const WINBACK_EMAILS = `${ROOT_EMAILS}/Win-back & Re-engagement`
const UNIFORM_EMAILS = `${ROOT_EMAILS}/Founders Uniform Emails`
const TRANSACTIONAL_EMAILS = `${ROOT_EMAILS}/Transactional Emails`

const step = (label, templatePath, config = {}) => ({
  label,
  templatePath,
  ...config,
})

const workflow = (id, title, category, owner, status, messageSlug, triggerType, steps, config = {}) => ({
  id,
  title,
  category,
  owner,
  status,
  messageSlug,
  triggerType,
  steps,
  ...config,
})

const makeScenario = (id, title, cadence, triggerEvents, workflowIds, dependencies, notes = '') => ({
  id,
  title,
  owner: 'make',
  cadence,
  triggerEvents,
  workflowIds,
  dependencies,
  ...(notes ? { notes } : {}),
})

/** @type {AutomationEventDefinition[]} */
export const AUTOMATION_EVENTS = [
  { key: 'new_opportunity_discovered', label: 'New opportunity discovered', category: 'intel', source: 'funding' },
  { key: 'funding_program_found', label: 'Funding program found', category: 'intel', source: 'funding' },
  { key: 'scholarship_found', label: 'Scholarship found', category: 'intel', source: 'scholarships' },
  { key: 'deadline_alert', label: 'Deadline alert', category: 'intel', source: 'funding' },
  { key: 'award_match_found', label: 'Award match found', category: 'intel', source: 'funding' },
  { key: 'media_match_found', label: 'Media match found', category: 'intel', source: 'news' },
  { key: 'intel_alert_triggered', label: 'Intel alert triggered', category: 'intel', source: 'news' },
  { key: 'content_draft_created', label: 'Content draft created', category: 'content', source: 'content' },
  { key: 'contact_created', label: 'Contact created', category: 'ops', source: 'integrations' },
  { key: 'workflow_completed', label: 'Workflow completed', category: 'ops', source: 'integrations' },
  { key: 'user_signed_up', label: 'User signed up', category: 'auth', source: 'integrations' },
  { key: 'user_logged_in', label: 'User logged in', category: 'auth', source: 'integrations' },
  { key: 'email_verification_requested', label: 'Email verification requested', category: 'auth', source: 'integrations' },
  { key: 'password_reset_requested', label: 'Password reset requested', category: 'auth', source: 'integrations' },
  { key: 'password_changed', label: 'Password changed', category: 'auth', source: 'integrations' },
  { key: 'magic_link_requested', label: 'Magic link requested', category: 'auth', source: 'integrations' },
  { key: 'new_device_login_alert', label: 'New device login alert', category: 'auth', source: 'integrations' },
  { key: 'trial_started', label: 'Trial started', category: 'lifecycle', source: 'integrations' },
  { key: 'trial_day_5', label: 'Trial day 5', category: 'lifecycle', source: 'integrations' },
  { key: 'trial_day_6', label: 'Trial day 6', category: 'lifecycle', source: 'integrations' },
  { key: 'trial_day_7', label: 'Trial day 7', category: 'lifecycle', source: 'integrations' },
  { key: 'trial_ending', label: 'Trial ending', category: 'lifecycle', source: 'integrations' },
  { key: 'user_inactive', label: 'User inactive', category: 'lifecycle', source: 'integrations' },
  { key: 'application_submitted', label: 'Application submitted', category: 'product', source: 'integrations' },
  { key: 'weekly_digest_ready', label: 'Weekly digest ready', category: 'content', source: 'content' },
  { key: 'daily_funding_brief_ready', label: 'Daily funding brief ready', category: 'content', source: 'content' },
  { key: 'purchase_completed', label: 'Purchase completed', category: 'commerce', source: 'marketplace' },
  { key: 'playbook_onboarding_day_1', label: 'Playbook onboarding day 1', category: 'commerce', source: 'marketplace' },
  { key: 'playbook_onboarding_day_3', label: 'Playbook onboarding day 3', category: 'commerce', source: 'marketplace' },
  { key: 'playbook_onboarding_day_7', label: 'Playbook onboarding day 7', category: 'commerce', source: 'marketplace' },
  { key: 'playbook_followup_day_30', label: 'Playbook follow-up day 30', category: 'commerce', source: 'marketplace' },
  { key: 'product_viewed', label: 'Product viewed', category: 'commerce', source: 'marketplace' },
  { key: 'product_added_to_cart', label: 'Product added to cart', category: 'commerce', source: 'marketplace' },
  { key: 'checkout_started', label: 'Checkout started', category: 'commerce', source: 'marketplace' },
  { key: 'checkout_abandoned', label: 'Checkout abandoned', category: 'commerce', source: 'marketplace' },
  { key: 'order_fulfilled', label: 'Order fulfilled', category: 'commerce', source: 'marketplace' },
  { key: 'order_delivered', label: 'Order delivered', category: 'commerce', source: 'marketplace' },
  { key: 'refund_issued', label: 'Refund issued', category: 'commerce', source: 'marketplace' },
  { key: 'upsell_triggered', label: 'Upsell triggered', category: 'commerce', source: 'marketplace' },
  { key: 'browse_abandoned', label: 'Browse abandoned', category: 'commerce', source: 'marketplace' },
  { key: 'back_in_stock', label: 'Back in stock', category: 'commerce', source: 'marketplace' },
  { key: 'review_request', label: 'Review request', category: 'commerce', source: 'marketplace' },
  { key: 'loyalty_reward_unlocked', label: 'Loyalty reward unlocked', category: 'commerce', source: 'marketplace' },
  { key: 'wholesale_inquiry_received', label: 'Wholesale inquiry received', category: 'commerce', source: 'marketplace' },
  { key: 'winback_60_day', label: 'Win-back 60 day', category: 'commerce', source: 'marketplace' },
  { key: 'subscription_confirmed', label: 'Subscription confirmed', category: 'billing', source: 'integrations' },
  { key: 'payment_confirmation', label: 'Payment confirmation', category: 'billing', source: 'integrations' },
  { key: 'payment_failed_dunning_1', label: 'Payment failed dunning 1', category: 'billing', source: 'integrations' },
  { key: 'payment_failed_final_warning', label: 'Payment failed final warning', category: 'billing', source: 'integrations' },
  { key: 'payment_method_updated', label: 'Payment method updated', category: 'billing', source: 'integrations' },
  { key: 'user_upgraded', label: 'User upgraded', category: 'billing', source: 'integrations' },
  { key: 'user_cancelled', label: 'User cancelled', category: 'billing', source: 'integrations' },
  { key: 'subscription_cancelled', label: 'Subscription cancelled', category: 'billing', source: 'integrations' },
  { key: 'affiliate_invite_requested', label: 'Affiliate invite requested', category: 'referral', source: 'partners' },
  { key: 'affiliate_sale_recorded', label: 'Affiliate sale recorded', category: 'referral', source: 'partners' },
  { key: 'referral_friend_pending_activation', label: 'Referral friend pending activation', category: 'referral', source: 'partners' },
  { key: 'referral_activated', label: 'Referral activated', category: 'referral', source: 'partners' },
  { key: 'ambassador_invite_requested', label: 'Ambassador invite requested', category: 'referral', source: 'partners' },
  { key: 'ambassador_joined', label: 'Ambassador joined', category: 'referral', source: 'partners' },
  { key: 'leaderboard_weekly_ready', label: 'Weekly leaderboard ready', category: 'referral', source: 'partners' },
  { key: 'leaderboard_rank_up', label: 'Leaderboard rank up', category: 'referral', source: 'partners' },
  { key: 'pipeline_milestone_reached', label: 'Pipeline milestone reached', category: 'referral', source: 'partners' },
  { key: 'leaderboard_monthly_recap', label: 'Leaderboard monthly recap', category: 'referral', source: 'partners' },
]

export const AUTOMATION_EVENT_KEYS = AUTOMATION_EVENTS.map((event) => event.key)

export const CUSTOMERIO_BLUEPRINT_SUMMARY = {
  sourceFile: 'C:/Users/OwenSakawa/Downloads/remixed-db7e8826 (14).html',
  title: 'FoundersNest — Customer.io Full Automation Blueprint',
  campaignTracks: 6,
  templates: '68+',
  segments: 22,
  attributes: 31,
  trackedEvents: 18,
}

export const CUSTOMERIO_BLUEPRINT_SEGMENTS = [
  'new_signup',
  'unactivated_24h',
  'unactivated_48h',
  'activated_users',
  'profile_incomplete',
  'telegram_not_connected',
  'free_tier',
  'pro_trial',
  'pro_paid',
  'ambassadors',
  'dormant_7d',
  'dormant_14d',
  'dormant_21d',
  'dormant_30d',
  'dormant_45d',
  'dormant_60d',
  'sunset_75d',
  'cancelled_users',
  'no_applications',
  'high_engagement',
  'referral_eligible',
  'playbook_non_owners',
]

export const CUSTOMERIO_BLUEPRINT_EVENT_MAP = [
  { blueprintEvent: 'signup', canonicalEvent: 'user_signed_up', status: 'alias', notes: 'Same lifecycle moment; rename on emit or alias in automation layer.' },
  { blueprintEvent: 'account_activated', canonicalEvent: '', status: 'needs_event', notes: 'Blueprint expects activation as a first-class event; repo still needs explicit emission.' },
  { blueprintEvent: 'profile_completed', canonicalEvent: '', status: 'needs_event', notes: 'Can be emitted when profile completeness reaches 100%.' },
  { blueprintEvent: 'first_match_found', canonicalEvent: '', status: 'needs_event', notes: 'Blueprint wants the first AI match as a dedicated event rather than generic match alerts.' },
  { blueprintEvent: 'application_submitted', canonicalEvent: 'application_submitted', status: 'partial', notes: 'Signal exists around Telegram flows but is not yet normalized across the app.' },
  { blueprintEvent: 'pipeline_milestone', canonicalEvent: 'pipeline_milestone_reached', status: 'alias', notes: 'Same concept; repo uses a more explicit name.' },
  { blueprintEvent: 'deadline_approaching', canonicalEvent: 'deadline_alert', status: 'alias', notes: 'Same urgency path with different naming.' },
  { blueprintEvent: 'referral_signup', canonicalEvent: 'referral_friend_pending_activation', status: 'alias', notes: 'Blueprint event maps to pending referral activation state.' },
  { blueprintEvent: 'referral_activated', canonicalEvent: 'affiliate_sale_recorded', status: 'partial', notes: 'Repo currently tracks affiliate/referral conversion, but reward messaging still needs a direct referral-activated signal.' },
  { blueprintEvent: 'rank_improved', canonicalEvent: 'leaderboard_rank_up', status: 'alias', notes: 'Same leaderboard movement event.' },
  { blueprintEvent: 'ambassador_approved', canonicalEvent: '', status: 'needs_event', notes: 'Ambassador program welcome needs an approval event source.' },
  { blueprintEvent: 'subscription_started', canonicalEvent: 'subscription_confirmed', status: 'alias', notes: 'Billing lifecycle event already modeled transactionally.' },
  { blueprintEvent: 'subscription_cancelled', canonicalEvent: 'subscription_cancelled', status: 'alias', notes: 'Repo also emits user_cancelled for account-level exits.' },
  { blueprintEvent: 'payment_failed', canonicalEvent: 'payment_failed_dunning_1', status: 'partial', notes: 'Need attempt-aware branching for dunning 1 vs final warning.' },
  { blueprintEvent: 'account_paused', canonicalEvent: '', status: 'needs_event', notes: 'Blueprint uses pause as a distinct lifecycle state; repo only models it as an attribute today.' },
  { blueprintEvent: 'playbook_purchased', canonicalEvent: 'purchase_completed', status: 'alias', notes: 'Current checkout flow already emits purchase_completed.' },
  { blueprintEvent: 'order_placed', canonicalEvent: 'purchase_completed', status: 'alias', notes: 'Store order placement is already normalized into purchase_completed.' },
  { blueprintEvent: 'cart_abandoned', canonicalEvent: 'checkout_abandoned', status: 'alias', notes: 'Blueprint and repo use different names for the same store recovery trigger.' },
]

export const AUTOMATION_SOURCE_EVENT_MAP = {
  funding: ['new_opportunity_discovered', 'funding_program_found', 'deadline_alert', 'award_match_found'],
  scholarships: ['scholarship_found', 'deadline_alert'],
  news: ['intel_alert_triggered', 'media_match_found'],
  content: ['content_draft_created', 'weekly_digest_ready', 'daily_funding_brief_ready'],
  marketplace: [
    'product_viewed',
    'product_added_to_cart',
    'checkout_started',
    'checkout_abandoned',
    'purchase_completed',
    'order_fulfilled',
    'order_delivered',
    'refund_issued',
    'upsell_triggered',
    'browse_abandoned',
    'back_in_stock',
    'review_request',
    'loyalty_reward_unlocked',
    'wholesale_inquiry_received',
    'winback_60_day',
  ],
  partners: [
    'affiliate_invite_requested',
    'affiliate_sale_recorded',
    'referral_friend_pending_activation',
    'referral_activated',
    'ambassador_invite_requested',
    'ambassador_joined',
    'leaderboard_weekly_ready',
    'leaderboard_rank_up',
    'pipeline_milestone_reached',
    'leaderboard_monthly_recap',
  ],
  vault: ['workflow_completed'],
  integrations: [
    'workflow_completed',
    'contact_created',
    'user_signed_up',
    'user_logged_in',
    'trial_started',
    'trial_ending',
    'user_upgraded',
    'user_cancelled',
    'payment_confirmation',
    'payment_method_updated',
  ],
}

/** @type {CustomerIoWorkflowDefinition[]} */
export const CUSTOMERIO_WORKFLOW_CATALOG = [
  workflow(
    'playbook-purchase-delivery',
    'Playbook Purchase Delivery',
    'playbook',
    'supabase',
    'live',
    'playbook_welcome_delivery',
    'event',
    [
      step('Immediate welcome and delivery', `${ROOT_EMAILS}/01-welcome-delivery.html`, {
        envVar: 'CUSTOMERIO_TMPL_PLAYBOOK_WELCOME',
        triggerEvent: 'purchase_completed',
        notes: 'Sent directly from stripe-webhook after checkout clears.',
      }),
    ],
    {
      triggerEvent: 'purchase_completed',
      notes: 'Canonical post-purchase send path already live in Customer.io.',
    },
  ),
  workflow(
    'playbook-onboarding-sequence',
    'Playbook Onboarding Sequence',
    'playbook',
    'github_actions',
    'live',
    'playbook_onboarding_sequence',
    'delay',
    [
      step('Day 1 onboarding', `${ROOT_EMAILS}/02-onboarding-day1.html`, {
        envVar: 'CUSTOMERIO_TMPL_PLAYBOOK_ONBOARDING_D1',
        triggerEvent: 'playbook_onboarding_day_1',
        delayHours: 24,
      }),
      step('Day 3 onboarding', `${ROOT_EMAILS}/03-onboarding-day3.html`, {
        envVar: 'CUSTOMERIO_TMPL_PLAYBOOK_ONBOARDING_D3',
        triggerEvent: 'playbook_onboarding_day_3',
        delayHours: 72,
      }),
      step('Day 7 upsell', `${ROOT_EMAILS}/04-onboarding-day7-upsell.html`, {
        envVar: 'CUSTOMERIO_TMPL_PLAYBOOK_ONBOARDING_D7',
        triggerEvent: 'playbook_onboarding_day_7',
        delayHours: 168,
      }),
      step('Day 30 follow-up', `${ROOT_EMAILS}/05-day30-followup.html`, {
        envVar: 'CUSTOMERIO_TMPL_PLAYBOOK_FOLLOWUP_D30',
        triggerEvent: 'playbook_followup_day_30',
        delayHours: 720,
      }),
    ],
    {
      triggerEvent: 'purchase_completed',
      notes: 'Driven by jobs/lifecycleMessaging.ts and scheduled in GitHub Actions.',
    },
  ),
  workflow(
    'grant-radar-weekly-digest',
    'Grant Radar Weekly Digest',
    'content',
    'github_actions',
    'live',
    'grant_radar_weekly_digest',
    'schedule',
    [
      step('Weekly digest email', `${ROOT_EMAILS}/06-grant-radar-newsletter.html`, {
        envVar: 'CUSTOMERIO_TMPL_GRANT_RADAR_NEWSLETTER',
        triggerEvent: 'weekly_digest_ready',
      }),
    ],
    {
      schedule: 'Every Monday via jobs/weeklyDigest.ts',
      triggerEvent: 'weekly_digest_ready',
    },
  ),
  workflow(
    'referral-program-invite',
    'Referral Program Invite',
    'referral',
    'supabase',
    'live',
    'referral_program_invite',
    'event',
    [
      step('Direct referral invite', `${ROOT_EMAILS}/07-referral-program-invite.html`, {
        envVar: 'CUSTOMERIO_TMPL_REFERRAL_INVITE',
        triggerEvent: 'affiliate_invite_requested',
      }),
    ],
    {
      triggerEvent: 'affiliate_invite_requested',
      notes: 'Triggered through messaging-bus direct transactional sends.',
    },
  ),
  workflow(
    'playbook-growth-promos',
    'Playbook Growth Promos',
    'growth',
    'customerio',
    'needs_segment',
    'playbook_growth_promos',
    'segment',
    [
      step('Paid playbook promo', `${PLAYBOOK_EMAILS}/FoundersNest-P1a-Playbook-Promo-29-Purchase.html`),
      step('Free membership promo', `${PLAYBOOK_EMAILS}/FoundersNest-P1b-Playbook-Promo-Free-Membership.html`),
    ],
    {
      notes: 'Use Customer.io segments and journeys after free-vs-paid audience traits are normalized.',
    },
  ),
  workflow(
    'application-submitted-followup',
    'Application Submitted Follow-up',
    'product',
    'make',
    'needs_event',
    'application_submitted_followup',
    'event',
    [
      step('Application submitted confirmation', `${PLAYBOOK_EMAILS}/FoundersNest-PS4-Application-Submitted.html`, {
        triggerEvent: 'application_submitted',
      }),
    ],
    {
      triggerEvent: 'application_submitted',
      scenarioId: 'fn-growth-nurture-and-application',
      notes: 'Template is ready, but the product event still needs to be emitted into the lifecycle bus.',
    },
  ),
  workflow(
    'founder-winback-sequence',
    'Founder Win-back Sequence',
    'lifecycle',
    'make',
    'ready',
    'founder_winback_sequence',
    'delay',
    [
      step('Dormant founder nudge', `${PLAYBOOK_EMAILS}/FoundersNest-PS6-Reengagement-Dormant.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24,
      }),
      step('7-day soft check-in', `${WINBACK_EMAILS}/FoundersNest-WB1-7Day-Soft-Checkin.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 7,
      }),
      step('14-day what you missed', `${WINBACK_EMAILS}/FoundersNest-WB2-14Day-What-You-Missed.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 14,
      }),
      step('21-day personal outreach', `${WINBACK_EMAILS}/FoundersNest-WB3-21Day-Personal-Outreach.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 21,
      }),
      step('30-day expiring opportunities', `${WINBACK_EMAILS}/FoundersNest-WB4-30Day-Expiring-Opps.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 30,
      }),
      step('30-day competitor framing', `${WINBACK_EMAILS}/FoundersNest-WB5-30Day-Competitor-Framing.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 30 + 12,
      }),
      step('45-day exclusive offer', `${WINBACK_EMAILS}/FoundersNest-WB6-45Day-Exclusive-Offer.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 45,
      }),
      step('45-day Telegram reconnect', `${WINBACK_EMAILS}/FoundersNest-WB7-45Day-Telegram-Reconnect.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 45 + 12,
      }),
      step('60-day pause or leave', `${WINBACK_EMAILS}/FoundersNest-WB8-60Day-Pause-or-Leave.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 60,
      }),
      step('75-day final goodbye', `${WINBACK_EMAILS}/FoundersNest-WB9-75Day-Final-Goodbye.html`, {
        triggerEvent: 'user_inactive',
        delayHours: 24 * 75,
      }),
    ],
    {
      triggerEvent: 'user_inactive',
      scenarioId: 'fn-founder-winback-lifecycle',
      notes: 'The repo already emits user_inactive; Make should own the long-tail delay tree.',
    },
  ),
  workflow(
    'post-cancel-winback-sequence',
    'Post-cancel Win-back Sequence',
    'billing',
    'make',
    'ready',
    'post_cancel_winback_sequence',
    'delay',
    [
      step('Post-cancel day 3 check-in', `${WINBACK_EMAILS}/FoundersNest-WB10-Post-Cancel-Day3-Checkin.html`, {
        triggerEvent: 'user_cancelled',
        delayHours: 24 * 3,
      }),
      step('Post-cancel day 14 win-back', `${WINBACK_EMAILS}/FoundersNest-WB11-Post-Cancel-Day14-Winback.html`, {
        triggerEvent: 'user_cancelled',
        delayHours: 24 * 14,
      }),
      step('Post-cancel day 30 final', `${WINBACK_EMAILS}/FoundersNest-WB12-Post-Cancel-Day30-Final.html`, {
        triggerEvent: 'user_cancelled',
        delayHours: 24 * 30,
      }),
    ],
    {
      triggerEvent: 'user_cancelled',
      scenarioId: 'fn-founder-winback-lifecycle',
    },
  ),
  workflow(
    'referral-growth-loop',
    'Referral Growth Loop',
    'referral',
    'make',
    'ready',
    'referral_growth_loop',
    'delay',
    [
      step('Referral invite', `${VIRAL_EMAILS}/FoundersNest-R1-Referral-Program-Invite.html`, {
        triggerEvent: 'affiliate_invite_requested',
      }),
      step('Friend pending activation', `${VIRAL_EMAILS}/FoundersNest-R2-Friend-Pending-Activation.html`, {
        triggerEvent: 'affiliate_invite_requested',
        delayHours: 24 * 3,
      }),
      step('Referral activated reward', `${VIRAL_EMAILS}/FoundersNest-R3-Referral-Activated-Reward.html`, {
        triggerEvent: 'affiliate_sale_recorded',
      }),
      step('Referral reshare nudge', `${VIRAL_EMAILS}/FoundersNest-R4-Referral-Reshare-Nudge.html`, {
        triggerEvent: 'affiliate_invite_requested',
        delayHours: 24 * 7,
      }),
    ],
    {
      triggerEvent: 'affiliate_invite_requested',
      scenarioId: 'fn-referral-growth-loop',
      notes: 'Invite and affiliate sale signals already exist; Make should handle wait states and fan-out.',
    },
  ),
  workflow(
    'ambassador-program',
    'Ambassador Program',
    'referral',
    'customerio',
    'needs_segment',
    'ambassador_program',
    'segment',
    [
      step('Ambassador invite', `${VIRAL_EMAILS}/FoundersNest-A1-Ambassador-Invite.html`),
      step('Ambassador welcome onboarding', `${VIRAL_EMAILS}/FoundersNest-A2-Ambassador-Welcome-Onboarding.html`),
    ],
    {
      notes: 'Best run from Customer.io audience rules once ambassador qualification data exists.',
    },
  ),
  workflow(
    'leaderboard-recaps',
    'Leaderboard and Recap Sequence',
    'referral',
    'make',
    'needs_event',
    'leaderboard_recaps',
    'schedule',
    [
      step('Weekly leaderboard', `${VIRAL_EMAILS}/FoundersNest-L1-Weekly-Leaderboard.html`, {
        triggerEvent: 'leaderboard_weekly_ready',
      }),
      step('Rank-up notification', `${VIRAL_EMAILS}/FoundersNest-L2-Rank-Up-Notification.html`, {
        triggerEvent: 'leaderboard_rank_up',
      }),
      step('Pipeline milestone', `${VIRAL_EMAILS}/FoundersNest-L3-Pipeline-Milestone.html`, {
        triggerEvent: 'pipeline_milestone_reached',
      }),
      step('End-of-month recap', `${VIRAL_EMAILS}/FoundersNest-L4-End-of-Month-Recap.html`, {
        triggerEvent: 'leaderboard_monthly_recap',
      }),
    ],
    {
      scenarioId: 'fn-referral-growth-loop',
      notes: 'Template stack is ready, but referral/leaderboard metrics still need a normalized event source.',
    },
  ),
  workflow(
    'auth-identity-transactionals',
    'Auth and Identity Transactionals',
    'auth',
    'supabase',
    'partial',
    'auth_identity_transactionals',
    'event',
    [
      step('Email verification', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX1-Email-Verification.html`, {
        triggerEvent: 'email_verification_requested',
      }),
      step('Password reset', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX2-Password-Reset.html`, {
        triggerEvent: 'password_reset_requested',
      }),
      step('Password changed', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX3-Password-Changed.html`, {
        triggerEvent: 'password_changed',
      }),
      step('Magic link login', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX4-Magic-Link-Login.html`, {
        triggerEvent: 'magic_link_requested',
      }),
      step('New device login alert', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX5-New-Device-Login-Alert.html`, {
        triggerEvent: 'new_device_login_alert',
      }),
    ],
    {
      notes: 'Password reset is already supported; the remaining auth-security events still need app instrumentation.',
    },
  ),
  workflow(
    'billing-account-transactionals',
    'Billing and Account Transactionals',
    'billing',
    'make',
    'partial',
    'billing_account_transactionals',
    'event',
    [
      step('Subscription confirmed', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX6-Subscription-Confirmed.html`, {
        triggerEvent: 'subscription_confirmed',
      }),
      step('Payment failed dunning 1', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX7-Payment-Failed-Dunning-1.html`, {
        triggerEvent: 'payment_failed_dunning_1',
      }),
      step('Payment failed final warning', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX8-Payment-Failed-Final-Warning.html`, {
        triggerEvent: 'payment_failed_final_warning',
      }),
      step('Subscription cancelled', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX9-Subscription-Cancelled.html`, {
        triggerEvent: 'user_cancelled',
      }),
      step('Payment method updated', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX10-Payment-Method-Updated.html`, {
        triggerEvent: 'payment_method_updated',
      }),
    ],
    {
      scenarioId: 'fn-billing-dunning-and-account',
      notes: 'Cancellation is ready from existing billing events; dunning and payment-method updates need explicit lifecycle emits.',
    },
  ),
  workflow(
    'account-operations-transactionals',
    'Account Operations Transactionals',
    'auth',
    'supabase',
    'needs_event',
    'account_operations_transactionals',
    'event',
    [
      step('Account deletion', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX11-Account-Deletion.html`, {
        triggerEvent: 'account_deleted',
      }),
      step('Email address changed', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX12-Email-Address-Changed.html`, {
        triggerEvent: 'email_address_changed',
      }),
      step('Data export ready', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX13-Data-Export-Ready.html`, {
        triggerEvent: 'data_export_ready',
      }),
      step('2FA OTP code', `${TRANSACTIONAL_EMAILS}/FoundersNest-TX14-2FA-OTP-Code.html`, {
        triggerEvent: 'two_factor_code_requested',
      }),
    ],
  ),
  workflow(
    'store-post-purchase-lifecycle',
    'Store Post-purchase Lifecycle',
    'commerce',
    'make',
    'ready',
    'store_post_purchase_lifecycle',
    'delay',
    [
      step('Order confirmation', `${UNIFORM_EMAILS}/FoundersUniform-U1-Order-Confirmation.html`, {
        triggerEvent: 'purchase_completed',
      }),
      step('Shipping confirmation', `${UNIFORM_EMAILS}/FoundersUniform-U2-Shipping-Confirmation.html`, {
        triggerEvent: 'order_fulfilled',
      }),
      step('Return or refund confirmation', `${UNIFORM_EMAILS}/FoundersUniform-U4-Return-Refund-Confirmation.html`, {
        triggerEvent: 'refund_issued',
      }),
      step('Review request', `${UNIFORM_EMAILS}/FoundersUniform-U9-Review-Request.html`, {
        triggerEvent: 'order_fulfilled',
        delayHours: 24 * 7,
      }),
      step('60-day store win-back', `${UNIFORM_EMAILS}/FoundersUniform-U12-Winback-60Day.html`, {
        triggerEvent: 'purchase_completed',
        delayHours: 24 * 60,
      }),
    ],
    {
      triggerEvent: 'purchase_completed',
      scenarioId: 'fn-store-post-purchase-lifecycle',
    },
  ),
  workflow(
    'store-recovery-and-merchandising',
    'Store Recovery and Merchandising',
    'commerce',
    'make',
    'partial',
    'store_recovery_and_merchandising',
    'delay',
    [
      step('Abandoned cart 1h', `${UNIFORM_EMAILS}/FoundersUniform-U5-Abandoned-Cart-1h.html`, {
        triggerEvent: 'checkout_abandoned',
        delayHours: 1,
      }),
      step('Abandoned cart 24h discount', `${UNIFORM_EMAILS}/FoundersUniform-U6-Abandoned-Cart-24h-Discount.html`, {
        triggerEvent: 'checkout_abandoned',
        delayHours: 24,
      }),
      step('Browse abandonment', `${UNIFORM_EMAILS}/FoundersUniform-U7-Browse-Abandonment.html`, {
        triggerEvent: 'product_viewed',
        delayHours: 6,
      }),
      step('Back in stock', `${UNIFORM_EMAILS}/FoundersUniform-U8-Back-in-Stock.html`, {
        triggerEvent: 'back_in_stock',
      }),
      step('Loyalty reward', `${UNIFORM_EMAILS}/FoundersUniform-U10-Loyalty-Reward.html`, {
        triggerEvent: 'loyalty_reward_unlocked',
      }),
      step('Wholesale inquiry', `${UNIFORM_EMAILS}/FoundersUniform-U11-Wholesale-Inquiry.html`, {
        triggerEvent: 'wholesale_inquiry_received',
      }),
    ],
    {
      scenarioId: 'fn-store-recovery-and-merchandising',
      notes: 'Cart and browse signals already exist; stock, loyalty, and wholesale events still need source instrumentation.',
    },
  ),
]

/** @type {MakeScenarioDefinition[]} */
export const MAKE_SCENARIO_PLAN = [
  makeScenario(
    'fn-growth-nurture-and-application',
    'FN - Growth Nurture and Application',
    'Webhook + delayed follow-up',
    ['trial_day_6', 'trial_ending', 'application_submitted'],
    ['playbook-growth-promos', 'application-submitted-followup'],
    ['customerio', 'slack', 'make-datastore'],
    'Use Make for the acquisition-side nudges and application confirmations that sit outside the core checkout path.',
  ),
  makeScenario(
    'fn-founder-winback-lifecycle',
    'FN - Founder Win-back Lifecycle',
    'Daily scheduler + delay tree',
    ['user_inactive', 'user_cancelled'],
    ['founder-winback-sequence', 'post-cancel-winback-sequence'],
    ['customerio', 'slack', 'make-datastore'],
  ),
  makeScenario(
    'fn-referral-growth-loop',
    'FN - Referral Growth Loop',
    'Webhook + weekly/monthly scheduler',
    ['affiliate_invite_requested', 'affiliate_sale_recorded', 'leaderboard_weekly_ready', 'leaderboard_monthly_recap'],
    ['referral-growth-loop', 'ambassador-program', 'leaderboard-recaps'],
    ['customerio', 'rewardful', 'slack'],
  ),
  makeScenario(
    'fn-billing-dunning-and-account',
    'FN - Billing Dunning and Account Lifecycle',
    'Webhook + delayed retries',
    ['payment_confirmation', 'payment_failed_dunning_1', 'payment_failed_final_warning', 'payment_method_updated', 'user_cancelled'],
    ['billing-account-transactionals'],
    ['customerio', 'stripe', 'slack'],
  ),
  makeScenario(
    'fn-store-post-purchase-lifecycle',
    'FN - Store Post-purchase Lifecycle',
    'Webhook + review/win-back delays',
    ['purchase_completed', 'order_fulfilled', 'refund_issued'],
    ['store-post-purchase-lifecycle'],
    ['customerio', 'shopify', 'slack', 'google-sheets'],
  ),
  makeScenario(
    'fn-store-recovery-and-merchandising',
    'FN - Store Recovery and Merchandising',
    'Webhook + delay tree',
    ['product_viewed', 'checkout_abandoned', 'back_in_stock', 'loyalty_reward_unlocked', 'wholesale_inquiry_received'],
    ['store-recovery-and-merchandising'],
    ['customerio', 'shopify', 'slack'],
  ),
]

export const REPO_SCHEDULED_JOBS = [
  {
    id: 'lifecycle-messaging',
    name: 'Lifecycle Messaging',
    script: 'jobs/lifecycleMessaging.ts',
    cron: '15 */6 * * *',
    workflows: ['playbook-purchase-delivery', 'playbook-onboarding-sequence'],
    notes: 'Runs every 6 hours to catch playbook follow-up windows without requiring Make.',
  },
  {
    id: 'weekly-digest',
    name: 'Weekly Digest',
    script: 'jobs/weeklyDigest.ts',
    cron: '5 14 * * 1',
    workflows: ['grant-radar-weekly-digest'],
    notes: 'Runs every Monday and relies on weekly-digest edge function gating.',
  },
]

export function getMakeManagedWorkflows() {
  return CUSTOMERIO_WORKFLOW_CATALOG.filter((workflowDef) => workflowDef.owner === 'make')
}

export function getRepoManagedWorkflows() {
  return CUSTOMERIO_WORKFLOW_CATALOG.filter(
    (workflowDef) => workflowDef.owner === 'supabase' || workflowDef.owner === 'github_actions',
  )
}

export function getLiveCustomerIoWorkflows() {
  return CUSTOMERIO_WORKFLOW_CATALOG.filter((workflowDef) => workflowDef.status === 'live')
}
