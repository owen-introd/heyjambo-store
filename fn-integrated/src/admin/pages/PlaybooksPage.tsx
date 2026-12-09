// src/admin/pages/PlaybooksPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, StatusBadge, Skeleton } from '@/pods/ui'
import { useAdminPlaybooks } from '@/admin/hooks'
import { PLAYBOOKS, PLAYBOOK_BUNDLES } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

export default function PlaybooksPage() {
  const live = useAdminPlaybooks()
  const { data, loading } = withMockFallback(live, PLAYBOOKS)
  return (
    <>
      <AdminTopbar title="Playbooks" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Playbooks</div><div className="ps">playbooks.foundersnest.io · singles $29.99 · bundles from $49.99</div></div>
          <button className="bpr">+ Add Playbook</button>
        </div>
        <StatGrid cols={4}>
          <StatCard label="Revenue"          value="$1,640" change="↑ 31%"          color="te" />
          <StatCard label="Individual Sales" value="64"     change="↑ 12 this week" color="pu" />
          <StatCard label="Bundle Sales"     value="33"     change="Starter + Growth"color="go" />
          <StatCard label="Avg Order"        value="$41.23" change="Highest AOV"    color="bl" />
        </StatGrid>
        {loading ? <Skeleton rows={4} /> : (
          <div className="tc">
            <div className="cath">Individual playbooks — $29.99 each</div>
            <table>
              <thead><tr><th style={{width:'40%'}}>Playbook</th><th>Category</th><th>Sales</th><th>Revenue</th><th>Rating</th><th>Status</th></tr></thead>
              <tbody>
                {(data ?? []).map(p => (
                  <tr key={p.name}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{p.name}</div>
                      {p.sub && <div style={{ fontSize: 11, color: 'var(--mu)' }}>{p.sub}</div>}
                    </td>
                    <td>
                      <span className={`bdg ${p.category === 'Funding' ? 'pu' : p.category === 'Growth' ? 'teal' : 'go'}`}>{p.category}</span>
                    </td>
                    <td>{p.sales}</td>
                    <td style={{ fontWeight: 600, color: 'var(--te)' }}>{p.revenue}</td>
                    <td>{p.rating} ★</td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="cath">Playbook bundles</div>
            <table>
              <thead><tr><th>Bundle</th><th>Includes</th><th>Price</th><th>Sales</th><th>Revenue</th><th>Status</th></tr></thead>
              <tbody>
                {PLAYBOOK_BUNDLES.map(b => (
                  <tr key={b.name}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{b.name}</td>
                    <td style={{ color: 'var(--mu)' }}>{b.includes}</td>
                    <td>{b.price}</td>
                    <td>{b.sales}</td>
                    <td style={{ fontWeight: 600, color: 'var(--te)' }}>{b.revenue}</td>
                    <td><StatusBadge status={b.status} /></td>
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
