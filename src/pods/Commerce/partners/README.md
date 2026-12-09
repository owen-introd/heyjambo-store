# Partners Pod — Integration Guide

## Folder Structure

```
src/pods/commerce/partners/
├── components/
│   ├── PartnersDashboardView.tsx   ← Page root, compose everything here
│   ├── InviteModal.tsx             ← Nesting invite (2-step: compose → sent)
│   ├── PayoutFlowModal.tsx         ← Payout flow (3-step: select → confirm → done)
│   ├── AffiliateTable.tsx          ← Affiliate breakdown table
│   └── RevenueSection.tsx          ← Product tabs (Platform / Templates / Gear)
├── hooks/
│   ├── usePartnersDashboard.ts     ← Stats, period, prodTab, exportCSV
│   ├── useInviteFounder.ts         ← Invite flow, AI email generation, Customer.io payload
│   └── usePayoutFlow.ts            ← 3-step payout flow, API payload
├── types/
│   └── partners.types.ts           ← Affiliate, Referral, PayoutRequest, Commission, Tier...
└── adapters/
    └── partners.adapter.ts         ← Seed data, computeStats, buildReferralLink, email templates

src/pods/ui/
└── index.primitives.tsx            ← NEW: Stepper, MetricRow, SelectableList
```

---

## New Primitives Added to src/pods/ui

| Primitive      | Purpose                                  |
|----------------|------------------------------------------|
| `Stepper`      | Step-based progress indicator (payout flow) |
| `MetricRow`    | Label/value row (payout summary, confirm) |
| `SelectableList` | Checkable list with avatar + badge     |

Register all three in `designSystemRegistry.ts`.

---

## Route Adapter

Add to your route config:

```ts
// src/routes/index.ts
{
  path: '/admin/partners',
  component: lazy(() => import('@/pods/commerce/partners/components/PartnersDashboardView')),
  guard: 'admin',
}
```

---

## API Contracts (stubbed — implement backend)

| Method | Endpoint                          | Used in                  |
|--------|-----------------------------------|--------------------------|
| GET    | `/api/partners/dashboard`         | `usePartnersDashboard`   |
| POST   | `/api/partners/invite`            | `useInviteFounder`       |
| POST   | `/api/partners/payout/request`    | `usePayoutFlow`          |

---

## Customer.io Integration

`useInviteFounder` prepares this payload on every `sendInvite()` call:

```ts
{
  email: string,
  name: string,
  referral_code: string,
  message: string
}
```

Wire into Customer.io SDK at the `// await customerio.track(...)` comment.

---

## Verification Checklist

Run before merging:

- [ ] `npx vitest run` passes
- [ ] No raw `<div className="rounded-xl ...">` card divs
- [ ] No inline `style={{}}` layout props  
- [ ] All components < 150 LOC
- [ ] All business logic in hooks only
- [ ] `Stepper`, `MetricRow`, `SelectableList` registered in `designSystemRegistry.ts`
- [ ] Route `/admin/partners` resolves to `PartnersDashboardView`
- [ ] API stubs replaced with real fetch calls before production deploy
