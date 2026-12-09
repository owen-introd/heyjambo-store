// src/admin/pages/TemplatesPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, StatusBadge, Skeleton } from '@/pods/ui'
import { useAdminTemplates } from '@/admin/hooks'
import { TEMPLATES } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

export default function TemplatesPage() {
  const live = useAdminTemplates()
  const { data, loading } = withMockFallback(live, TEMPLATES)
  return (
    <>
      <AdminTopbar title="Templates" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Templates</div><div className="ps">store.foundersnest.io · singles $9.99 · bundle $89.99</div></div>
          <button className="bpr">+ Add Template</button>
        </div>
        <StatGrid cols={4}>
          <StatCard label="Revenue"      value="$2,870" change="↑ 18%"           color="go" />
          <StatCard label="Singles Sold" value="287"    change="↑ 34 this week"  color="pu" />
          <StatCard label="Bundles Sold" value="47"     change="Best value offer" color="te" />
          <StatCard label="Avg Order"    value="$19.24" change="Singles + bundles"color="bl" />
        </StatGrid>
        {loading ? <Skeleton rows={5} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr><th style={{width:'35%'}}>Template</th><th>SKU</th><th>Price</th><th>Sales</th><th>Revenue</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {(data ?? []).map(t => (
                  <tr key={t.sku}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{t.name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--mu)' }}>{t.sku}</td>
                    <td>{t.price}</td>
                    <td>{t.sales}</td>
                    <td style={{ fontWeight: 600, color: t.status === 'Featured' ? 'var(--go)' : 'inherit' }}>{t.revenue}</td>
                    <td><StatusBadge status={t.status} /></td>
                    <td><button className="bot btn-sm">Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
