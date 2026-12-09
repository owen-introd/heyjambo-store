// src/admin/pages/WaitlistPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, FilterChips, Tabs, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

const TABS = [
  { id: 'leads',   label: 'All Leads'    },
  { id: 'sources', label: 'By Source'    },
  { id: 'import',  label: 'Import / CSV' },
]

const SOURCE_COLORS: Record<string,string> = {
  'Product Hunt':'#DA552F', 'Twitter/X':'#000', SXSW:'#0F7B6C',
  Affiliate:'#C8A94A', Newsletter:'#6C3FC5', 'Direct':'#6B7280',
}

const LEADS = [
  { name:'Keisha M.',    email:'keisha@startupla.com',  source:'SXSW',         score:92, status:'Invited',    invited:'Mar 22', opened:true,  plan:'Funded'      },
  { name:'Rahul V.',     email:'rahul@techbuild.io',    source:'Product Hunt',  score:88, status:'Signed up',  invited:'Mar 20', opened:true,  plan:'Nest'        },
  { name:'Amara O.',     email:'amara@vcfunds.co',      source:'Twitter/X',     score:81, status:'Invited',    invited:'Mar 23', opened:false, plan:'Portfolio'   },
  { name:'Liam T.',      email:'liam@buildfast.dev',    source:'Affiliate',     score:76, status:'Waitlisted', invited:null,     opened:false, plan:null          },
  { name:'Priya D.',     email:'priya@founderclub.org', source:'Newsletter',    score:74, status:'Invited',    invited:'Mar 21', opened:true,  plan:'Nest'        },
  { name:'Carlos F.',    email:'carlos@launchco.mx',    source:'SXSW',         score:71, status:'Waitlisted', invited:null,     opened:false, plan:null          },
  { name:'Yemi A.',      email:'yemi@nairobistarts.ke', source:'Twitter/X',     score:68, status:'Bounced',    invited:'Mar 19', opened:false, plan:null          },
  { name:'Nina K.',      email:'nina@deeptech.eu',      source:'Direct',        score:65, status:'Waitlisted', invited:null,     opened:false, plan:null          },
  { name:'David L.',     email:'david@phrocket.com',    source:'Product Hunt',  score:61, status:'Invited',    invited:'Mar 24', opened:false, plan:null          },
  { name:'Fatima B.',    email:'fatima@founderwomen.co',source:'Newsletter',    score:58, status:'Waitlisted', invited:null,     opened:false, plan:null          },
]

const SOURCE_STATS = [
  { source:'SXSW',         leads:48, invited:31, converted:12, cvr:'25.0%', quality:'High'   },
  { source:'Product Hunt', leads:124,invited:89, converted:41, cvr:'33.1%', quality:'High'   },
  { source:'Twitter/X',    leads:89, invited:44, converted:18, cvr:'20.2%', quality:'Medium' },
  { source:'Affiliate',    leads:67, invited:38, converted:22, cvr:'32.8%', quality:'High'   },
  { source:'Newsletter',   leads:52, invited:28, converted:9,  cvr:'17.3%', quality:'Medium' },
  { source:'Direct',       leads:31, invited:14, converted:5,  cvr:'16.1%', quality:'Low'    },
]

const STA: Record<string,string> = { 'Signed up':'green', Invited:'pu', Waitlisted:'gray', Bounced:'red' }
const Q: Record<string,string>   = { High:'green', Medium:'go', Low:'gray' }
const FILTERS = ['All','Waitlisted','Invited','Signed up','Bounced','High score']

