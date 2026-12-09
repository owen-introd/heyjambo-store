// src/whitelabel/pages/MembersPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, ProgBar, Skeleton } from '@/pods/ui'
import { useWLMembers } from '@/whitelabel/hooks'
import { WL_MEMBERS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

const PLAN_CLS = { starter:'pu', growth:'go', enterprise:'dark', custom:'teal' } as const

export default function MembersPage() {
  const live = useWLMembers()
  const { data, loading } = withMockFallback(live, WL_MEMBERS)

  return (
    <>
      <AdminTopbar title="Partner Members" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Partner Members</div><div className="ps">3,841 end-users across all partner platforms</div></div>
          <button className="bot">Export ▾</button>
        </div>
        <StatGrid cols={4}>
          <StatCard label="Total Members"     value="3,841"         change="↑ 284 this month"    color="pu" />
          <StatCard label="Avg per Partner"   value="274"           change="↑ 18%"               color="go" />
          <StatCard label="Active This Week"  value="1,920"         change="50% engagement"       color="gr" />
          <StatCard label="Largest Partner"   value="VentureLeague" change="847 members"          color="bl" />
        </StatGrid>
        {loading ? <Skeleton rows={5} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr>
                  <th style={{width:'28%'}}>Partner</th><th style={{width:'14%'}}>Plan</th>
                  <th style={{width:'14%'}}>Members</th><th style={{width:'16%'}}>Active (7d)</th>
                  <th style={{width:'12%'}}>Growth</th><th style={{width:'16%'}}>Seat limit</th>
                </tr>
              </thead>
              <tbody>
                {(data ?? []).map((m: any) => (
                  <tr key={m.partnerId}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                        <div style={{ width:26, height:26, borderRadius:'50%', background:m.partnerColor, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:'#fff', flexShrink:0 }}>{m.partnerInitials}</div>
                        <span style={{ fontSize:12, fontWeight:500 }}>{m.partnerName}</span>
                      </div>
                    </td>
                    <td><span className={`bdg ${PLAN_CLS[m.plan as keyof typeof PLAN_CLS] ?? 'gray'}`}>{m.plan}</span></td>
                    <td style={{ fontWeight:600 }}>{m.members.toLocaleString()}</td>
                    <td>{m.activeWeekly} ({m.activeWeeklyPct}%)</td>
                    <td style={{ color:'#16A34A', fontWeight:500 }}>+{m.growthThisMonth} this mo</td>
                    <td>
                      {m.seatLimit === null
                        ? <span className="bdg gray">Unlimited</span>
                        : (
                          <div>
                            <span style={{ fontSize:11 }}>{m.seatLimit} seats</span>
                            <ProgBar pct={Math.round(m.members / m.seatLimit * 100)} cls={m.members / m.seatLimit > 0.9 ? 're' : 'go'} />
                          </div>
                        )
                      }
                    </td>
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
