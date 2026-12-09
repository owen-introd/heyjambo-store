# FoundersNest Make.com Automation Pack

This folder contains version-controlled Make.com blueprint scaffolds for the FoundersNest commerce and lifecycle automation stack.

## Files

- `blueprints/fn-post-purchase-master-flow.blueprint.json`
- `blueprints/fn-affiliate-commission-tracker.blueprint.json`
- `blueprints/fn-refund-cancellation-handler.blueprint.json`
- `blueprints/fn-weekly-grant-radar-newsletter-broadcast.blueprint.json`
- `blueprints/fn-30-day-upsell-trigger.blueprint.json`
- `blueprints/fn-referral-thank-you-flow.blueprint.json`
- `blueprints/fn-daily-kpi-digest.blueprint.json`
- `blueprints/fn-error-sink.blueprint.json`
- `manifest.json`
- `scenario-plan.json`
- `workflow-catalog.json`

## What These Blueprints Are

These are portable import scaffolds, not one-click production exports from a live Make workspace.

That distinction matters because Make exports do not travel cleanly across workspaces when they include:

- connection IDs
- webhook IDs
- Data Store IDs
- Google Sheets tab bindings
- sampled webhook schemas
- per-module error-handler branches

To keep the files importable and versionable in Git, I left workspace-specific bindings as sentinel values such as:

- `FN_CONFIG.NOTION_API_KEY`
- `FN_CONFIG.CUSTOMERIO_TRACK_BASIC_AUTH`
- `FN_CONFIG.CUSTOMERIO_APP_BEARER`
- `FN_CONFIG.DISCORD_BOT_TOKEN`
- `FN_CONFIG.SLACK_AFFILIATES_WEBHOOK_URL`
- `FN_CONFIG.INTERNAL_AFFILIATE_TRACKER_WEBHOOK`

After import, replace those sentinels with Data Store lookups or direct Make connection values inside the scenario editor.

## Control Plane Split

FoundersNest now treats automation as a split control plane:

- **Supabase + Customer.io** own direct transactional sends and canonical event writes.
- **GitHub Actions** own the repo-native schedulers for `jobs/lifecycleMessaging.ts` and `jobs/weeklyDigest.ts`.
- **Make.com** owns delayed trees, fan-out, enrichment, and multi-system sequences that should not live inside the checkout or edge-function request path.

Use `scenario-plan.json` as the source of truth for which lifecycle sequences should be built in Make next, and `workflow-catalog.json` as the template-to-trigger map for Customer.io content.

## Required Shared Config Data Store

Create a Make Data Store named `FN_CONFIG` with one record per key, or one JSON record named `global`. The scenarios assume you will map these values into the sentinel fields after import:

- `GUMROAD_WEBHOOK_SECRET`
- `CUSTOMERIO_SITE_ID`
- `CUSTOMERIO_TRACK_API_KEY`
- `CUSTOMERIO_APP_API_KEY`
- `CUSTOMERIO_TRACK_BASIC_AUTH`
- `CUSTOMERIO_APP_BEARER`
- `CUSTOMERIO_WEBHOOK_SIGNING_SECRET`
- `CUSTOMERIO_GRANT_RADAR_CAMPAIGN_ID`
- `NOTION_API_KEY`
- `NOTION_BUYERS_DATABASE_ID`
- `DISCORD_BOT_TOKEN`
- `DISCORD_GUILD_ID`
- `DISCORD_BUYER_CHANNEL_ID`
- `REWARDFUL_API_KEY`
- `GOOGLE_SHEETS_SPREADSHEET_ID`
- `SLACK_WEBHOOK_URL`
- `SLACK_ALERTS_WEBHOOK_URL`
- `SLACK_AFFILIATES_WEBHOOK_URL`
- `SLACK_CONTENT_WEBHOOK_URL`
- `INTERNAL_AFFILIATE_TRACKER_WEBHOOK`

## Required Notion Buyer Properties

Create these properties in the buyers database before running the scenarios:

- `Name` - Title
- `Email` - Email
- `Product` - Rich text
- `Sale ID` - Rich text
- `Purchase Price` - Number
- `Currency` - Rich text
- `Source` - Select
- `Affiliate ID` - Rich text
- `Country` - Rich text
- `Purchase Date` - Date
- `Refund Date` - Date
- `Tags` - Multi-select
- `Status` - Select
- `Repeat Buyer` - Checkbox
- `Upsell Sent` - Checkbox
- `Upsell Sent Date` - Date
- `Referral Count` - Number
- `Discord User ID` - Rich text

## Required Google Sheets Tabs

Create these sheets with header rows:

### `Sales`

- `Date`
- `Sale ID`
- `Buyer Name`
- `Email`
- `Product`
- `Price`
- `Currency`
- `Source`
- `Affiliate ID`
- `Country`
- `Repeat Buyer`

### `Affiliates`

- `Date`
- `Affiliate ID`
- `Buyer Email`
- `Sale ID`
- `Sale Amount`
- `Commission Owed`

