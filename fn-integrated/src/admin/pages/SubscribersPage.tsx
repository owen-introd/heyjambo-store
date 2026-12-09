// src/admin/pages/SubscribersPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatusBadge, Skeleton } from '@/pods/ui'
import { useAdminSubscribers } from '@/admin/hooks'
import { SUBSCRIBERS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

const PLAN_CLS: Record<string, string> = {
  Portfolio:'portfolio', Funded:'funded', 'The Nest':'nest',
  Uniform:'apparel', Playbook:'teal',
}

export default function SubscribersPage() {
  const live = useAdminSubscribers()
  const { data, loading } = withMockFallback(live, SUBSCRIBERS)
  return (
    <>
      <AdminTopbar title="Subscribers" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Subscribers</div><div className="ps">Customer.io sequences · all channels</div></div>
          <button className="bpr">+ New Sequence</button>
        </div>
        {loading ? <Skeleton rows={5} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr><th style={{width:'40%'}}>Sequence</th><th>Plan</th><th>Subscribers</th><th>Open Rate</th><th>Status</th></tr>
              </thead>
              <tbody>
                {(data ?? []).map(s => (
                  <tr key={s.name}>
                    <td style={{ fontWeight:500 }}>{s.name}</td>
                    <td><span className={`bdg ${PLAN_CLS[s.plan] ?? 'gray'}`}>{s.plan}</span></td>
                    <td>{s.count}</td>
                    <td style={{ fontWeight:600 }}>{s.openRate}</td>
                    <td><StatusBadge status={s.status} /></td>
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