export default function WaitlistPage() {
  const [tab, setTab]         = useState('leads')
  const [filter, setFilter]   = useState('All')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const { toast, msg, visible } = useToast()

  const filtered = filter === 'All'         ? LEADS
    : filter === 'High score'               ? LEADS.filter(l => l.score >= 75)
    : LEADS.filter(l => l.status === filter)

  const toggleSelect = (i: number) => {
    setSelected(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n })
  }
  const selectAll = () => setSelected(new Set(filtered.map((_,i) => i)))

  const bulkInvite = () => {
    const count = selected.size || filtered.filter(l => l.status === 'Waitlisted').length
    toast(`Inviting ${count} leads via Customer.io...`)
    setSelected(new Set())
  }

  return (
    <>
      <AdminTopbar title="Waitlist & Leads" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Waitlist & Lead Capture</div><div className="ps">Source-tagged leads · invite flow · Customer.io connected</div></div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="bot" onClick={() => toast('Downloading leads CSV...')}>Export CSV</button>
            <button className="bpr" onClick={() => toast('Opening invite composer...')}>+ Invite leads</button>
          </div>
        </div>

        <StatGrid cols={5}>
          <StatCard label="Total Leads"       value="411"   change="↑ 84 this week"      color="pu" />
          <StatCard label="Waitlisted"        value="244"   change="Not yet invited"       color="go" />
          <StatCard label="Invited"           value="106"   change="Awaiting conversion"   color="bl" />
          <StatCard label="Converted"         value="107"   change="26.0% overall CVR"     color="gr" />
          <StatCard label="Bounced / Dead"    value="23"    change="Email delivery fail"   color="re" changeCls="neg" />
        </StatGrid>

        <Tabs tabs={TABS} active={tab} onChange={setTab} />

        {/* ── All Leads ── */}
        {tab === 'leads' && (
          <>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
              <FilterChips options={FILTERS} active={filter} onChange={f => { setFilter(f); setSelected(new Set()) }} />
              {selected.size > 0 && (
                <div style={{ display:'flex', gap:8, flexShrink:0 }}>
                  <span style={{ fontSize:12, color:'var(--mu)', alignSelf:'center' }}>{selected.size} selected</span>
                  <button className="bpr" style={{height:30,fontSize:11}} onClick={bulkInvite}>Invite selected</button>
                </div>
              )}
            </div>
            <div className="tc">
              <table>
                <thead>
                  <tr>
                    <th style={{width:'3%'}}><input type="checkbox" onChange={e => e.target.checked ? selectAll() : setSelected(new Set())} /></th>
                    <th style={{width:'22%'}}>Lead</th><th style={{width:'14%'}}>Source</th>
                    <th style={{width:'8%'}}>Score</th><th style={{width:'12%'}}>Status</th>
                    <th style={{width:'10%'}}>Invited</th><th style={{width:'8%'}}>Opened</th>
                    <th style={{width:'10%'}}>Plan intent</th><th style={{width:'13%'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l, i) => (
                    <tr key={l.email} style={{ background: selected.has(i) ? 'rgba(108,63,197,.04)' : undefined }}>
                      <td><input type="checkbox" checked={selected.has(i)} onChange={() => toggleSelect(i)} /></td>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                          <div style={{ width:28, height:28, borderRadius:'50%', background:'var(--pl)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'var(--pu)', flexShrink:0 }}>
                            {l.name.split(' ').map(w => w[0]).join('')}
                          </div>
                          <div>
                            <div style={{ fontSize:12, fontWeight:500 }}>{l.name}</div>
                            <div style={{ fontSize:11, color:'var(--mu)' }}>{l.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'2px 8px', borderRadius:12, fontSize:10, fontWeight:600, background: SOURCE_COLORS[l.source] + '18', color: SOURCE_COLORS[l.source] }}>
                          {l.source}
                        </span>
                      </td>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <span style={{ fontWeight:700, fontSize:13 }}>{l.score}</span>
                          <div style={{ width:32, height:4, borderRadius:2, background:'var(--bd)', overflow:'hidden' }}>
                            <div style={{ width:`${l.score}%`, height:'100%', background: l.score >= 80 ? '#22C55E' : l.score >= 65 ? '#F59E0B' : '#EF4444', borderRadius:2 }} />
                          </div>
                        </div>
                      </td>
                      <td><span className={`bdg ${STA[l.status] ?? 'gray'}`}>{l.status}</span></td>
                      <td style={{ color:'var(--mu)', fontSize:11 }}>{l.invited ?? '—'}</td>
                      <td>{l.opened ? <span className="bdg green">Yes</span> : <span className="bdg gray">No</span>}</td>
                      <td>{l.plan ? <span className="bdg pu">{l.plan}</span> : <span style={{color:'var(--mu)',fontSize:11}}>—</span>}</td>
                      <td>
                        <div style={{ display:'flex', gap:5 }}>
                          {l.status === 'Waitlisted' && (
                            <button className="bpr" style={{height:26,fontSize:10}} onClick={() => toast(`Inviting ${l.name}...`)}>Invite</button>
                          )}
                          <button className="bot" style={{height:26,fontSize:10}} onClick={() => toast(`Opening ${l.name} profile...`)}>View</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filtered.filter(l => l.status === 'Waitlisted').length > 0 && (
              <div style={{ display:'flex', gap:8, marginTop:4 }}>
                <button className="bpr" onClick={bulkInvite}>
                  Bulk invite all {filtered.filter(l => l.status === 'Waitlisted').length} waitlisted
                </button>
                <button className="bot" onClick={() => toast('Opening drip sequence selector...')}>Add to Customer.io drip</button>
              </div>
            )}
          </>
        )}

        {/* ── By Source ── */}
        {tab === 'sources' && (
          <div className="tc">
            <table>
              <thead>
                <tr><th>Source</th><th>Total leads</th><th>Invited</th><th>Converted</th><th>CVR</th><th>Quality</th></tr>
              </thead>
              <tbody>
                {SOURCE_STATS.map(s => (
                  <tr key={s.source}>
                    <td>
                      <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'2px 8px', borderRadius:12, fontSize:11, fontWeight:600, background: SOURCE_COLORS[s.source] + '18', color: SOURCE_COLORS[s.source] }}>
                        {s.source}
                      </span>
                    </td>
                    <td style={{ fontWeight:600 }}>{s.leads}</td>
                    <td>{s.invited}</td>
                    <td style={{ color:'#16A34A', fontWeight:600 }}>{s.converted}</td>
                    <td style={{ fontWeight:700, color: parseFloat(s.cvr) > 28 ? '#16A34A' : 'var(--tx)' }}>{s.cvr}</td>
                    <td><span className={`bdg ${Q[s.quality] ?? 'gray'}`}>{s.quality}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Import ── */}
        {tab === 'import' && (
          <div className="ss">
            <div className="ssh"><h3>Import leads from CSV</h3><p>Paste or upload — auto-detects email, name, source columns</p></div>
            <div className="ssb">
              <div className="fg" style={{ marginBottom:14 }}>
                <label>CSV format (name, email, source)</label>
                <textarea placeholder={'John Smith, john@example.com, SXSW\nJane Doe, jane@co.io, Product Hunt'} style={{ height:120, fontFamily:'monospace', fontSize:12 }} />
              </div>
              <div className="fr">
                <div className="fg">
                  <label>Default source (if column missing)</label>
                  <select><option>Manual import</option><option>SXSW</option><option>Product Hunt</option><option>Twitter/X</option><option>Newsletter</option></select>
                </div>
                <div className="fg">
                  <label>Auto-invite on import?</label>
                  <select><option>No — add to waitlist</option><option>Yes — send invite immediately</option></select>
                </div>
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button className="bpr" onClick={() => toast('Importing leads...')}>Import CSV</button>
                <button className="bot" onClick={() => toast('Downloading template...')}>Download template</button>
              </div>
            </div>
          </div>
        )}

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
