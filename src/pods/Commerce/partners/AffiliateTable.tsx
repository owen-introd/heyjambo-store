import React from 'react';
import type { Affiliate } from './partners.types';
import { TableWrapper, Badge, CTAButton } from '@/pods/ui';

const TIER_META: Record<string, { bg: string; c: string; emoji: string }> = {
  Gold:   { bg: '#fefce8', c: '#b45309', emoji: '🥇' },
  Silver: { bg: '#f3f4f6', c: '#374151', emoji: '🥈' },
  Bronze: { bg: '#fff7ed', c: '#c2410c', emoji: '🥉' },
  '—':   { bg: '#f9fafb', c: '#9ca3af', emoji: '' },
};

const STATUS_META: Record<string, { bg: string; c: string }> = {
  Active:  { bg: '#dcfce7', c: '#15803d' },
  Pending: { bg: '#fef3c7', c: '#b45309' },
};

const HEADERS = ['AFFILIATE', 'CODE', 'JOINED', 'REFERRALS', 'CONVERTED', 'PENDING', 'REVENUE', 'COMMISSION', 'CONV %', 'TIER', 'STATUS'];

interface AffiliateTableProps {
  affiliates: Affiliate[];
  onExport: () => void;
}

export const AffiliateTable: React.FC<AffiliateTableProps> = ({ affiliates, onExport }) => (
  <TableWrapper
    title="Affiliate Breakdown"
    action={<CTAButton label="Export CSV" variant="secondary" size="sm" onClick={onExport} />}
    headers={HEADERS}
    rows={affiliates.map((a, i) => {
      const tm = TIER_META[a.tier];
      const sm = STATUS_META[a.status];
      return [
        <div key="name" className="affiliate-table__name-cell">
          <div className="affiliate-table__avatar" style={{ background: `hsl(${i * 70 + 260},60%,55%)` }}>
            {a.name[0]}
          </div>
          <span className="affiliate-table__name">{a.name}</span>
        </div>,
        <code key="code" className="affiliate-table__code">{a.code}</code>,
        <span key="joined" className="affiliate-table__muted">{a.joined}</span>,
        <span key="refs" className="affiliate-table__bold">{a.referrals}</span>,
        <span key="conv" className="affiliate-table__green">{a.converted}</span>,
        <span key="pend" className="affiliate-table__amber">{a.pending}</span>,
        <span key="rev" className="affiliate-table__bold">${a.revenue.toLocaleString()}</span>,
        <span key="comm" className="affiliate-table__primary">${a.commission.toFixed(2)}</span>,
        <span
          key="rate"
          className={a.rate > 45 ? 'affiliate-table__green' : a.rate > 20 ? 'affiliate-table__amber' : 'affiliate-table__red'}
        >
          {a.rate}%
        </span>,
        <Badge key="tier" label={`${tm.emoji} ${a.tier}`} bg={tm.bg} color={tm.c} />,
        <Badge key="status" label={a.status} bg={sm.bg} color={sm.c} />,
      ];
    })}
  />
);
