// src/whitelabel/pages/CommissionsPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, Tabs, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

const TABS = [
  { id: 'earned',   label: 'Earned'          },
  { id: 'history',  label: 'Payment history'  },
  { id: 'schedule', label: 'Rate schedule'    },
]

const EARNED = [
  { partner:'VentureLeague',    initials:'VL', color:'#0F7B6C', event:'Member upgrade to Portfolio', qty:4,  rate:'$12.50/upgrade', earned:50.00,  period:'Mar 2026' },
  { partner:'VentureLeague',    initials:'VL', color:'#0F7B6C', event:'Template purchases by members',qty:24, rate:'$1.00/purchase', earned:24.00,  period:'Mar 2026' },
  { partner:'FounderHub',       initials:'FH', color:'#1E5FAD', event:'Member upgrade to Funded',    qty:8,  rate:'$5.00/upgrade',  earned:40.00,  period:'Mar 2026' },
  { partner:'FounderHub',       initials:'FH', color:'#1E5FAD', event:'Playbook purchases',          qty:11, rate:'$3.00/purchase', earned:33.00,  period:'Mar 2026' },
  { partner:'StartupLaunchpad', initials:'SL', color:'#7C3AED', event:'Member upgrade to Funded',    qty:5,  rate:'$5.00/upgrade',  earned:25.00,  period:'Mar 2026' },
  { partner:'GrantFinders Pro', initials:'GF', color:'#B45309', event:'Template purchases',          qty:18, rate:'$1.00/purchase', earned:18.00,  period:'Mar 2026' },
]

const HISTORY = [
  { period:'Feb 2026', partner:'VentureLeague',    amount:142.00, paid:'Mar 01', status:'Paid'    },
  { period:'Feb 2026', partner:'FounderHub',        amount:98.00,  paid:'Mar 01', status:'Paid'    },
  { period:'Feb 2026', partner:'StartupLaunchpad',  amount:61.00,  paid:'Mar 01', status:'Paid'    },
  { period:'Jan 2026', partner:'VentureLeague',     amount:118.00, paid:'Feb 01', status:'Paid'    },
  { period:'Jan 2026', partner:'FounderHub',        amount:74.00,  paid:'Feb 01', status:'Paid'    },
  { period:'Mar 2026', partner:'GrantFinders Pro',  amount:18.00,  paid:null,     status:'Pending' },
]

const RATE_SCHEDULE = [
  { event:'Member upgrades Nest → Funded',      rate:'$5.00 per upgrade',   notes:'Triggered on first payment of new plan'  },
  { event:'Member upgrades Funded → Portfolio', rate:'$12.50 per upgrade',  notes:'Triggered on first payment of new plan'  },
  { event:'Template purchase by member',        rate:'$1.00 per purchase',  notes:'Singles and bundles both count'          },
  { event:'Playbook purchase by member',        rate:'$3.00 per purchase',  notes:'Individual and bundles both count'       },
  { event:'Member refers another member',       rate:'$10.00 per referral', notes:'Requires affiliate link from partner'    },
  { event:'Annual plan conversion',             rate:'$25.00 flat',         notes:'When member converts monthly → annual'   },
]

const partnerGroups = EARNED.reduce((acc, e) => {
  if (!acc[e.partner]) acc[e.partner] = { initials:e.initials, color:e.color, events:[], total:0 }
  acc[e.partner].events.push(e)
  acc[e.partner].total += e.earned
  return acc
}, {} as Record<string,{initials:string;color:string;events:typeof EARNED;total:number}>)

