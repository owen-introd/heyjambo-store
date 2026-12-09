// src/whitelabel/pages/OverviewPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, TwoCol, ProgBar, Skeleton } from '@/pods/ui'
import { useWLOverview, useWLPartners } from '@/whitelabel/hooks'
import { WL_OVERVIEW_STATS, WL_ACTIVITY, WL_PARTNERS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

const PLAN_CLS = { starter:'pu', growth:'go', enterprise:'dark', custom:'teal' } as const

export default function OverviewPage() {
  const { stats: liveStats, activity: liveActivity } = useWLOverview()
  const livePartners = useWLPartners()
  const { data: partners } = withMockFallback(livePartners, WL_PARTNERS)

  const s = WL_OVERVIEW_STATS

  return (
    <>
      <AdminTopbar title="Whitelabel Partners" />
      <div className="fn-page">
        <StatGrid cols={5}>
          <StatCard label="Total Partners"         value={String(s.totalPartners)}         change="↑ 3 this month"       color="pu" />
          <StatCard label="Partner MRR"            value={`$${s.partnerMrr.toLocaleString()}`} change="↑ 19%"           color="go" />
          <StatCard label="Active Members"         value={s.activeMembers.toLocaleString()} change="across all partners"  color="gr" />
          <StatCard label="Avg Revenue / Partner"  value={`$${s.avgRevenuePerPartner.toLocaleString()}`} change="↑ 8%"  color="bl" />
          <StatCard label="Open Tickets"           value={String(s.openTickets)}           change={`${s.urgentTickets} urgent`} color="re" changeCls="neg" />
        </StatGrid>

        <TwoCol>
          <div className="cc">
            <div className="stl" style={{ marginBottom: 14 }}>Partner MRR growth</div>
            <div className="mbar">
              {[22,34,48,56,68,82,94].map((h,i) => (
                <div key={i} className={`bar${i >= 5 ? ' hi' : ''}`} style={{ height:`${h}%` }} />
              ))}
            </div>
            <div className="bls">{['Sep','Oct','Nov','Dec','Jan','Feb','Mar'].map(m=><span key={m}>{m}</span>)}</div>
            <div style={{ marginTop:14, paddingTop:12, borderTop:'1px solid var(--bd)', display:'flex', justifyContent:'space-between' }}>
              <span style={{ fontSize:12, color:'var(--mu)' }}>Total partner MRR</span>
              <span style={{ fontFamily:'var(--pp)', fontSize:15, fontWeight:700, color:'var(--pu)' }}>$24,180/mo</span>
            </div>
          </div>

          <div className="cc">
            <div className="stl" style={{ marginBottom: 14 }}>Revenue by plan tier</div>
            {[
              { label:'Enterprise ($999+/mo)', partners:5, rev:'$11,200', pct:46, cls:'' },
              { label:'Growth ($499/mo)',      partners:6, rev:'$8,980',  pct:37, cls:'go' },
              { label:'Starter ($199/mo)',     partners:3, rev:'$4,000',  pct:17, cls:'' },
            ].map(r => (
              <div key={r.label}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, marginBottom:3 }}>
                  <span style={{ color:'var(--mu)' }}>{r.label}</span>
                  <span style={{ fontWeight:600 }}>{r.partners} partners · {r.rev}</span>
                </div>
                <ProgBar pct={r.pct} cls={r.cls} />
                <div style={{ marginBottom:9 }} />
              </div>
            ))}
          </div>
        </TwoCol>

        <TwoCol>
          <div className="tc" style={{ marginBottom:0 }}>
            <div style={{ padding:'14px 16px', borderBottom:'1px solid var(--bd)' }}>
              <span className="stl">Top 5 partners by revenue</span>
            </div>
            <table>
              <thead><tr><th style={{width:'38%'}}>Partner</th><th>Plan</th><th>Members</th><th>MRR</th></tr></thead>
              <tbody>
                {(partners ?? []).filter(p => p.status === 'Active').slice(0,5).map(p => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <div style={{ width:32, height:32, borderRadius:8, background:p.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'#fff', flexShrink:0 }}>{p.initials}</div>
                        <div>
                          <div style={{ fontSize:12, fontWeight:600 }}>{p.name}</div>
                          <div style={{ fontSize:11, color:'var(--mu)' }}>{p.description}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className={`bdg ${PLAN_CLS[p.plan]}`}>{p.plan}</span></td>
                    <td>{p.members.toLocaleString()}</td>
                    <td style={{ fontWeight:600, color:'var(--pu)' }}>${p.mrr.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cc">
            <div className="stl" style={{ marginBottom:12 }}>Recent activity</div>
            {WL_ACTIVITY.map((a,i) => (
              <div key={i} style={{ display:'flex', gap:10, padding:'10px 0', borderBottom: i < WL_ACTIVITY.length-1 ? '1px solid rgba(108,63,197,.06)' : 'none' }}>
                <div style={{ width:26, height:26, borderRadius:'50%', background:a.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, flexShrink:0 }}>{a.icon}</div>
                <div>
                  <div style={{ fontSize:12, color:'var(--tx)', marginBottom:2 }}>{a.text}</div>
                  <div style={{ fontSize:10, color:'var(--mu)' }}>{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </TwoCol>
      </div>
    </>
  )
}
