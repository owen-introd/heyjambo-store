// src/whitelabel/pages/ContractsPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

const CONTRACTS = [
  {
    partner:'VentureLeague',    initials:'VL', color:'#0F7B6C', plan:'enterprise',
    msa:{ signed:'Jun 15, 2024', expires:'Jun 14, 2026', status:'Active'     },
    sla:{ uptime:'99.9%',        responseTime:'4h critical', status:'Active'  },
    dpa:{ signed:'Jun 15, 2024', gdpr:true, ccpa:true,       status:'Active'  },
    seats:null, renewalNotice:'90 days',
    docs:['MSA_VentureLeague_2024.pdf','DPA_VentureLeague_2024.pdf','SLA_VentureLeague_2024.pdf'],
  },
  {
    partner:'FounderHub',       initials:'FH', color:'#1E5FAD', plan:'enterprise',
    msa:{ signed:'Aug 10, 2024', expires:'Aug 09, 2026', status:'Active'      },
    sla:{ uptime:'99.9%',        responseTime:'4h critical', status:'Active'  },
    dpa:{ signed:'Aug 10, 2024', gdpr:true, ccpa:false,      status:'Active'  },
    seats:null, renewalNotice:'90 days',
    docs:['MSA_FounderHub_2024.pdf','DPA_FounderHub_2024.pdf'],
  },
  {
    partner:'StartupLaunchpad', initials:'SL', color:'#7C3AED', plan:'growth',
    msa:{ signed:'Sep 22, 2024', expires:'Sep 21, 2025', status:'Expiring'    },
    sla:{ uptime:'99.5%',        responseTime:'8h critical', status:'Active'  },
    dpa:{ signed:'Sep 22, 2024', gdpr:false, ccpa:true,      status:'Active'  },
    seats:500, renewalNotice:'30 days',
    docs:['MSA_StartupLaunchpad_2024.pdf'],
  },
  {
    partner:'GrantFinders Pro', initials:'GF', color:'#B45309', plan:'growth',
    msa:{ signed:'Oct 05, 2024', expires:'Oct 04, 2025', status:'Active'      },
    sla:{ uptime:'99.5%',        responseTime:'8h critical', status:'Active'  },
    dpa:{ signed:null,           gdpr:false, ccpa:false,      status:'Missing' },
    seats:500, renewalNotice:'30 days',
    docs:['MSA_GrantFinders_2024.pdf'],
  },
]

const STA: Record<string,string> = { Active:'green', Expiring:'go', Missing:'red', Expired:'gray' }

