// src/admin/pages/RevenuePage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, ProgBar, TwoCol, ChannelPill, StatusBadge, Skeleton } from '@/pods/ui'
import { useAdminRevenue, useAdminOrders } from '@/admin/hooks'
import { REVENUE_MIX, ALL_ORDERS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

export default function RevenuePage() {
  const liveRevenue = useAdminRevenue()
  const liveOrders  = useAdminOrders()
  const { loading: rLoading } = withMockFallback(liveRevenue, {})
  const { data: orders, loading: oLoading } = withMockFallback(liveOrders, ALL_ORDERS)

  return (
    <>
      <AdminTopbar title="Revenue" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Revenue</div><div className="ps">All 5 channels — March 2026</div></div>
          <button className="bot">Export CSV</button>
        </div>
        <StatGrid cols={5}>
          <StatCard label="Platform MRR" value="$18,317" change="↑ 22%" color="pu" />
          <StatCard label="Templates"    value="$2,870"  change="↑ 18%" color="go" />
          <StatCard label="Playbooks"    value="$1,640"  change="↑ 31%" color="te" />
          <StatCard label="Uniform"      value="$3,210"  change="↑ 44%" color="co" />
          <StatCard label="Total"        value="$26,037" change="↑ 26%" color="dk" />
        </StatGrid>
        <TwoCol>
          <div className="cc">
            <div className="stl" style={{ marginBottom: 14 }}>Revenue mix</div>
            {REVENUE_MIX.map(r => (
              <div key={r.label}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, marginBottom:3 }}>
                  <span style={{ color:'var(--mu)' }}>{r.label}</span>
                  <span style={{ fontWeight:600, color:r.color }}>{r.pct}% · {r.value}</span>
                </div>
                <ProgBar pct={r.pct} cls={r.cls} />
                <div style={{ marginBottom:9 }} />
              </div>
            ))}
          </div>
          <div className="cc">
            <div className="stl" style={{ marginBottom: 14 }}>7-day trend</div>
            <div className="mbar">
              {[62,74,58,92,70,82,56].map((h,i) => (
                <div key={i} className={`bar${i===3?' hi':''}`} style={{ height:`${h}%` }} />
              ))}
            </div>
            <div className="bls">{['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=><span key={d}>{d}</span>)}</div>
          </div>
        </TwoCol>
        {oLoading ? <Skeleton rows={6} /> : (
          <div className="tc">
            <div style={{ padding:'12px 14px', borderBottom:'1px solid var(--bd)' }}>
              <span className="stl">All transactions</span>
            </div>
            <table>
              <thead>
                <tr><th>Order #</th><th>Customer</th><th>Product</th><th>Channel</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {(orders ?? []).map(o => (
                  <tr key={o.id}>
                    <td style={{ color:'var(--pu)', fontWeight:600 }}>{o.id}</td>
                    <td>{o.customer}</td>
                    <td>{o.product}</td>
                    <td><ChannelPill channel={o.channel} /></td>
                    <td style={{ fontWeight:600 }}>{o.amount}</td>
                    <td><StatusBadge status={o.status} /></td>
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