export default function CommissionsPage() {
  const [tab, setTab] = useState('earned')
  const { toast, msg, visible } = useToast()

  const totalEarned = EARNED.reduce((s,e) => s + e.earned, 0)
  const totalPending = HISTORY.filter(h => h.status === 'Pending').reduce((s,h) => s + h.amount, 0)

  return (
    <>
      <AdminTopbar title="Commission Tracker" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Commission / Revenue Share Tracker</div><div className="ps">Partner earnings from member upgrades, template & playbook purchases</div></div>
          <button className="bpr" onClick={() => toast('Processing pending payouts...')}>Pay pending</button>
        </div>

        <StatGrid cols={4}>
          <StatCard label="Earned this month"   value={`$${totalEarned.toFixed(2)}`}   change="From 6 partners"           color="go" />
          <StatCard label="Pending payout"      value={`$${totalPending.toFixed(2)}`}  change="Processing Apr 1"          color="pu" />
          <StatCard label="Total paid (all time)" value="$493.00"                       change="Since programme launched"  color="gr" />
          <StatCard label="Active earners"       value="4"                              change="Partners with commissions" color="bl" />
        </StatGrid>

        <Tabs tabs={TABS} active={tab} onChange={setTab} />

        {/* ── Earned ── */}
        {tab === 'earned' && (
          <>
            {Object.entries(partnerGroups).map(([name, g]) => (
              <div className="ss" key={name}>
                <div className="ssh" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:28, height:28, borderRadius:8, background:g.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:'#fff' }}>{g.initials}</div>
                    <h3>{name}</h3>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <span style={{ fontFamily:'var(--pp)', fontSize:15, fontWeight:700, color:'var(--go)' }}>${g.total.toFixed(2)}</span>
                    <span className="bdg go">Mar 2026</span>
                  </div>
                </div>
                <div className="ssb" style={{ padding:0 }}>
                  <table style={{ width:'100%', borderCollapse:'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign:'left', padding:'10px 14px', fontSize:10, fontWeight:600, color:'var(--mu)', textTransform:'uppercase', letterSpacing:'.06em', background:'#FAFAF9', borderBottom:'1px solid var(--bd)' }}>Event</th>
                        <th style={{ textAlign:'left', padding:'10px 14px', fontSize:10, fontWeight:600, color:'var(--mu)', textTransform:'uppercase', letterSpacing:'.06em', background:'#FAFAF9', borderBottom:'1px solid var(--bd)' }}>Qty</th>
                        <th style={{ textAlign:'left', padding:'10px 14px', fontSize:10, fontWeight:600, color:'var(--mu)', textTransform:'uppercase', letterSpacing:'.06em', background:'#FAFAF9', borderBottom:'1px solid var(--bd)' }}>Rate</th>
                        <th style={{ textAlign:'right', padding:'10px 14px', fontSize:10, fontWeight:600, color:'var(--mu)', textTransform:'uppercase', letterSpacing:'.06em', background:'#FAFAF9', borderBottom:'1px solid var(--bd)' }}>Earned</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.events.map((e,i) => (
                        <tr key={i}>
                          <td style={{ padding:'11px 14px', fontSize:12, borderBottom:'1px solid rgba(108,63,197,.06)' }}>{e.event}</td>
                          <td style={{ padding:'11px 14px', fontSize:12, fontWeight:600, borderBottom:'1px solid rgba(108,63,197,.06)' }}>{e.qty}</td>
                          <td style={{ padding:'11px 14px', fontSize:12, color:'var(--mu)', borderBottom:'1px solid rgba(108,63,197,.06)' }}>{e.rate}</td>
                          <td style={{ padding:'11px 14px', fontSize:12, fontWeight:700, color:'var(--go)', textAlign:'right', borderBottom:'1px solid rgba(108,63,197,.06)' }}>${e.earned.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ── History ── */}
        {tab === 'history' && (
          <div className="tc">
            <table>
              <thead>
                <tr><th>Period</th><th>Partner</th><th>Amount</th><th>Paid date</th><th>Status</th></tr>
              </thead>
              <tbody>
                {HISTORY.map((h,i) => (
                  <tr key={i}>
                    <td style={{ color:'var(--mu)' }}>{h.period}</td>
                    <td style={{ fontWeight:500 }}>{h.partner}</td>
                    <td style={{ fontWeight:700, color:'var(--go)' }}>${h.amount.toFixed(2)}</td>
                    <td style={{ color:'var(--mu)' }}>{h.paid ?? '—'}</td>
                    <td><span className={`bdg ${h.status === 'Paid' ? 'green' : 'go'}`}>{h.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Rate schedule ── */}
        {tab === 'schedule' && (
          <div className="ss">
            <div className="ssh"><h3>Commission rate schedule</h3><p>What partners earn per qualifying event</p></div>
            <div className="ssb" style={{ padding:0 }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr>
                    {['Event','Rate','Notes'].map(h => (
                      <th key={h} style={{ textAlign:'left', padding:'10px 14px', fontSize:10, fontWeight:600, color:'var(--mu)', textTransform:'uppercase', letterSpacing:'.06em', background:'#FAFAF9', borderBottom:'1px solid var(--bd)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {RATE_SCHEDULE.map((r,i) => (
                    <tr key={i}>
                      <td style={{ padding:'12px 14px', fontSize:12, fontWeight:500, borderBottom:'1px solid rgba(108,63,197,.06)' }}>{r.event}</td>
                      <td style={{ padding:'12px 14px', fontSize:12, fontWeight:700, color:'var(--go)', borderBottom:'1px solid rgba(108,63,197,.06)' }}>{r.rate}</td>
                      <td style={{ padding:'12px 14px', fontSize:12, color:'var(--mu)', borderBottom:'1px solid rgba(108,63,197,.06)' }}>{r.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
