// src/admin/pages/PromoCodesPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, FilterChips, StatusBadge, Tabs, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

const TABS = [
  { id: 'codes',    label: 'All Codes'     },
  { id: 'generate', label: 'Bulk Generate' },
  { id: 'ab',       label: 'A/B Tests'     },
]

const CODES = [
  { code:'LAUNCH50',   type:'% off',   value:'50%', uses:84,  limit:100,  affiliate:null,        expires:'Apr 01', status:'Active',   clicks:312, cvr:'26.9%' },
  { code:'NESTWELCOME',type:'Flat',    value:'$10', uses:203, limit:null, affiliate:null,        expires:'None',   status:'Active',   clicks:840, cvr:'24.2%' },
  { code:'FUNDED30',   type:'% off',   value:'30%', uses:37,  limit:50,   affiliate:null,        expires:'May 01', status:'Near cap', clicks:148, cvr:'25.0%' },
  { code:'REF-SARAH04',type:'% off',   value:'15%', uses:32,  limit:null, affiliate:'Sarah K.',  expires:'None',   status:'Active',   clicks:840, cvr:'3.8%'  },
  { code:'WEARFN',     type:'% off',   value:'20%', uses:41,  limit:null, affiliate:null,        expires:'None',   status:'Active',   clicks:204, cvr:'20.1%' },
  { code:'PBLAUNCH',   type:'% off',   value:'25%', uses:19,  limit:40,   affiliate:null,        expires:'Apr 15', status:'Active',   clicks:76,  cvr:'25.0%' },
  { code:'SXSW2026',   type:'% off',   value:'40%', uses:0,   limit:200,  affiliate:null,        expires:'Apr 10', status:'Unused',   clicks:0,   cvr:'—'     },
  { code:'EARLY2024',  type:'% off',   value:'30%', uses:119, limit:100,  affiliate:null,        expires:'Expired',status:'Expired',  clicks:480, cvr:'24.8%' },
]

const AB_TESTS = [
  { name:'Nest Welcome split',  codeA:'NEST20',  codeB:'NEST30',  usesA:48, usesB:41, cvrA:'22%', cvrB:'28%', status:'Running',  winner:null     },
  { name:'Playbook launch',     codeA:'PBLAUNCH',codeB:'PB20OFF', usesA:19, usesB:31, cvrA:'25%', cvrB:'31%', status:'Complete', winner:'PB20OFF' },
]

const STA: Record<string,string> = { Active:'green', 'Near cap':'go', Expired:'gray', Unused:'blue' }
const FILTERS = ['All','Active','Near cap','Affiliate-linked','Expired']

