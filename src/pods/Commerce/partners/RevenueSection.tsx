import React from 'react';
import type { PlatformRow, TemplateRow, GearRow, ProductTab } from './partners.types';
import { TableWrapper, Tabs, Badge } from '@/pods/ui';

const TIER_META: Record<string, { bg: string; c: string; emoji: string }> = {
  Gold:   { bg: '#fefce8', c: '#b45309', emoji: '🥇' },
  Silver: { bg: '#f3f4f6', c: '#374151', emoji: '🥈' },
  Bronze: { bg: '#fff7ed', c: '#c2410c', emoji: '🥉' },
  '—':   { bg: '#f9fafb', c: '#9ca3af', emoji: '' },
};

const STATUS_META: Record<string, { bg: string; c: string }> = {
  Shipped:    { bg: '#dbeafe', c: '#1d4ed8' },
  Processing: { bg: '#f3e8ff', c: '#7c3aed' },
  '—':       { bg: '#f3f4f6', c: '#9ca3af' },
};

const PRODUCT_TABS: { key: ProductTab; label: string }[] = [
  { key: 'Platform', label: '🖥 Platform' },
  { key: 'Templates', label: '📖 Templates' },
  { key: 'Gear', label: '👕 Gear' },
];

interface RevenueSectionProps {
  prodTab: ProductTab;
  onTabChange: (t: ProductTab) => void;
  platformRows: PlatformRow[];
  templateRows: TemplateRow[];
  gearRows: GearRow[];
}

const PlatformTableContent: React.FC<{ rows: PlatformRow[] }> = ({ rows }) => (
  <TableWrapper
    headers={['AFFILIATE', 'CODE', 'SUBS', 'MRR', 'LTV', 'CHURN', 'NPS', 'TIER']}
    rows={rows.map((r) => {
      const tm = TIER_META[r.tier];
      return [
        <span key="name" className="revenue-table__name">{r.name}</span>,
        <code key="code" className="revenue-table__code">{r.code}</code>,
        <span key="subs" className="revenue-table__bold">{r.subs}</span>,
        <span key="mrr" className="revenue-table__green">{r.mrr}</span>,
        <span key="ltv">{r.ltv}</span>,
        <span
          key="churn"
          className={parseFloat(r.churn) > 5 ? 'revenue-table__red' : parseFloat(r.churn) > 0 ? 'revenue-table__amber' : 'revenue-table__muted'}
        >
          {r.churn}
        </span>,
        r.nps !== null ? (
          <span
            key="nps"
            className={r.nps >= 70 ? 'revenue-table__green' : r.nps >= 50 ? 'revenue-table__amber' : 'revenue-table__red'}
          >
            {r.nps}
          </span>
        ) : <span key="nps">—</span>,
        <Badge key="tier" label={`${tm.emoji} ${r.tier}`} bg={tm.bg} color={tm.c} />,
      ];
    })}
  />
);

const TemplateTableContent: React.FC<{ rows: TemplateRow[] }> = ({ rows }) => (
  <TableWrapper
    headers={['AFFILIATE', 'CODE', 'UNITS', 'REVENUE', 'AVG ORDER', 'TOP SKU', 'CONV %']}
    rows={rows.map((r) => [
      <span key="name" className="revenue-table__name">{r.name}</span>,
      <code key="code" className="revenue-table__code">{r.code}</code>,
      <span key="units" className="revenue-table__bold">{r.units}</span>,
      <span key="rev" className="revenue-table__amber">{r.rev}</span>,
      <span key="avg">{r.avg}</span>,
      <span key="sku" className="revenue-table__sku">{r.sku}</span>,
      <span
        key="conv"
        className={r.conv > 60 ? 'revenue-table__green' : r.conv > 30 ? 'revenue-table__amber' : 'revenue-table__red'}
      >
        {r.conv}%
      </span>,
    ])}
  />
);

const GearTableContent: React.FC<{ rows: GearRow[] }> = ({ rows }) => (
  <TableWrapper
    headers={['AFFILIATE', 'CODE', 'UNITS', 'REVENUE', 'AVG ORDER', 'TOP ITEM', 'FULFILLMENT']}
    rows={rows.map((r) => {
      const sm = STATUS_META[r.fulfil as string] || STATUS_META['—'];
      return [
        <span key="name" className="revenue-table__name">{r.name}</span>,
        <code key="code" className="revenue-table__code">{r.code}</code>,
        <span key="units" className="revenue-table__bold">{r.units}</span>,
        <span key="rev" className="revenue-table__teal">{r.rev}</span>,
        <span key="avg">{r.avg}</span>,
        <span key="item">{r.item}</span>,
        <Badge key="fulfil" label={r.fulfil as string} bg={sm.bg} color={sm.c} />,
      ];
    })}
  />
);

export const RevenueSection: React.FC<RevenueSectionProps> = ({
  prodTab,
  onTabChange,
  platformRows,
  templateRows,
  gearRows,
}) => (
  <section className="revenue-section">
    <div className="revenue-section__header">
      <span className="revenue-section__title">Revenue by Product</span>
      <Tabs
        tabs={PRODUCT_TABS.map((t) => ({ key: t.key, label: t.label }))}
        active={prodTab}
        onChange={(k) => onTabChange(k as ProductTab)}
      />
    </div>
    <div className="revenue-section__table">
      {prodTab === 'Platform' && <PlatformTableContent rows={platformRows} />}
      {prodTab === 'Templates' && <TemplateTableContent rows={templateRows} />}
      {prodTab === 'Gear' && <GearTableContent rows={gearRows} />}
    </div>
  </section>
);
