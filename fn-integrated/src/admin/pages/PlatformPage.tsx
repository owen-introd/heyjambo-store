// src/admin/pages/PlatformPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, StatusBadge, Skeleton } from '@/pods/ui'
import { useAdminPlans } from '@/admin/hooks'
import { PLATFORM_PLANS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

export default function PlatformPage() {
  const live = useAdminPlans()
  const { data, loading } = withMockFallback(live, PLATFORM_PLANS)

  return (
    <>
      <AdminTopbar title="Platform Plans" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Platform Plans</div><div className="ps">app.foundersnest.io · 4 tiers · $18,317 MRR</div></div>
          <button className="bpr">+ Add Member</button>
        </div>
        {loading ? <Skeleton rows={4} /> : (
          <>
            <div className="pgrid">
              {(data ?? []).map(p => (
                <div key={p.name} className={`pc ${p.cls}`}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: p.color, marginBottom: 2 }}>{p.name}</div>
                  <div style={{ fontFamily: 'var(--pp)', fontSize: 22, fontWeight: 700, color: p.color, marginBottom: 4 }}>{p.price}</div>
                  <div style={{ fontSize: 11, color: 'var(--mu)', marginBottom: 8 }}>{p.users} active members</div>
                  <div style={{ fontSize: 11, fontWeight: 600 }}>MRR {p.mrr}</div>
                  <div style={{ fontSize: 11, color: '#16A34A', marginTop: 3 }}>{p.growth} this month</div>
                </div>
              ))}
            </div>
            <div className="tc">
              <table>
                <thead><tr><th style={{width:'25%'}}>Plan</th><th>Price</th><th>Members</th><th>MRR</th><th>Growth</th><th>Actions</th></tr></thead>
                <tbody>
                  {(data ?? []).map(p => (
                    <tr key={p.name}>
                      <td><span className={`bdg ${p.cls}`}>{p.name}</span></td>
                      <td>{p.price}</td>
                      <td style={{ fontWeight: 600 }}>{p.users}</td>
                      <td style={{ fontWeight: 600, color: p.color }}>{p.mrr}</td>
                      <td style={{ color: '#16A34A', fontWeight: 500 }}>{p.growth}</td>
                      <td><button className="bot btn-sm">View members</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  )
}
