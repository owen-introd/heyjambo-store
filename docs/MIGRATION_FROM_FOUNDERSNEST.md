# Migration from FoundersNest

This repository was seeded from the FoundersNest monorepo so HeyJambo starts from a working store rather than from scratch.

- **Source:** `foundersnest` repository, commit `a1b00f0f` (branch `billing/integrity-release-candidate`), exported with `git archive` so only committed, tracked files came across.
- **Only source:** the `foundersnest` checkout. Copies of the same functions in other FoundersNest repositories were not used.
- **Paths are unchanged.** Every file sits at the same relative path it had in FoundersNest, so relative imports between copied files still resolve. The single exception is the migrations folder (see below).
- **The source repository was not modified.**

## What came across

### Shopify storefront

| Path | Notes |
| --- | --- |
| `shop/founders-uniform-theme/founders-uniform-theme/` | 53-file Online Store 2.0 theme. Has customer account, login, register, order, addresses, search and 404 templates. |
| `founders-uniform-theme/` | 35-file copy of the same theme that diverged. Only copy with the cart drawer (`sections/cart-drawer.liquid`, `assets/cart.js`), `assets/product.js`, `assets/ugc.js` and `layout/password.liquid`. |
| `shop/founders-uniform-merch.html` | Static merch page mockup. |
| `shop/*.svg` | Product art (shirt designs). |
| `shop/founders-uniform-integration.tsx` | Headless storefront and Instagram integration spec. Contains only placeholder tokens. Imports `@/lib/shopify-cart` and `@/context/CartContext`, which never existed in FoundersNest. |

The two theme copies differ as follows: 18 files only in the root copy, 26 only in the `shop/` copy, and 17 files in both but different. Merging them into one `theme/` is the first follow-up task.

### Commerce application code (React)

| Path | Notes |
| --- | --- |
| `src/modules/commerce/` | Storefront, product grid and detail, checkout modal, sticky checkout bar, order history, affiliate panel, white-label settings. Services: `shopifyService`, `printfulService`, `pricingService`, `orderService`, `affiliateService`, `lifecycleService`. |
| `src/pages/CommercePage.tsx` | Page wrapper for the commerce module. |
| `src/modules/affiliate/`, `src/modules/referrals/`, `src/lib/referralAttribution.ts` | Affiliate program, referral URLs, click attribution. |
| `src/pods/Commerce/partners/` | Partner dashboard: affiliate table, invites, payouts, revenue. Seed data is fictional. |
| `src/modules/marketplace/`, `src/lib/templateStore.ts`, `src/hooks/useTemplateStore.ts`, `data/templates.js` | Digital product (template) catalogue and store logic. |
| `src/pages/TemplatesStorePage.tsx`, `src/pages/PlaybooksStorePage.tsx`, `src/components/Template*.tsx`, `src/components/landing/TemplateStore.tsx`, `src/components/playbooks/` | Template and playbook store pages, paywall gate, pre-checkout modal. |
| `src/data/playbooks.ts` | FoundersNest playbook catalogue (sample content to replace). |
| `src/components/ui/*`, `src/pods/ui/`, `src/lib/utils.ts` | UI kit the commerce screens render with (shadcn/Radix). |
| `src/config/brand.ts` | FoundersNest brand constants. Main rebrand entry point. |
| `src/test/*store*`, `src/test/commerce-hub-shopify-query.test.ts`, module `*.test.ts` | Existing tests. |

### Backend

| Path | Notes |
| --- | --- |
| `supabase/functions/commerce-hub/` | Main commerce API: Shopify Storefront queries, Printful, checkout sessions, orders, affiliate and reseller logic. |
| `supabase/functions/shopify-commerce-webhook/` | Verifies Shopify webhooks (HMAC), records orders, attributes affiliate conversions. |
| `supabase/functions/playbook-checkout/` | Stripe checkout for digital products, with entitlements. |
| `supabase/functions/stripe-webhook/` | Fulfils digital-product orders. **Also handles FoundersNest SaaS subscriptions**: strip that part for HeyJambo. |
| `supabase/functions/affiliate-application/`, `capture-referral-click/`, `attribute-referral-conversion/`, `partner-generate-posts/` | Affiliate and referral pipeline. |
| `supabase/functions/_shared/` | Only the helpers the functions above import: `commerce`, `affiliate-program`, `edge-auth`, `user-access`, `event-bus`, `customerio`, `identity-resolver`, `plan-type-compat`. |
| `src/lib/access/fullAccess.js`, `src/lib/plans/catalog.js` | Imported by `user-access.ts` and `stripe-webhook` through `../../../src/lib/...`. FoundersNest SaaS plan logic. |
| `src/webhooks/shopify.js`, `src/webhooks/stripe.js`, `src/services/customerio.js` | Express webhook handlers (Redis-backed) and the Customer.io client. |
| `supabase/migrations-foundersnest/` | The 15 FoundersNest migrations that create or alter commerce tables. **Moved out of `supabase/migrations/` on purpose** so `supabase db push` cannot apply them: several also create unrelated FoundersNest tables. Use them as reference for a fresh HeyJambo schema. |

