// src/whitelabel/pages/AnalyticsPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, FilterChips, ProgBar, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

const FILTERS = ['All','At risk','Healthy','New']

const CLIENTS = [
  { name:'VentureLeague',    initials:'VL', color:'#0F7B6C', plan:'enterprise', members:847, activeWk:523, loginFreq:'Daily',   engScore:94, churnRisk:'Low',    features:{ grants:true,  templates:true,  playbooks:true,  ai:true  }, mrr:2800, trend:'+84' },
  { name:'FounderHub',       initials:'FH', color:'#1E5FAD', plan:'enterprise', members:612, activeWk:388, loginFreq:'Daily',   engScore:89, churnRisk:'Low',    features:{ grants:true,  templates:true,  playbooks:true,  ai:true  }, mrr:2400, trend:'+61' },
  { name:'StartupLaunchpad', initials:'SL', color:'#7C3AED', plan:'growth',     members:489, activeWk:291, loginFreq:'Weekly',  engScore:78, churnRisk:'Low',    features:{ grants:true,  templates:true,  playbooks:false, ai:false }, mrr:1499, trend:'+42' },
  { name:'GrantFinders Pro', initials:'GF', color:'#B45309', plan:'growth',     members:334, activeWk:201, loginFreq:'Weekly',  engScore:72, churnRisk:'Medium', features:{ grants:true,  templates:true,  playbooks:false, ai:true  }, mrr:1499, trend:'+29' },
  { name:'FounderWomen',     initials:'FW', color:'#BE185D', plan:'growth',     members:291, activeWk:168, loginFreq:'Weekly',  engScore:68, churnRisk:'Medium', features:{ grants:true,  templates:false, playbooks:false, ai:false }, mrr:1499, trend:'+22' },
  { name:'TechFounders',     initials:'TF', color:'#0369A1', plan:'growth',     members:274, activeWk:109, loginFreq:'Monthly', engScore:41, churnRisk:'High',   features:{ grants:false, templates:true,  playbooks:false, ai:false }, mrr:1499, trend:'-8'  },
  { name:'BlackFounders',    initials:'BF', color:'#6D28D9', plan:'growth',     members:218, activeWk:93,  loginFreq:'Monthly', engScore:37, churnRisk:'High',   features:{ grants:true,  templates:false, playbooks:false, ai:false }, mrr:1499, trend:'-12' },
  { name:'ClimateLaunch',    initials:'CL', color:'#059669', plan:'starter',    members:44,  activeWk:12,  loginFreq:'Rarely',  engScore:27, churnRisk:'High',   features:{ grants:true,  templates:false, playbooks:false, ai:false }, mrr:199,  trend:'+44' },
]

const RISK_BADGE: Record<string,string> = { Low:'green', Medium:'go', High:'red' }
const PLAN_CLS: Record<string,string>   = { enterprise:'dark', growth:'go', starter:'pu' }

