// src/admin/pages/DashboardPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, TwoCol, ProgBar, EmptyState, Skeleton } from '@/pods/ui'
import { useAdminDashboard } from '@/admin/hooks'
import { REVENUE_MIX, CHANNEL_CARDS } from '@/admin/pages/_data'

const CHANNEL_CLS: Record<string, string> = {
  Platform: 'sp sp-fn', Template: 'sp sp-tm', Playbook: 'sp sp-pl', Uniform: 'sp sp-ap',
}
const STATUS_CLS: Record<string, string> = {
  Active: 'green', Complete: 'green', Shipped: 'green', Processing: 'go',
}

export default function DashboardPage() {
  const { stats, orders, activity } = useAdminDashboard()

  return (
    <>
      <AdminTopbar title="Dashboard" />
      <div className="fn-page">

        <StatGrid cols={5}>
          {stats.loading
            ? Array.from({length:5}).map((_,i)=><div key={i} className="sc pu"><Skeleton rows={1}/></div>)
            : [
                { label:'Platform MRR', value:'$18,317', change:'↑ 22% this month', color:'pu' },
                { label:'Template Sales', value:'$2,870', change:'↑ 18%', color:'go' },
                { label:'Playbook Sales', value:'$1,640', change:'↑ 31%', color:'te' },
                { label:'Uniform Sales', value:'$3,210', change:'↑ 44% — hottest', color:'co' },
                { label:'Total Revenue', value:'$26,037', change:'↑ 26% this month', color:'dk' },
              ].map(s => <StatCard key={s.label} {...s} />)
          }
        </StatGrid>

        <div className="chs">
          {CHANNEL_CARDS.map(c => (
            <div key={c.label} className={`chc ${c.cls}`}>
              <div className="chl">{c.label}</div>
              <div className="chv" style={{ color: c.color }}>{c.value}</div>
              <div className="chs2">{c.sub}</div>
            </div>
          ))}
        </div>

        <TwoCol>
          <div className="cc">
            <div className="stl" style={{ marginBottom: 14 }}>Revenue by channel — 7 days</div>
            <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 80 }}>
              {[[50,26,14,20],[60,22,18,28],[40,30,22,18],[76,38,32,44],[56,28,20,30],[66,34,26,36],[44,18,14,22]].map((cols, i) => (
                <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', gap:2, alignItems:'center', justifyContent:'flex-end', height:'100%' }}>
                  <div className={`bar${i===3?' hi':''}`} style={{ width:'100%', height:`${cols[0]}%` }} />
                  <div className={`bar go-b${i===3?' hi':''}`} style={{ width:'100%', height:`${cols[1]}%` }} />
                  <div className={`bar te-b${i===3?' hi':''}`} style={{ width:'100%', height:`${cols[2]}%` }} />
                  <div className={`bar co-b${i===3?' hi':''}`} style={{ width:'100%', height:`${cols[3]}%` }} />
                </div>
              ))}
            </div>
            <div className="bls">{['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=><span key={d}>{d}</span>)}</div>
          </div>

          <div className="cc">
            <div className="stl" style={{ marginBottom: 14 }}>Revenue mix</div>
            {REVENUE_MIX.map(r => (
              <div key={r.label}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, marginBottom:3 }}>
                  <span style={{ color:'var(--mu)' }}>{r.label}</span>
                  <span style={{ fontWeight:600, color:r.color }}>{r.pct}% · {r.value}</span>
                </div>
                <ProgBar pct={r.pct} cls={r.cls} />
                <div style={{ marginBottom: 9 }} />
              </div>
            ))}
          </div>
        </TwoCol>

        <TwoCol>
          <div className="tc" style={{ marginBottom: 0 }}>
            <div style={{ padding:'14px 16px', borderBottom:'1px solid var(--bd)' }}>
              <span className="stl">Recent Orders</span>
            </div>
            {orders.loading
              ? <div style={{padding:16}}><Skeleton rows={5}/></div>
              : (
                <table>
                  <thead><tr><th>Customer</th><th>Product</th><th>Channel</th><th>Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    {(orders.data ?? []).map((o: any) => (
                      <tr key={o.id}>
                        <td>{o.customer}</td>
                        <td>{o.product}</td>
                        <td><span className={CHANNEL_CLS[o.channel]||'sp sp-fn'}>{o.channel}</span></td>
                        <td style={{fontWeight:600}}>{o.amount}</td>
                        <td><span className={`bdg ${STATUS_CLS[o.status]||'gray'}`}>{o.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            }
          </div>

          <div className="cc">
            <div className="stl" style={{ marginBottom: 12 }}>Live activity</div>
            {activity.loading
              ? <Skeleton rows={4}/>
              : (activity.data ?? []).length === 0
                ? <EmptyState message="No recent activity" />
                : (activity.data ?? []).map((a: any, i: number) => (
                    <div key={i} style={{ display:'flex', gap:10, padding:'10px 0', borderBottom: i < (activity.data?.length??0)-1 ? '1px solid rgba(108,63,197,.06)' : 'none' }}>
                      <div style={{ width:26, height:26, borderRadius:'50%', background:a.color, flexShrink:0, marginTop:1 }} />
                      <div>
                        <div style={{ fontSize:12, color:'var(--tx)', marginBottom:2 }}>{a.text}</div>
                        <div style={{ fontSize:10, color:'var(--mu)' }}>{a.time}</div>
                      </div>
                    </div>
                  ))
            }
          </div>
        </TwoCol>

      </div>
    </>
  )
}
