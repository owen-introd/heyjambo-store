// src/whitelabel/pages/RevenuePage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, FilterChips, StatusBadge, Skeleton } from '@/pods/ui'
import { useWLBilling } from '@/whitelabel/hooks'
import { WL_BILLING } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

const PLAN_CLS = { starter:'pu', growth:'go', enterprise:'dark', custom:'teal' } as const
const FILTERS = ['All','Starter','Growth','Enterprise','Custom','Overdue']

export default function RevenuePage() {
  const [filter, setFilter] = useState('All')
  const live = useWLBilling(filter === 'All' ? '' : filter.toLowerCase())
  const { data, loading } = withMockFallback(live, WL_BILLING)

  return (
    <>
      <AdminTopbar title="Revenue & Billing" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Revenue & Billing</div><div className="ps">Partner subscription billing and revenue tracking</div></div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="bot">Last 30 days ▾</button>
            <button className="bpr">Export CSV</button>
          </div>
        </div>
        <StatGrid cols={4}>
          <StatCard label="Partner MRR"       value="$24,180" change="↑ 19%"             color="pu" />
          <StatCard label="Avg per Partner"    value="$1,727"  change="↑ 8%"              color="go" />
          <StatCard label="Invoices Paid"      value="12/14"   change="2 outstanding"      color="gr" />
          <StatCard label="Churn Risk"         value="2"       change="Usage below 20%"    color="re" changeCls="neg" />
        </StatGrid>
        <div className="tc">
          <div style={{ padding:'14px 16px', borderBottom:'1px solid var(--bd)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span className="stl">Billing log</span>
            <FilterChips options={FILTERS} active={filter} onChange={setFilter} />
          </div>
          {loading ? <div style={{padding:16}}><Skeleton rows={5}/></div> : (
            <table>
              <thead>
                <tr><th style={{width:'28%'}}>Partner</th><th style={{width:'16%'}}>Plan</th><th style={{width:'14%'}}>Amount</th><th style={{width:'16%'}}>Billing date</th><th style={{width:'14%'}}>Members</th><th style={{width:'12%'}}>Status</th></tr>
              </thead>
              <tbody>
                {(data ?? []).map(r => (
                  <tr key={r.partnerId}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <div style={{ width:28, height:28, borderRadius:8, background:r.partnerColor, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:'#fff', flexShrink:0 }}>{r.partnerInitials}</div>
                        <span style={{ fontWeight:500, fontSize:12 }}>{r.partnerName}</span>
                      </div>
                    </td>
                    <td><span className={`bdg ${PLAN_CLS[r.plan]}`}>{r.plan}</span></td>
                    <td style={{ fontWeight:600 }}>${r.amount.toLocaleString()}</td>
                    <td style={{ color:'var(--mu)' }}>{r.billingDate}</td>
                    <td>{r.members.toLocaleString()}</td>
                    <td><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  )
}