export default function PromoCodesPage() {
  const [tab, setTab]         = useState('codes')
  const [filter, setFilter]   = useState('All')
  const [prefix, setPrefix]   = useState('EVENT')
  const [count, setCount]     = useState('50')
  const [discount, setDiscount] = useState('30')
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState<string[]>([])
  const { toast, msg, visible } = useToast()

  const filtered = filter === 'All' ? CODES
    : filter === 'Active'           ? CODES.filter(c => c.status === 'Active')
    : filter === 'Near cap'         ? CODES.filter(c => c.status === 'Near cap')
    : filter === 'Affiliate-linked' ? CODES.filter(c => c.affiliate)
    : CODES.filter(c => c.status === 'Expired')

  const bulkGenerate = async () => {
    setGenerating(true)
    await new Promise(r => setTimeout(r, 900))
    const codes = Array.from({ length: Math.min(parseInt(count) || 10, 20) }, (_, i) =>
      `${prefix}-${Math.random().toString(36).slice(2,6).toUpperCase()}-${String(i+1).padStart(3,'0')}`
    )
    setGenerated(codes)
    setGenerating(false)
    toast(`Generated ${codes.length} unique codes`)
  }

  return (
    <>
      <AdminTopbar title="Promo Codes" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Promo Codes</div><div className="ps">Bulk generation · affiliate-linked · A/B testing · expiry timers</div></div>
          <button className="bpr" onClick={() => { setTab('generate'); }}>+ Bulk Generate</button>
        </div>

        <StatGrid cols={4}>
          <StatCard label="Active Codes"      value="6"      change="2 expiring soon"      color="pu" />
          <StatCard label="Total Uses"         value="535"    change="↑ 84 this week"       color="go" />
          <StatCard label="Revenue Attributed" value="$4,820" change="from tracked codes"   color="gr" />
          <StatCard label="Avg Conversion"     value="24.6%"  change="↑ 2.1% vs last mo"   color="bl" />
        </StatGrid>

        <Tabs tabs={TABS} active={tab} onChange={setTab} />

        {/* ── All Codes ── */}
        {tab === 'codes' && (
          <>
            <FilterChips options={FILTERS} active={filter} onChange={setFilter} />
            <div className="tc">
              <table>
                <thead>
                  <tr>
                    <th style={{width:'14%'}}>Code</th><th style={{width:'10%'}}>Type</th>
                    <th style={{width:'8%'}}>Value</th><th style={{width:'12%'}}>Affiliate</th>
                    <th style={{width:'10%'}}>Uses / Limit</th><th style={{width:'8%'}}>Clicks</th>
                    <th style={{width:'8%'}}>CVR</th><th style={{width:'12%'}}>Expires</th>
                    <th style={{width:'10%'}}>Status</th><th style={{width:'8%'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => {
                    const nearCap = c.limit && c.uses / c.limit > 0.85
                    return (
                      <tr key={c.code}>
                        <td style={{ fontFamily:'monospace', fontWeight:700, color:'var(--pu)' }}>{c.code}</td>
                        <td style={{ fontSize:11, color:'var(--mu)' }}>{c.type}</td>
                        <td style={{ fontWeight:600 }}>{c.value}</td>
                        <td>{c.affiliate ? <span className="bdg go">{c.affiliate}</span> : <span style={{color:'var(--mu)',fontSize:11}}>—</span>}</td>
                        <td>
                          <span style={{ fontWeight:600 }}>{c.uses}</span>
                          <span style={{ color:'var(--mu)' }}>{c.limit ? ` / ${c.limit}` : ' / ∞'}</span>
                          {nearCap && <span className="bdg red" style={{marginLeft:4,fontSize:9}}>near cap</span>}
                        </td>
                        <td style={{ color:'var(--mu)' }}>{c.clicks.toLocaleString()}</td>
                        <td style={{ fontWeight:600, color: parseFloat(c.cvr) > 25 ? '#16A34A' : 'var(--tx)' }}>{c.cvr}</td>
                        <td style={{ color: c.expires === 'Expired' ? '#DC2626' : 'var(--mu)', fontSize:11 }}>{c.expires}</td>
                        <td><span className={`bdg ${STA[c.status] ?? 'gray'}`}>{c.status}</span></td>
                        <td><button className="bot" style={{height:26,fontSize:11}} onClick={() => toast(`Editing ${c.code}`)}>Edit</button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ── Bulk Generate ── */}
        {tab === 'generate' && (
          <div className="ss">
            <div className="ssh"><h3>Bulk code generator</h3><p>Create unique codes for events, affiliates, or campaigns</p></div>
            <div className="ssb">
              <div className="fr">
                <div className="fg">
                  <label>Code prefix</label>
                  <input value={prefix} onChange={e => setPrefix(e.target.value.toUpperCase())} placeholder="e.g. SXSW, PH, EVENT" />
                </div>
                <div className="fg">
                  <label>Number of codes</label>
                  <input type="number" value={count} onChange={e => setCount(e.target.value)} min="1" max="500" />
                </div>
              </div>
              <div className="fr">
                <div className="fg">
                  <label>Discount type</label>
                  <select><option>Percentage off</option><option>Flat amount off</option><option>Free month (Pro)</option></select>
                </div>
                <div className="fg">
                  <label>Discount value</label>
                  <input value={discount} onChange={e => setDiscount(e.target.value)} placeholder="e.g. 30 (for 30%)" />
                </div>
              </div>
              <div className="fr">
                <div className="fg">
                  <label>Applies to</label>
                  <select><option>All plans</option><option>The Nest only</option><option>Funded plan</option><option>Portfolio plan</option><option>Templates</option><option>Playbooks</option></select>
                </div>
                <div className="fg">
                  <label>Expiry date</label>
                  <input type="date" />
                </div>
              </div>
              <div className="fr">
                <div className="fg">
                  <label>Link to affiliate (optional)</label>
                  <select><option>— No affiliate —</option><option>Sarah K. (REF-SARAH04)</option><option>Tyler K. (REF-TYLE1)</option><option>Marcus J. (REF-MARCJ)</option><option>Lena B. (REF-LENAB)</option></select>
                </div>
                <div className="fg">
                  <label>Per-code usage cap</label>
                  <input placeholder="Leave blank for unlimited" />
                </div>
              </div>
              <button className="bpr" onClick={bulkGenerate} disabled={generating}>
                {generating ? 'Generating...' : `Generate ${count} codes`}
              </button>

              {generated.length > 0 && (
                <div style={{ marginTop:20 }}>
                  <div style={{ fontWeight:600, fontSize:13, marginBottom:10, color:'var(--tx)' }}>
                    {generated.length} codes generated — ready to use
                  </div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                    {generated.map(c => (
                      <span key={c} style={{ fontFamily:'monospace', fontSize:11, padding:'3px 10px', background:'var(--pl)', color:'var(--pu)', borderRadius:6, fontWeight:600 }}>{c}</span>
                    ))}
                  </div>
                  <div style={{ display:'flex', gap:8, marginTop:14 }}>
                    <button className="bpr" onClick={() => toast('Codes saved to database')}>Save all codes</button>
                    <button className="bot" onClick={() => toast('Copied to clipboard')}>Copy CSV</button>
                    <button className="bot" onClick={() => toast('Downloading CSV...')}>Download CSV</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── A/B Tests ── */}
        {tab === 'ab' && (
          <>
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:14 }}>
              <button className="bpr" onClick={() => toast('Creating new A/B test...')}>+ New A/B Test</button>
            </div>
            {AB_TESTS.map(t => (
              <div className="ss" key={t.name}>
                <div className="ssh" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                  <div><h3>{t.name}</h3><p>Split test two discount codes against each other</p></div>
                  <span className={`bdg ${t.status === 'Running' ? 'green' : 'go'}`}>{t.status}</span>
                </div>
                <div className="ssb">
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:18 }}>
                    {[
                      { label:'Code A', code:t.codeA, uses:t.usesA, cvr:t.cvrA, winner: t.winner === t.codeA },
                      { label:'Code B', code:t.codeB, uses:t.usesB, cvr:t.cvrB, winner: t.winner === t.codeB },
                    ].map(side => (
                      <div key={side.code} style={{ padding:'14px 16px', border:`2px solid ${side.winner ? '#22C55E' : 'var(--bd)'}`, borderRadius:10, background: side.winner ? '#F0FDF4' : '#FAFAF9' }}>
                        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
                          <span style={{ fontSize:11, fontWeight:600, color:'var(--mu)' }}>{side.label}</span>
                          {side.winner && <span className="bdg green">Winner</span>}
                        </div>
                        <div style={{ fontFamily:'monospace', fontWeight:700, color:'var(--pu)', fontSize:14, marginBottom:10 }}>{side.code}</div>
                        <div style={{ display:'flex', gap:20 }}>
                          <div><div style={{ fontSize:10, color:'var(--mu)' }}>Uses</div><div style={{ fontWeight:700, fontSize:16 }}>{side.uses}</div></div>
                          <div><div style={{ fontSize:10, color:'var(--mu)' }}>CVR</div><div style={{ fontWeight:700, fontSize:16, color: side.winner ? '#16A34A' : 'var(--tx)' }}>{side.cvr}</div></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {t.status === 'Running' && (
                    <div style={{ marginTop:12, display:'flex', gap:8 }}>
                      <button className="bot" style={{height:28,fontSize:11}} onClick={() => toast('Pausing test...')}>Pause test</button>
                      <button className="bot" style={{height:28,fontSize:11}} onClick={() => toast('Declaring winner...')}>Declare winner</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </>
        )}

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