export default function ContractsPage() {
  const [expanded, setExpanded] = useState<string | null>('VentureLeague')
  const { toast, msg, visible } = useToast()

  const expiringSoon = CONTRACTS.filter(c => c.msa.status === 'Expiring').length
  const missingDpa   = CONTRACTS.filter(c => c.dpa.status === 'Missing').length

  return (
    <>
      <AdminTopbar title="Contracts & Legal" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Contracts & Legal</div><div className="ps">MSA · SLA · DPA · signed document archive · key dates</div></div>
          <button className="bpr" onClick={() => toast('Opening contract generator...')}>+ New contract</button>
        </div>

        <StatGrid cols={4}>
          <StatCard label="Active contracts"  value="4"              change="All partners covered"        color="gr" />
          <StatCard label="Expiring (90d)"    value={String(expiringSoon)} change="Renewal action needed" color="go" changeCls={expiringSoon > 0 ? 'neg' : ''} />
          <StatCard label="Missing DPA"       value={String(missingDpa)}   change="GDPR/CCPA gap"         color="re" changeCls={missingDpa > 0 ? 'neg' : ''} />
          <StatCard label="Amendments open"   value="0"              change="All contracts clean"         color="pu" />
        </StatGrid>

        {CONTRACTS.map(c => {
          const isOpen = expanded === c.partner
          return (
            <div className="ss" key={c.partner} style={{ marginBottom:14 }}>
              {/* Header row */}
              <div
                className="ssh"
                style={{ display:'flex', alignItems:'center', justifyContent:'space-between', cursor:'pointer' }}
                onClick={() => setExpanded(isOpen ? null : c.partner)}
              >
                <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <div style={{ width:32, height:32, borderRadius:8, background:c.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'#fff' }}>{c.initials}</div>
                  <div>
                    <h3>{c.partner}</h3>
                    <p style={{ fontSize:11, color:'var(--mu)', marginTop:2 }}>
                      {c.plan} · MSA expires {c.msa.expires} · {c.renewalNotice} notice
                    </p>
                  </div>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <span className={`bdg ${STA[c.msa.status]}`}>{c.msa.status}</span>
                  {c.dpa.status === 'Missing' && <span className="bdg red">DPA missing</span>}
                  <span style={{ fontSize:16, color:'var(--mu)', userSelect:'none' }}>{isOpen ? '▲' : '▼'}</span>
                </div>
              </div>

              {isOpen && (
                <div className="ssb">
                  {/* Three columns: MSA / SLA / DPA */}
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, marginBottom:18 }}>
                    {/* MSA */}
                    <div style={{ padding:'14px 16px', border:'1px solid var(--bd)', borderRadius:10, borderTop:`3px solid var(--pu)` }}>
                      <div style={{ fontSize:11, fontWeight:700, color:'var(--pu)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:10 }}>Master Service Agreement</div>
                      {[['Signed', c.msa.signed],['Expires', c.msa.expires],['Status', null]].map(([l,v]) => (
                        <div key={l} style={{ display:'flex', justifyContent:'space-between', fontSize:12, padding:'5px 0', borderBottom:'1px solid rgba(108,63,197,.06)' }}>
                          <span style={{ color:'var(--mu)' }}>{l}</span>
                          {v ? <span style={{ fontWeight:500 }}>{v}</span> : <span className={`bdg ${STA[c.msa.status]}`}>{c.msa.status}</span>}
                        </div>
                      ))}
                    </div>

                    {/* SLA */}
                    <div style={{ padding:'14px 16px', border:'1px solid var(--bd)', borderRadius:10, borderTop:'3px solid var(--go)' }}>
                      <div style={{ fontSize:11, fontWeight:700, color:'var(--go)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:10 }}>Service Level Agreement</div>
                      {[['Uptime SLA', c.sla.uptime],['Response time', c.sla.responseTime],['Status', null]].map(([l,v]) => (
                        <div key={l} style={{ display:'flex', justifyContent:'space-between', fontSize:12, padding:'5px 0', borderBottom:'1px solid rgba(108,63,197,.06)' }}>
                          <span style={{ color:'var(--mu)' }}>{l}</span>
                          {v ? <span style={{ fontWeight:500 }}>{v}</span> : <span className={`bdg ${STA[c.sla.status]}`}>{c.sla.status}</span>}
                        </div>
                      ))}
                    </div>

                    {/* DPA */}
                    <div style={{ padding:'14px 16px', border:`1px solid ${c.dpa.status === 'Missing' ? '#FEE2E2' : 'var(--bd)'}`, borderRadius:10, borderTop:`3px solid ${c.dpa.status === 'Missing' ? '#EF4444' : 'var(--te)'}` }}>
                      <div style={{ fontSize:11, fontWeight:700, color: c.dpa.status === 'Missing' ? '#991B1B' : 'var(--te)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:10 }}>Data Processing Agreement</div>
                      {[['Signed', c.dpa.signed ?? 'Not signed'],['GDPR compliant', c.dpa.gdpr ? 'Yes' : 'No'],['CCPA compliant', c.dpa.ccpa ? 'Yes' : 'No']].map(([l,v]) => (
                        <div key={l} style={{ display:'flex', justifyContent:'space-between', fontSize:12, padding:'5px 0', borderBottom:'1px solid rgba(108,63,197,.06)' }}>
                          <span style={{ color:'var(--mu)' }}>{l}</span>
                          <span style={{ fontWeight:500, color: v === 'No' || v === 'Not signed' ? '#DC2626' : 'var(--tx)' }}>{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Docs */}
                  <div>
                    <div style={{ fontSize:11, fontWeight:600, color:'var(--mu)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:8 }}>Signed documents</div>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                      {c.docs.map(d => (
                        <button key={d} className="bot" style={{ height:30, fontSize:11 }} onClick={() => toast(`Downloading ${d}...`)}>
                          📄 {d}
                        </button>
                      ))}
                      {c.dpa.status === 'Missing' && (
                        <button className="bpr" style={{ height:30, fontSize:11 }} onClick={() => toast(`Sending DPA request to ${c.partner}...`)}>
                          Request DPA signature
                        </button>
                      )}
                      {c.msa.status === 'Expiring' && (
                        <button className="bpr" style={{ height:30, fontSize:11 }} onClick={() => toast(`Starting renewal for ${c.partner}...`)}>
                          Start renewal
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