### `Refunds`

- `Date`
- `Sale ID`
- `Buyer Email`
- `Product`
- `Refund Amount`
- `Reason`

### `Failed Sales`

- `Date`
- `Sale ID`
- `Buyer Name`
- `Email`
- `Product`
- `Price`
- `Currency`
- `Source`
- `Affiliate ID`
- `Country`
- `Repeat Buyer`
- `Error`

## Manual Setup

1. Import all blueprint JSON files into Make.
2. Create the custom webhooks and copy the generated webhook IDs back into:
   - `__SET_SALE_WEBHOOK_AFTER_IMPORT__`
   - `__SET_AFFILIATE_WEBHOOK_AFTER_IMPORT__`
   - `__SET_REFUND_WEBHOOK_AFTER_IMPORT__`
   - `__SET_REWARDFUL_WEBHOOK_AFTER_IMPORT__`
   - `__SET_ERROR_SINK_WEBHOOK_AFTER_IMPORT__`
3. Rebind every Google Sheets module to the target spreadsheet and tab.
4. Replace the `FN_CONFIG.*` sentinels with real Data Store lookups or connection values.
5. Share the Notion buyers database with the Notion integration and confirm property names match exactly.
6. Register the Gumroad sale webhook against the Scenario 1 webhook URL.
7. Register the Gumroad refund webhook against the Scenario 3 webhook URL.
8. Register the Rewardful referral webhook against the Scenario 6 webhook URL.
9. Point Scenario 1 affiliate-forwarder to Scenario 2's webhook URL unless you prefer a second external sales webhook.
10. Set schedules in Make to `America/Chicago`:
    - Scenario 4: every Monday at 8:00 AM CT
    - Scenario 5: every day at 7:00 AM CT
    - Scenario 7: every day at 7:00 AM CT
11. Add a per-module error handler branch that POSTs failed payloads to `FN - Error Sink`.

## Corrections Applied

The source request needed a few implementation corrections that are already reflected in the blueprints and should not be reverted during setup:

- Discord invite creation uses the channel invite endpoint, not a guild invite endpoint.
- Customer.io purchase tracking uses Track API identify and event calls.
- The weekly newsletter scenario uses a Customer.io campaign trigger placeholder rather than a generic broadcast-create endpoint.
- Discord removal on refund requires a stored Discord user ID; email alone is not enough to identify a Discord member.

## Estimated Operations Per Month

Assumptions:

- 1,000 sales per month
- 20% affiliate share
- 5% refund rate
- 1,000 active buyers in Notion
- 1,000 buyers reaching the 30-day mark per month at steady state

### `FN - Post-Purchase Master Flow`

- Approx. `11,000` to `12,000` operations per month

### `FN - Affiliate Commission Tracker`

- Approx. `800` operations per month at 20% affiliate share
- Worst case at 100% affiliate share: `4,000` operations per month

### `FN - Refund Cancellation Handler`

- Approx. `300` operations per month at 5% refunds

### `FN - Weekly Grant Radar Newsletter Broadcast`

- Approx. `50` to `90` operations per month depending on Notion pagination

### `FN - 30-Day Upsell Trigger`

- Approx. `2,050` to `2,150` operations per month

### `FN - Referral Thank-You Flow`

- Approx. `800` operations per month at 20% referral-converted volume

### `FN - Daily KPI Digest`

- Approx. `150` to `220` operations per month

## Scenario Summaries

### `FN - Post-Purchase Master Flow`

Receives a sale webhook, normalizes the payload, checks Notion for repeats, writes the buyer record, triggers Customer.io purchase automation, generates a Discord invite, logs the sale to Sheets, notifies Slack, and forwards affiliate sales to Scenario 2.

### `FN - Affiliate Commission Tracker`

Receives affiliate-tagged sale payloads, computes a 25% commission, attempts the Rewardful conversion call, logs the payout estimate to Sheets, and posts a Slack alert.

### `FN - Refund Cancellation Handler`

Receives refund events, marks the buyer refunded in Notion, suppresses them in Customer.io, attempts Discord access removal when a Discord user ID is known, logs the refund to Sheets, and notifies Slack.

### `FN - Weekly Grant Radar Newsletter Broadcast`

Counts active buyers in Notion and triggers the pre-built Grant Radar campaign in Customer.io, then confirms the queued send in Slack.

### `FN - 30-Day Upsell Trigger`

Finds buyers who are exactly 30 days from purchase, fires the Customer.io upsell event, marks the Notion record as sent, and posts the daily count to Slack.

### `FN - Referral Thank-You Flow`

Handles Rewardful referral-converted webhooks, fires a Customer.io thank-you event for the referrer, increments referral tracking in Notion, and alerts Slack.

### `FN - Daily KPI Digest`

Reads yesterday's sales and refunds from Google Sheets, computes digest metrics, and posts the daily KPI summary to Slack.
