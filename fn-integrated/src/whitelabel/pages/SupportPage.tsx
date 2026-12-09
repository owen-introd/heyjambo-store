// src/whitelabel/pages/SupportPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, Skeleton, Toast } from '@/pods/ui'
import { useWLTickets } from '@/whitelabel/hooks'
import { WL_TICKETS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'
import { useToast } from '@/admin/hooks'

export default function SupportPage() {
  const live = useWLTickets()
  const { data, loading, resolve } = withMockFallback(live, WL_TICKETS) as any
  const { toast, msg, visible } = useToast()

  const PRI_CLS: Record<string, string> = { Urgent:'red', Medium:'go', Low:'gray' }
  const STA_CLS: Record<string, string> = { 'In progress':'go', 'Awaiting partner':'pu', Resolved:'green', Open:'blue' }

  return (
    <>
      <AdminTopbar title="Support Tickets" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Support Tickets</div><div className="ps">Partner-raised issues and escalations</div></div>
          <button className="bpr">+ New Ticket</button>
        </div>
        <StatGrid cols={4}>
          <StatCard label="Open Tickets"       value="5"    change="2 urgent"               color="re" changeCls="neg" />
          <StatCard label="Avg Response Time"  value="3.2h" change="↓ vs 5.1h last mo"      color="go" />
          <StatCard label="Resolved (30d)"     value="18"   change="↑ 6 vs prev period"     color="gr" />
          <StatCard label="CSAT Score"         value="4.7/5" change="↑ 0.2"                  color="pu" />
        </StatGrid>
        {loading ? <Skeleton rows={5} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr><th style={{width:'10%'}}>Ticket</th><th style={{width:'20%'}}>Partner</th><th style={{width:'32%'}}>Issue</th><th style={{width:'12%'}}>Priority</th><th style={{width:'12%'}}>Opened</th><th style={{width:'14%'}}>Status</th></tr>
              </thead>
              <tbody>
                {(data ?? []).map((t: any) => (
                  <tr key={t.id}>
                    <td style={{ fontFamily:'monospace', fontWeight:700, color:'var(--pu)' }}>{t.id}</td>
                    <td style={{ fontWeight:500 }}>{t.partnerName}</td>
                    <td style={{ fontSize:11 }}>{t.issue}</td>
                    <td><span className={`bdg ${PRI_CLS[t.priority] ?? 'gray'}`}>{t.priority}</span></td>
                    <td style={{ color:'var(--mu)' }}>{t.openedDate}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <span className={`bdg ${STA_CLS[t.status] ?? 'gray'}`}>{t.status}</span>
                        {t.status !== 'Resolved' && (
                          <button className="bot btn-sm" onClick={async () => { await resolve?.(t.id); toast(`Ticket ${t.id} resolved`); }}>✓</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