export default function AnalyticsPage() {
  const [filter, setFilter] = useState('All')
  const { toast, msg, visible } = useToast()

  const filtered = filter === 'All'      ? CLIENTS
    : filter === 'At risk'              ? CLIENTS.filter(c => c.churnRisk === 'High' || c.churnRisk === 'Medium')
    : filter === 'Healthy'              ? CLIENTS.filter(c => c.churnRisk === 'Low')
    : CLIENTS.filter(c => c.plan === 'starter')

  const atRisk = CLIENTS.filter(c => c.churnRisk !== 'Low').length

  return (
    <>
      <AdminTopbar title="Analytics & Reporting" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Analytics & Reporting</div><div className="ps">Per-partner engagement · churn signals · feature usage heatmap</div></div>
          <button className="bot" onClick={() => toast('Downloading report...')}>Export report</button>
        </div>

        <StatGrid cols={4}>
          <StatCard label="Avg Engagement Score" value="63/100"  change="↓ 4 pts vs last month"   color="pu" changeCls="neg" />
          <StatCard label="At-Risk Partners"      value={String(atRisk)} change="Intervention needed" color="re" changeCls="neg" />
          <StatCard label="Healthy Partners"      value="3"       change="Score above 75"           color="gr" />
          <StatCard label="Total Active Members"  value="3,841"  change="↑ 284 this month"         color="go" />
        </StatGrid>

        {/* Feature usage heatmap */}
        <div className="tc" style={{ marginBottom:20 }}>
          <div style={{ padding:'14px 16px', borderBottom:'1px solid var(--bd)' }}>
            <span className="stl">Feature usage heatmap — which products each partner actually uses</span>
          </div>
          <table>
            <thead>
              <tr>
                <th style={{width:'24%'}}>Partner</th>
                <th style={{width:'12%'}}>Grant engine</th>
                <th style={{width:'12%'}}>Templates</th>
                <th style={{width:'12%'}}>Playbooks</th>
                <th style={{width:'12%'}}>AI assistant</th>
                <th style={{width:'14%'}}>Eng. score</th>
                <th style={{width:'14%'}}>Churn risk</th>
              </tr>
            </thead>
            <tbody>
              {CLIENTS.map(c => (
                <tr key={c.name}>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                      <div style={{ width:28, height:28, borderRadius:8, background:c.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:'#fff', flexShrink:0 }}>{c.initials}</div>
                      <div>
                        <div style={{ fontSize:12, fontWeight:500 }}>{c.name}</div>
                        <span className={`bdg ${PLAN_CLS[c.plan]}`} style={{ fontSize:9 }}>{c.plan}</span>
                      </div>
                    </div>
                  </td>
                  {(['grants','templates','playbooks','ai'] as const).map(f => (
                    <td key={f} style={{ textAlign:'center' }}>
                      <div style={{ width:24, height:24, borderRadius:6, background: c.features[f] ? '#DCFCE7' : '#F3F4F6', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:12 }}>
                        {c.features[f] ? '✓' : '—'}
                      </div>
                    </td>
                  ))}
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span style={{ fontWeight:700, fontSize:13, color: c.engScore >= 75 ? '#16A34A' : c.engScore >= 50 ? '#F59E0B' : '#EF4444' }}>{c.engScore}</span>
                      <div style={{ flex:1 }}>
                        <ProgBar pct={c.engScore} cls={c.engScore >= 75 ? 'gr' : c.engScore >= 50 ? 'go' : 're'} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span className={`bdg ${RISK_BADGE[c.churnRisk]}`}>{c.churnRisk}</span>
                      {c.churnRisk !== 'Low' && (
                        <button className="bot" style={{height:24,fontSize:10}} onClick={() => toast(`Reaching out to ${c.name}...`)}>Reach out</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Per-client detail */}
        <FilterChips options={FILTERS} active={filter} onChange={setFilter} />
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginTop:14 }}>
          {filtered.map(c => (
            <div className="cc" key={c.name} style={{ borderLeft:`3px solid ${c.churnRisk === 'High' ? '#EF4444' : c.churnRisk === 'Medium' ? '#F59E0B' : '#22C55E'}` }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <div style={{ width:32, height:32, borderRadius:8, background:c.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'#fff', flexShrink:0 }}>{c.initials}</div>
                  <div>
                    <div style={{ fontWeight:600, fontSize:13 }}>{c.name}</div>
                    <div style={{ fontSize:11, color:'var(--mu)' }}>{c.members} members · {c.loginFreq} logins</div>
                  </div>
                </div>
                <span className={`bdg ${RISK_BADGE[c.churnRisk]}`}>{c.churnRisk} risk</span>
              </div>
              <div style={{ display:'flex', gap:16, marginBottom:10 }}>
                <div><div style={{ fontSize:10, color:'var(--mu)' }}>Active (7d)</div><div style={{ fontWeight:700 }}>{c.activeWk} ({Math.round(c.activeWk/c.members*100)}%)</div></div>
                <div><div style={{ fontSize:10, color:'var(--mu)' }}>MRR</div><div style={{ fontWeight:700 }}>${c.mrr.toLocaleString()}</div></div>
                <div><div style={{ fontSize:10, color:'var(--mu)' }}>Growth</div><div style={{ fontWeight:700, color: c.trend.startsWith('+') ? '#16A34A' : '#EF4444' }}>{c.trend}/mo</div></div>
                <div><div style={{ fontSize:10, color:'var(--mu)' }}>Eng. score</div><div style={{ fontWeight:700, color: c.engScore >= 75 ? '#16A34A' : c.engScore >= 50 ? '#F59E0B' : '#EF4444' }}>{c.engScore}/100</div></div>
              </div>
              <ProgBar pct={c.engScore} cls={c.engScore >= 75 ? 'gr' : c.engScore >= 50 ? 'go' : 're'} />
            </div>
          ))}
        </div>

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
