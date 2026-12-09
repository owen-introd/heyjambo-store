import { useState, useCallback } from 'react';
import type { Affiliate, PlatformRow, TemplateRow, GearRow, ActivityEvent, DashboardStats, PeriodFilter, ProductTab } from './partners.types';
import {
  AFFILIATES_SEED,
  PLATFORM_ROWS_SEED,
  TEMPLATE_ROWS_SEED,
  GEAR_ROWS_SEED,
  ACTIVITY_SEED,
  computeDashboardStats,
} from './partners.adapter';

// API: GET /api/partners/dashboard

interface UsePartnersDashboardReturn {
  affiliates: Affiliate[];
  platformRows: PlatformRow[];
  templateRows: TemplateRow[];
  gearRows: GearRow[];
  activity: ActivityEvent[];
  stats: DashboardStats;
  period: PeriodFilter;
  prodTab: ProductTab;
  setPeriod: (p: PeriodFilter) => void;
  setProdTab: (t: ProductTab) => void;
  exportCSV: () => void;
}

export function usePartnersDashboard(): UsePartnersDashboardReturn {
  const [period, setPeriod] = useState<PeriodFilter>('This Month');
  const [prodTab, setProdTab] = useState<ProductTab>('Platform');

  // Replace with API fetch when backend is ready
  const affiliates = AFFILIATES_SEED;
  const platformRows = PLATFORM_ROWS_SEED;
  const templateRows = TEMPLATE_ROWS_SEED;
  const gearRows = GEAR_ROWS_SEED;
  const activity = ACTIVITY_SEED;

  const stats = computeDashboardStats(affiliates);

  const exportCSV = useCallback(() => {
    // POST /api/partners/dashboard/export?period=...
    const headers = ['Name', 'Code', 'Referrals', 'Converted', 'Revenue', 'Commission', 'Tier', 'Status'];
    const rows = affiliates.map((a) => [a.name, a.code, a.referrals, a.converted, a.revenue, a.commission, a.tier, a.status]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `partners-export-${period.replace(' ', '-').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [affiliates, period]);

  return { affiliates, platformRows, templateRows, gearRows, activity, stats, period, prodTab, setPeriod, setProdTab, exportCSV };
}