Commerce tables defined in those migrations: `commerce_orders`, `commerce_checkout_sessions`, `affiliates`, `affiliate_applications`, `referrals`, `conversions`, `payouts`, `partner_creator_leads`, `partner_post_generations`, `partner_post_events`, `playbook_products`, `playbook_orders`.

The edge functions also read and write FoundersNest platform tables that are not defined here: `workspace_integrations`, `workspace_logs`, `workspace_memberships`, `reseller_profiles`, `user_rewards_usage`, `messaging_events`, `saas_memberships`, `saas_organizations`, `subscriptions`, `user_entitlements`, `marketplace_entitlements` and others.

### Automation, admin, email, marketing

| Path | Notes |
| --- | --- |
| `config/makecom/foundersnest/` | Make.com blueprints: post-purchase master flow, affiliate commission tracker, referral thank-you, error sink, plus manifest and scenario plan. |
| `scripts/generate-foundersnest-make-blueprints.mjs`, `src/lib/automation/foundersnestLifecycle.js` | Generator for those blueprints. |
| `fn-integrated/` | Standalone Next.js 14 app: admin (apparel, affiliates, promo codes, notifications, settings, waitlist) and the white-label partner portal (branding, domains, commissions, revenue, partners). Runs on mock data (`NEXT_PUBLIC_USE_MOCK_DATA`); the Make.com URL and keys shown in its settings page are fake. |
| `templates/emails/Playbook & Template Store Emails/` | Purchase and delivery emails. |
| `marketing/src/components/TemplateStorePage.jsx`, `marketing/src/data/templateStore.js`, `marketing/public/**/checkout/index.html` | Marketing-site template store and static checkout pages. |
| `docs/architecture/FOUNDERSNEST_AFFILIATE_PROGRAM.md` | Affiliate program design. |

## What a host app must provide

These are imported by the copied code but belong to the FoundersNest app shell, so they were not copied:

- **Data and auth:** `@/integrations/supabase/client`, `@/integrations/supabase/types`, `@/lib/api`, `@/modules/auth`, `@/modules/entitlements`
- **Layout and chrome:** `@/components/Sidebar`, `@/components/DashboardHeader`, `@/components/MarketingChrome`, `@/components/SeoHead`, `@/components/BrandLogo`, `@/components/EmptyState`
- **Utilities:** `@/lib/analytics`, `@/lib/navigationGuard`, `@/lib/pod-verification`, `@/lib/llmClient`
- **FoundersNest content:** `@/data/siteSocialProof`, `@/data/fundingTemplates`
- **Webhook server:** `transactional_ids.json` (not tracked in FoundersNest either), `customerio-node`, `express`, `ioredis`, `stripe`
- **Marketing site:** `marketing/src/config/site`

npm packages used by the UI: `react`, `lucide-react`, `@radix-ui/react-{dialog,scroll-area,slot,switch,tabs}`, `class-variance-authority`, `clsx`, `tailwind-merge`, `sonner`, `next-themes`; tests use `vitest` and `@testing-library/react`.

## Already broken in FoundersNest

These references were broken in the source before the move:

- `src/pods/Commerce/partners/index.primitives.tsx` imports `./Stepper.module.css`, which does not exist.
- `shop/founders-uniform-integration.tsx` imports `@/lib/shopify-cart` and `@/context/CartContext`, which do not exist.
- `src/webhooks/*.js` read `transactional_ids.json`, which is not tracked.

## Redactions made on import

The repository is public, so these were changed during the import, before the first commit:

- `supabase/migrations-foundersnest/20260516_printful_store_backfill.sql`: FoundersNest's Shopify store domain, Printful store id and Printful pixel client id replaced with `REDACTED_*` placeholders.
- `src/pods/Commerce/partners/partners.adapter.ts`: a real-looking email in the seed data replaced with an `example.com` address.
- `shop/founders-uniform-integration.tsx`: an example Shopify token written in real-token format (`shpat_` + 32 hex characters) was changed to `shpat_xxxx…`, because GitHub push protection rejects that format.

No API keys, tokens, webhook secrets, Supabase project references or Make.com hook URLs were found in the imported files. `shpat_`/`whsec_` strings in `shop/founders-uniform-integration.tsx` are `xxxx` placeholders.

## Rebrand checklist

- `src/config/brand.ts`: name, URLs, sender address (`jessica@foundersnest.io` also appears in `_shared/customerio.ts`, `src/services/customerio.js`, `playbook-checkout`, and the theme's `config/info.json`)
- Theme: logo, colours, typography, copy ("Founders Uniform", founder-specific product names and SVG art), announcement bar, manifesto and founder-wall sections
- Product catalogue: `data/templates.js`, `src/data/playbooks.ts`, product seeds in migrations
- Email templates and Make.com scenario names (`fn-*`)
- `fn-integrated/package.json` name and admin branding

## Suggested order of work

1. Merge the two theme copies into one theme and validate it with `shopify theme check`.
2. Rebrand (checklist above).
3. Write a fresh HeyJambo schema in `supabase/migrations/` from the commerce tables listed above, without the FoundersNest platform tables.
4. Decouple the edge functions from FoundersNest workspace auth and the SaaS tables, and remove subscription handling from `stripe-webhook`.
5. Add a host app shell (or stubs) for the imports listed above, plus a `package.json`, so the commerce UI builds.
6. Rebuild the Make.com scenarios against the HeyJambo store.
