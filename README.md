# HeyJambo Store

Commerce stack for HeyJambo, seeded from the FoundersNest store ("Founders Uniform" Shopify merch store plus the FoundersNest commerce, affiliate and digital-product infrastructure).

**Status: imported scaffold, not yet rebranded or runnable on its own.** Files keep the paths they had in FoundersNest so that relative imports keep working. See [docs/MIGRATION_FROM_FOUNDERSNEST.md](docs/MIGRATION_FROM_FOUNDERSNEST.md) for the source-to-destination map, what each piece depends on, and what is still missing.

## What's here

| Area | Path | What it does |
| --- | --- | --- |
| Shopify theme | `shop/founders-uniform-theme/founders-uniform-theme/`, `founders-uniform-theme/` | Liquid storefront theme (two diverged copies; merge pending) |
| Store mockups | `shop/` | Merch page mockup, product art, headless integration spec |
| Commerce UI | `src/modules/commerce/`, `src/pages/CommercePage.tsx` | Storefront, product grid, checkout, order history, white-label settings |
| Shopify / Printful services | `src/modules/commerce/services/` | Storefront API queries, Printful fulfilment, pricing, orders |
| Affiliates and referrals | `src/modules/affiliate/`, `src/modules/referrals/`, `src/pods/Commerce/partners/` | Affiliate program, referral links, partner dashboard, payouts |
| Digital products | `src/modules/marketplace/`, template and playbook store pages | Template and playbook store with paywall and pre-checkout |
| Edge functions | `supabase/functions/` | `commerce-hub`, `shopify-commerce-webhook`, `playbook-checkout`, `stripe-webhook`, affiliate and referral functions |
| Schema history | `supabase/migrations-foundersnest/` | FoundersNest migrations that created the commerce tables (reference only, do not apply as-is) |
| Webhook server | `src/webhooks/`, `src/services/customerio.js` | Express handlers for Shopify and Stripe, plus lifecycle email |
| Automation | `config/makecom/foundersnest/`, `scripts/generate-foundersnest-make-blueprints.mjs` | Make.com post-purchase, affiliate commission and referral flows |
| Admin and white-label | `fn-integrated/` | Next.js admin (apparel, affiliates, promo codes) and white-label partner portal |
| Store emails | `templates/emails/Playbook & Template Store Emails/` | Purchase and delivery email templates |

## Stack

- Shopify (Online Store theme + Storefront API) with Printful fulfilment
- Stripe for digital-product checkout
- Supabase (Postgres + Deno edge functions)
- React + Tailwind + Radix UI components; Next.js 14 for `fn-integrated/`
- Customer.io for lifecycle email, Make.com for automation

## Setup

Copy `.env.example` to `.env` and fill in the values. Never commit real keys: this repository is public.
