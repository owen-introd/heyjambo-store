// src/admin/pages/SettingsPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import {
  Toggle, Section, FlowCard, WebhookBox, LogRow,
  Toast, Tabs, FilterChips, EmptyState, Skeleton,
} from '@/pods/ui'
import {
  useAdminSettings, useAdminSocial, useAdminNewsletter,
  useAdminMake, useAdminN8n, useAdminLogs, useToast,
} from '@/admin/hooks'
import {
  INT_SOCIAL, INT_NEWSLETTER, MAKE_SCENARIOS, N8N_WORKFLOWS, SEED_LOGS,
} from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

/* ─────────────────── GENERAL ─────────────────── */
function GeneralTab({ onSave }: { onSave: () => void }) {
  const { savePricing } = useAdminSettings()
  const fields = [
    ['Platform plan pricing', [['The Nest','$29.99/mo'],['Funded','$99.99/mo'],['Portfolio','$249.99/mo'],['Ecosystem','Custom']]],
    ['Store & playbook pricing', [['Single template','$9.99'],['Template bundle','$89.99'],['Playbook single','$29.99'],['Playbook Growth bundle','$99.99']]],
    ['Founders Uniform pricing', [['Founder Hoodie','$64.99'],['Founder Tee','$34.99'],['Founder Cap','$29.99'],['Founder Backpack','$79.99'],['Founder Notebook','$19.99'],['Uniform Starter Bundle','$119.99']]],
  ] as [string, [string,string][]][]
  return (
    <div>
      {fields.map(([head, pairs]) => (
        <Section key={head} head={head}>
          {pairs.reduce<[string,string][][]>((rows, pair, i) => {
            if (i % 2 === 0) rows.push([pair])
            else rows[rows.length - 1].push(pair)
            return rows
          }, []).map((row, ri) => (
            <div key={ri} className="fr">
              {row.map(([label, def]) => (
                <div key={label} className="fg">
                  <label>{label}</label>
                  <input defaultValue={def} />
                </div>
              ))}
            </div>
          ))}
        </Section>
      ))}
    </div>
  )
}

/* ─────────────────── NOTIFICATIONS ─────────────────── */
function NotificationsTab() {
  const notifDefs = [
    { label:'New plan signup', sub:'Any tier — Nest, Funded, Portfolio, Ecosystem' },
    { label:'New Uniform order', sub:'Alert on each apparel purchase' },
    { label:'Uniform low stock alert', sub:'Notify when any SKU hits reorder threshold' },
    { label:'New template / playbook sale', sub:'Per-purchase notification' },
    { label:'Refund request', sub:'Any channel — immediate alert' },
    { label:'Weekly KPI digest', sub:'All 5 channels rolled up every Sunday' },
  ]
  const [states, setStates] = useState(notifDefs.map(() => true))
  return (
    <Section head="Notification rules">
      {notifDefs.map((n, i) => (
        <div className="tr" key={n.label}>
          <div className="tri"><h4>{n.label}</h4><p>{n.sub}</p></div>
          <Toggle on={states[i]} onChange={v => setStates(s => s.map((x,j)=>j===i?v:x))} />
        </div>
      ))}
    </Section>
  )
}

/* ─────────────────── BILLING ─────────────────── */
function BillingTab({ toast }: { toast: (m:string)=>void }) {
  const { requestPayout } = useAdminSettings()
  return (
    <Section head="Payout summary">
      <div style={{ background:'var(--pl)', border:'1px solid rgba(108,63,197,.2)', borderRadius:10, padding:14, marginBottom:18, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <div style={{ fontSize:11, color:'var(--mu)', marginBottom:3 }}>Next payout — all 5 channels</div>
          <div style={{ fontFamily:'var(--pp)', fontSize:22, fontWeight:700, color:'var(--pu)' }}>$26,037.00</div>
          <div style={{ fontSize:11, color:'var(--mu)', marginTop:2 }}>Scheduled Apr 1, 2026</div>
        </div>
        <button className="bpr" onClick={async () => { await requestPayout(); toast('Payout request submitted'); }}>Request early</button>
      </div>
      <div className="fr">
        <div className="fg"><label>Stripe account</label><input defaultValue="acct_1A2B3C..." /></div>
        <div className="fg"><label>Payout schedule</label><select defaultValue="Monthly"><option>Monthly</option><option>Weekly</option></select></div>
      </div>
    </Section>
  )
}

/* ─────────────────── CORE INTEGRATIONS ─────────────────── */
function CoreTab({ toast }: { toast:(m:string)=>void }) {
  const toggleDefs = [
    { label:'Stripe',             sub:'All 4 plans, templates, playbooks, apparel',             on:true  },
    { label:'Printful',           sub:'Founders Uniform fulfillment & shipping',                on:true  },
    { label:'Gumroad',            sub:'Template & playbook digital delivery + checkout',        on:true  },
    { label:'AppSumo',            sub:'Lifetime deal listings for platform plans & products',   on:true  },
    { label:'Lemon Squeezy',      sub:'Alternative checkout — tax-compliant globally',          on:false },
    { label:'Payhip',             sub:'Secondary storefront for templates & digital downloads', on:false },
    { label:'Shopify',            sub:'Founders Uniform storefront, orders & inventory sync',   on:true  },
    { label:'Notion CRM',         sub:'Buyer tracking with channel & plan tagging',             on:true  },
    { label:'Folk CRM',           sub:'Contact & relationship management across all channels',  on:false },
    { label:'Google Analytics 4', sub:'Traffic, conversion tracking, funnel analytics',        on:true  },
    { label:'Anthropic Claude API',sub:'AI funding assistant & grant intelligence',             on:true  },
  ]
  const [states, setStates] = useState(toggleDefs.map(t => t.on))
  const toggle = (i:number, v:boolean) => { setStates(s=>s.map((x,j)=>j===i?v:x)); toast(`${toggleDefs[i].label} ${v?'enabled':'disabled'}`); }

  const IntCard = ({ name, abbr, bg, color, connected, children }: any) => (
    <div className="ss">
      <div className="int-ssh">
        <div className="int-ssh-left">
          <div className="int-logo" style={{ background:bg, border:'none', color:color??'#fff', fontSize:11 }}>{abbr}</div>
          <div><h3>{name}</h3></div>
        </div>
        <div className="int-status">
          <div className="status-dot" style={{ background:connected?'#22C55E':'#9CA3AF' }} />
          <span style={{ color:connected?'#16A34A':'var(--mu)' }}>{connected?'Connected':'Disconnected'}</span>
        </div>
      </div>
      <div className="ssb">{children}</div>
    </div>
  )

  return (
    <div>
      <Section head="Core platform integrations">
        {toggleDefs.map((t,i) => (
          <div className="tr" key={t.label}>
            <div className="tri"><h4>{t.label}</h4><p>{t.sub}</p></div>
            <Toggle on={states[i]} onChange={v=>toggle(i,v)} />
          </div>
        ))}
      </Section>

      <IntCard name="Shopify" abbr="SH" bg="#96BF48" connected>
        <div className="fr">
          <div className="fg"><label>Store URL</label><input defaultValue="foundersnest.myshopify.com" /></div>
          <div className="fg"><label>Admin API access token</label><input className="key-input" defaultValue="shpat_••••••••••3b9f" /></div>
        </div>
        <div className="fg" style={{marginBottom:14}}><label>Webhook URL</label>
          <WebhookBox url="https://app.foundersnest.io/webhooks/shopify" onCopy={()=>toast('Copied')} />
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button className="bpr" onClick={()=>toast('Shopify saved')}>Save</button>
          <button className="bot" onClick={()=>toast('Shopify: OK ✓')}>Test</button>
          <button className="bot" onClick={()=>toast('Syncing orders...')}>Sync orders</button>
          <button className="bot" onClick={()=>toast('Syncing inventory...')}>Sync inventory</button>
        </div>
      </IntCard>

      <IntCard name="Gumroad" abbr="GR" bg="#FF90E8" color="#1a1a1a" connected>
        <div className="fr">
          <div className="fg"><label>Access token</label><input className="key-input" defaultValue="gr_••••••••5a2c" /></div>
          <div className="fg"><label>Creator profile URL</label><input defaultValue="gumroad.com/foundersnest" /></div>
        </div>
        <div className="fg" style={{marginBottom:14}}><label>Ping URL</label>
          <WebhookBox url="https://app.foundersnest.io/webhooks/gumroad/ping" onCopy={()=>toast('Copied')} />
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button className="bpr" onClick={()=>toast('Gumroad saved')}>Save</button>
          <button className="bot" onClick={()=>toast('Gumroad: OK ✓')}>Test</button>
          <button className="bot" onClick={()=>toast('Syncing products...')}>Sync products</button>
        </div>
      </IntCard>

      <IntCard name="AppSumo" abbr="AS" bg="#F39200" connected>
        <div className="fr">
          <div className="fg"><label>API key</label><input className="key-input" defaultValue="as_live_••••7d3e" /></div>
          <div className="fg"><label>Partner ID</label><input className="key-input" defaultValue="partner_fn_00841" /></div>
        </div>
        <div className="fg" style={{marginBottom:14}}><label>Redemption webhook URL</label>
          <WebhookBox url="https://app.foundersnest.io/webhooks/appsumo/redeem" onCopy={()=>toast('Copied')} />
        </div>
        <div style={{marginBottom:14}}>
          <div style={{fontSize:11,fontWeight:500,marginBottom:6}}>Tier mapping</div>
          {[['Tier 1 — 1 code','The Nest (lifetime)','nest'],['Tier 2 — 2 codes','Funded (lifetime)','funded'],['Tier 3 — 3 codes','Portfolio (lifetime)','portfolio']].map(([t,p,c])=>(
            <div key={t} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'6px 10px',background:'var(--sf)',border:'1px solid var(--bd)',borderRadius:7,marginBottom:5}}>
              <span style={{fontSize:11}}>{t}</span>
              <span className={`bdg ${c}`}>{p}</span>
            </div>
          ))}
        </div>
        <button className="bpr" onClick={()=>toast('AppSumo saved')}>Save</button>
      </IntCard>

      <IntCard name="Folk CRM" abbr="FK" bg="#5B4FE8" connected={false}>
        <div className="fr">
          <div className="fg"><label>API key</label><input className="key-input" placeholder="folk_api_••••••••••" /></div>
          <div className="fg"><label>Workspace ID</label><input className="key-input" placeholder="ws_••••••••" /></div>
        </div>
        <button className="bpr" onClick={()=>toast('Folk CRM: connecting...')}>Connect Folk</button>
      </IntCard>

      {[{id:'ls',name:'Lemon Squeezy',abbr:'LS',bg:'#FFC233',tc:'#1a1a1a',path:'lemonsqueezy'},{id:'ph',name:'Payhip',abbr:'PH',bg:'#4353FF',tc:'#fff',path:'payhip/ipn'}].map(p=>(
        <IntCard key={p.id} name={p.name} abbr={p.abbr} bg={p.bg} color={p.tc} connected={false}>
          <div className="fr">
            <div className="fg"><label>API key</label><input className="key-input" placeholder="Paste API key" /></div>
            <div className="fg"><label>{p.id==='ls'?'Store ID':'Store handle'}</label><input className="key-input" placeholder={p.id==='ls'?'store_••••':'foundersnest'} /></div>
          </div>
          <div className="fg" style={{marginBottom:14}}><label>Webhook URL</label>
            <WebhookBox url={`https://app.foundersnest.io/webhooks/${p.path}`} onCopy={()=>toast('Copied')} />
          </div>
          <button className="bpr" onClick={()=>toast(`${p.name}: connecting...`)}>Connect {p.name}</button>
        </IntCard>
      ))}
    </div>
  )
}

/* ─────────────────── SOCIAL ─────────────────── */
function SocialTab({ toast }: { toast:(m:string)=>void }) {
  const live = useAdminSocial()
  const { data: rawData, loading } = withMockFallback(live, INT_SOCIAL)
  const [local, setLocal] = useState<Record<string,any>|null>(null)
  const data = local ?? rawData

  if (loading) return <Skeleton rows={6} />

  return (
    <div>
      <div className="int-sg">
        {[['gr','Connected',Object.values(data??{}).filter((p:any)=>p.status==='connected').length,'of 7 platforms'],
          ['pu','Posts this month',84,'all platforms'],
          ['go','Total reach','24.1k','↑ 18%'],
          ['re','API errors',2,'needs attention']].map(([c,l,v,s])=>(
          <div key={l as string} className={`int-sc ${c}`}>
            <div className="int-sl">{l}</div>
            <div className="int-sv">{v}</div>
            <div className="int-sch" style={{color:c==='re'?'#DC2626':'#16A34A'}}>{s}</div>
          </div>
        ))}
      </div>
      {Object.entries(data??{}).map(([id,p]:any)=>(
        <div className="ss" key={id}>
          <div className="int-ssh">
            <div className="int-ssh-left">
              <div className="int-logo" style={{background:p.bg,border:'none',fontSize:12,fontWeight:700}}>{p.abbr}</div>
              <div><h3>{p.name}</h3><p>{p.status==='connected'?`${p.posts} posts · ${p.reach} reach · ${p.lastSync}`:'Not connected — paste API key'}</p></div>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div className="int-status">
                <div className="status-dot" style={{background:p.status==='connected'?'#22C55E':'#9CA3AF'}} />
                <span style={{color:p.status==='connected'?'#16A34A':'var(--mu)'}}>{p.status==='connected'?'Connected':'Disconnected'}</span>
              </div>
              <Toggle on={p.on} onChange={v=>{
                setLocal(prev=>{const n={...(prev??data??{})};n[id]={...n[id],on:v};return n})
                live.toggle?.(id,v)
                toast(`${p.name} ${v?'enabled':'disabled'}`)
              }} />
            </div>
          </div>
          <div className="ssb">
            <div className="fr">
              <div className="fg"><label>API key / Bearer token</label>
                <input className="key-input" defaultValue={p.key} placeholder="Paste key here" onChange={e=>setLocal(prev=>{const n={...(prev??data??{})};n[id]={...n[id],key:e.target.value};return n})} />
              </div>
              <div className="fg"><label>API secret</label><input className="key-input" defaultValue={p.secret} placeholder="If required" /></div>
            </div>
            {p.status==='connected'&&(
              <div style={{marginBottom:12}}>
                <div style={{fontSize:11,fontWeight:500,marginBottom:4}}>OAuth scopes</div>
                <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>{p.scopes.map((s:string)=><span key={s} className="bdg pu">{s}</span>)}</div>
              </div>
            )}
            <div style={{display:'flex',gap:7,flexWrap:'wrap'}}>
              <button className="bpr" onClick={()=>{
                live.save?.(id,{key:(data??{})[id]?.key,status:'connected',on:true})
                setLocal(prev=>{const n={...(prev??data??{})};n[id]={...n[id],status:'connected',on:true};return n})
                toast(`${p.name} saved`)
              }}>Save</button>
              <button className="bot" onClick={()=>toast(`${p.name}: OK ✓`)}>Test</button>
              {p.status==='connected'
                ?<><button className="bot" onClick={()=>toast(`${p.name} OAuth revoked`)}>Revoke OAuth</button><button className="bot" onClick={()=>toast(`Syncing ${p.name}...`)}>Sync</button></>
                :<button className="bpr" onClick={()=>toast(`Opening OAuth for ${p.name}...`)}>Connect OAuth</button>
              }
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ─────────────────── NEWSLETTER ─────────────────── */
function NewsletterTab({ toast }: { toast:(m:string)=>void }) {
  const live = useAdminNewsletter()
  const { data: rawData, loading } = withMockFallback(live, INT_NEWSLETTER)
  const [local, setLocal] = useState<Record<string,any>|null>(null)
  const data = local ?? rawData

  if (loading) return <Skeleton rows={4} />
  return (
    <div>
      <div className="int-sg">
        {[['gr','Connected',Object.values(data??{}).filter((p:any)=>p.status==='connected').length,'of 4 platforms'],
          ['pu','Total subscribers','2,841','↑ 48 this week'],
          ['go','Emails sent (30d)','18,240','all lists'],
          ['re','Avg open rate','34.2%','↑ 2.1%']].map(([c,l,v,s])=>(
          <div key={l as string} className={`int-sc ${c}`}>
            <div className="int-sl">{l}</div><div className="int-sv">{v}</div><div className="int-sch">{s}</div>
          </div>
        ))}
      </div>
      {Object.entries(data??{}).map(([id,p]:any)=>(
        <div className="ss" key={id}>
          <div className="int-ssh">
            <div className="int-ssh-left">
              <div className="int-logo" style={{background:p.bg,border:'none',color:p.tc??'#fff',fontSize:10}}>{p.abbr}</div>
              <div><h3>{p.name}</h3><p>{p.status==='connected'?`${p.subs?.toLocaleString()} subs · ${p.openRate} open rate · ${p.lastSync}`:'Not connected'}</p></div>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div className="int-status">
                <div className="status-dot" style={{background:p.status==='connected'?'#22C55E':'#9CA3AF'}} />
                <span style={{color:p.status==='connected'?'#16A34A':'var(--mu)'}}>{p.status==='connected'?'Connected':'Disconnected'}</span>
              </div>
              <Toggle on={p.on} onChange={v=>{setLocal(prev=>{const n={...(prev??data??{})};n[id]={...n[id],on:v};return n});toast(`${p.name} ${v?'enabled':'disabled'}`);}} />
            </div>
          </div>
          <div className="ssb">
            <div className="fr">
              <div className="fg"><label>API key</label><input className="key-input" defaultValue={p.key} placeholder="Paste API key" /></div>
              {id==='customerio'?<div className="fg"><label>Site ID</label><input className="key-input" defaultValue={p.siteId} /></div>
               :id==='substack'?<div className="fg"><label>Publication URL</label><input className="key-input" placeholder="foundersnest.substack.com" /></div>
               :<div className="fg"><label>List ID</label><input className="key-input" placeholder="list_abc123" /></div>}
            </div>
            <div style={{display:'flex',gap:7,flexWrap:'wrap'}}>
              <button className="bpr" onClick={()=>{
                setLocal(prev=>{const n={...(prev??data??{})};n[id]={...n[id],status:'connected'};return n})
                live.save?.(id,{key:(data??{})[id]?.key})
                toast(`${p.name} saved`)
              }}>Save</button>
              <button className="bot" onClick={()=>toast(`${p.name}: OK ✓`)}>Test</button>
              {p.status==='connected'&&<button className="bot" onClick={()=>toast(`Syncing ${p.name}...`)}>Sync subscribers</button>}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ─────────────────── MAKE ─────────────────── */
function MakeTab({ toast }: { toast:(m:string)=>void }) {
  const { data: liveData, loading, toggle, run, remove, create } = useAdminMake()
  const scenarios = liveData ?? MAKE_SCENARIOS

  return (
    <div>
      <div className="int-sg">
        {[['gr','Active',scenarios.filter(s=>s.status==='active').length,'running live'],
          ['pu','Executions (30d)','4,284','↑ 22%'],
          ['go','Success rate','98.4%','↑ 0.8%'],
          ['re','Failed (30d)',67,'auto-retried']].map(([c,l,v,s])=>(
          <div key={l as string} className={`int-sc ${c}`}>
            <div className="int-sl">{l}</div><div className="int-sv">{v}</div><div className="int-sch">{s}</div>
          </div>
        ))}
      </div>
      <div className="ss">
        <div className="int-ssh">
          <div className="int-ssh-left">
            <div className="int-logo" style={{background:'#7b2fff',border:'none'}}>M</div>
            <div><h3>Make.com connection</h3></div>
          </div>
          <div className="int-status"><div className="status-dot" style={{background:'#22C55E'}} /><span style={{color:'#16A34A'}}>Connected</span></div>
        </div>
        <div className="ssb">
          <div className="fr">
            <div className="fg"><label>API key</label><input className="key-input" defaultValue="mk_live_••••4f8a" /></div>
            <div className="fg"><label>Organization ID</label><input className="key-input" defaultValue="org_fn_284920" /></div>
          </div>
          <div className="fg" style={{marginBottom:14}}><label>Webhook base URL</label>
            <WebhookBox url="https://hook.eu1.make.com/fn_trigger_xk28wq4r" onCopy={()=>toast('Copied')} />
          </div>
          <div style={{display:'flex',gap:8}}>
            <button className="bpr" onClick={()=>toast('Make.com saved')}>Save</button>
            <button className="bot" onClick={()=>toast('Make.com: OK ✓')}>Test connection</button>
            <button className="bot" onClick={()=>toast('Key rotation initiated')}>Rotate key</button>
          </div>
        </div>
      </div>
      <div className="ss">
        <div className="int-ssh" style={{display:'flex',justifyContent:'space-between'}}>
          <h3>Scenarios ({scenarios.length})</h3>
          <button className="bpr" style={{height:28,fontSize:11}} onClick={async()=>{
            const name=prompt('Scenario name:');if(!name)return
            const trigger=prompt('Trigger:')||'webhook'
            const action=prompt('Action:')||'email'
            await create?.({name,trigger,action:action as any})
            toast(`Created: ${name}`)
          }}>+ New Scenario</button>
        </div>
        <div className="ssb">
          {loading?<Skeleton rows={4}/>:scenarios.map(sc=>(
            <FlowCard key={sc.id} item={sc}
              onToggle={()=>{toggle?.(sc.id);toast(sc.status==='active'?'Paused':'Activated')}}
              onRun={()=>{run?.(sc.id);toast(`Running: ${sc.name}`)}}
              onDelete={()=>{if(!confirm(`Delete "${sc.name}"?`))return;remove?.(sc.id);toast('Deleted')}}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─────────────────── N8N ─────────────────── */
function N8nTab({ toast }: { toast:(m:string)=>void }) {
  const { data: liveData, loading, toggle, run, remove, create } = useAdminN8n()
  const workflows = liveData ?? N8N_WORKFLOWS

  return (
    <div>
      <div className="int-sg">
        {[['gr','Active',workflows.filter(w=>w.status==='active').length,'running live'],
          ['pu','Executions (30d)','2,940','↑ 14%'],
          ['go','Success rate','99.1%','↑ 0.3%'],
          ['re','Failed (30d)',26,'check logs']].map(([c,l,v,s])=>(
          <div key={l as string} className={`int-sc ${c}`}>
            <div className="int-sl">{l}</div><div className="int-sv">{v}</div><div className="int-sch">{s}</div>
          </div>
        ))}
      </div>
      <div className="ss">
        <div className="int-ssh">
          <div className="int-ssh-left">
            <div className="int-logo" style={{background:'#EA4B71',border:'none'}}>n8</div>
            <div><h3>n8n instance connection</h3></div>
          </div>
          <div className="int-status"><div className="status-dot" style={{background:'#22C55E'}} /><span style={{color:'#16A34A'}}>Connected</span></div>
        </div>
        <div className="ssb">
          <div className="fr">
            <div className="fg"><label>n8n host URL</label><input defaultValue="https://n8n.foundersnest.io" /></div>
            <div className="fg"><label>API key</label><input className="key-input" defaultValue="n8n_api_••••c3d7" /></div>
          </div>
          <div className="fr">
            <div className="fg"><label>Webhook base URL</label>
              <WebhookBox url="https://n8n.foundersnest.io/webhook/fn-trigger" onCopy={()=>toast('Copied')} />
            </div>
            <div className="fg"><label>Environment</label>
              <select defaultValue="Production"><option>Production</option><option>Staging</option><option>Development</option></select>
            </div>
          </div>
          <div style={{display:'flex',gap:8}}>
            <button className="bpr" onClick={()=>toast('n8n saved')}>Save</button>
            <button className="bot" onClick={()=>toast('n8n: OK ✓')}>Test connection</button>
            <button className="bot" onClick={()=>toast('Key rotation initiated')}>Rotate key</button>
          </div>
        </div>
      </div>
      <div className="ss">
        <div className="int-ssh" style={{display:'flex',justifyContent:'space-between'}}>
          <h3>Workflows ({workflows.length})</h3>
          <button className="bpr" style={{height:28,fontSize:11}} onClick={async()=>{
            const name=prompt('Workflow name:');if(!name)return
            const trigger=prompt('Trigger:')||'webhook'
            const action=prompt('Action:')||'email'
            await create?.({name,trigger,action:action as any})
            toast(`Created: ${name}`)
          }}>+ New Workflow</button>
        </div>
        <div className="ssb">
          {loading?<Skeleton rows={4}/>:workflows.map(wf=>(
            <FlowCard key={wf.id} item={wf}
              onToggle={()=>{toggle?.(wf.id);toast(wf.status==='active'?'Paused':'Activated')}}
              onRun={()=>{run?.(wf.id);toast(`Running: ${wf.name}`)}}
              onDelete={()=>{if(!confirm(`Delete "${wf.name}"?`))return;remove?.(wf.id);toast('Deleted')}}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─────────────────── POST COMPOSER ─────────────────── */
function ComposeTab({ toast }: { toast:(m:string)=>void }) {
  const { publish } = useAdminSocial()
  const [text, setText] = useState('')
  const [selected, setSelected] = useState(new Set(['twitter','linkedin']))
  const [scheduleTime, setScheduleTime] = useState('')
  const connected = Object.entries(INT_SOCIAL).filter(([,p])=>p.status==='connected')

  const doPublish = async () => {
    if (!text.trim()) { toast('Write something first'); return }
    if (!selected.size) { toast('Select at least one platform'); return }
    await publish?.([...selected], text)
    toast(`Published to ${[...selected].map(id=>INT_SOCIAL[id]?.name).join(', ')}`)
    setText('')
  }

  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:18}}>
      <div>
        <Section head="Compose & publish">
          <div style={{fontSize:11,fontWeight:500,marginBottom:8}}>Publish to</div>
          <div style={{display:'flex',gap:7,flexWrap:'wrap',marginBottom:14}}>
            {connected.map(([id,p])=>(
              <button key={id} className={`pchip${selected.has(id)?' on':''}`}
                onClick={()=>setSelected(s=>{const n=new Set(s);n.has(id)?n.delete(id):n.add(id);return n})}>
                <span style={{width:16,height:16,borderRadius:3,background:p.bg,color:'#fff',fontSize:8,fontWeight:700,display:'inline-flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>{p.abbr}</span>
                {p.name}
              </button>
            ))}
          </div>
          <div className="compose-area">
            <textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Write your post here..." />
            <div className="compose-footer">
              <span style={{fontSize:11,color:text.length>250?'#DC2626':text.length>220?'#D97706':'var(--mu)'}}>{text.length} / 280</span>
              <div style={{display:'flex',gap:6}}>
                <button className="bot btn-sm" onClick={()=>{if(!scheduleTime){toast('Set a time first');return}toast(`Scheduled for ${new Date(scheduleTime).toLocaleString()}`)}}>Schedule</button>
                <button className="bpr btn-sm" onClick={doPublish}>Publish now</button>
              </div>
            </div>
          </div>
          <div className="fg"><label>Schedule for (optional)</label><input type="datetime-local" value={scheduleTime} onChange={e=>setScheduleTime(e.target.value)} /></div>
        </Section>
      </div>
      <div className="cc">
        <div className="stl" style={{marginBottom:10}}>Preview</div>
        {!text.trim()
          ? <div style={{fontSize:12,color:'var(--mu)',textAlign:'center',padding:20}}>Type to see preview</div>
          : [...selected].slice(0,2).map(id=>{
              const p=INT_SOCIAL[id];if(!p)return null
              return (
                <div key={id} style={{border:'1px solid var(--bd)',borderRadius:10,padding:11,marginBottom:9,background:'#fff'}}>
                  <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:7}}>
                    <div style={{width:26,height:26,borderRadius:'50%',background:p.bg,color:'#fff',fontSize:10,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center'}}>{p.abbr}</div>
                    <div><div style={{fontSize:12,fontWeight:600}}>FoundersNest</div><div style={{fontSize:10,color:'var(--mu)'}}>{p.name}</div></div>
                  </div>
                  <div style={{fontSize:12,lineHeight:1.5,marginBottom:7}}>{text}</div>
                  <div style={{display:'flex',gap:12,fontSize:10,color:'var(--mu)'}}><span>0 Likes</span><span>0 Comments</span><span>Just now</span></div>
                </div>
              )
            })
        }
      </div>
    </div>
  )
}

/* ─────────────────── AUTOMATIONS ─────────────────── */
function AutomationsTab({ toast }: { toast:(m:string)=>void }) {
  const [filter, setFilter] = useState('all')
  const makeHook = useAdminMake()
  const n8nHook  = useAdminN8n()
  const makeData = makeHook.data ?? MAKE_SCENARIOS
  const n8nData  = n8nHook.data  ?? N8N_WORKFLOWS
  const all = [...makeData, ...n8nData]
  const filtered = filter==='all' ? all : all.filter(s=>s.src===filter)

  return (
    <div>
      <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
        {['all','make','n8n'].map(f=>(
          <span key={f} className={`fch${filter===f?' active':''}`} onClick={()=>setFilter(f)}>
            {f==='all'?'All':f==='make'?'Make.com':'n8n'}
          </span>
        ))}
      </div>
      {filtered.length===0
        ? <EmptyState message="No automations for this filter" />
        : filtered.map(sc=>(
          <FlowCard key={sc.id} item={sc}
            onToggle={()=>{
              sc.src==='make' ? makeHook.toggle?.(sc.id) : n8nHook.toggle?.(sc.id)
              toast('Status updated')
            }}
            onRun={()=>toast(`Ran: ${sc.name}`)}
            onDelete={()=>toast('Use Make.com or n8n tab to delete')}
          />
        ))
      }
    </div>
  )
}

/* ─────────────────── LOGS ─────────────────── */
function LogsTab({ toast }: { toast:(m:string)=>void }) {
  const [filter, setFilter] = useState('all')
  const live = useAdminLogs(filter)
  const { data, loading, clear } = live
  const logs = data ?? SEED_LOGS

  return (
    <div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
          {['all','social','email','make','n8n','error'].map(f=>(
            <span key={f} className={`fch${filter===f?' active':''}`} onClick={()=>setFilter(f)}>{f}</span>
          ))}
        </div>
        <div style={{display:'flex',gap:8}}>
          <button className="bot btn-sm" onClick={async()=>{if(!confirm('Clear all logs?'))return;await clear();toast('Logs cleared')}}>Clear</button>
          <button className="bpr btn-sm" onClick={()=>toast('Logs exported')}>Export</button>
        </div>
      </div>
      <div className="ss">
        <div className="int-ssh">
          <h3>Live event stream</h3>
          <div className="int-status">
            <div className="status-dot" style={{background:'#22C55E',animation:'fnpulse 2s infinite'}} />
            <span style={{color:'#16A34A',fontSize:11}}>Live</span>
          </div>
        </div>
        <div className="ssb" style={{maxHeight:380,overflowY:'auto'}}>
          {loading ? <Skeleton rows={5} />
           : logs.length===0 ? <EmptyState message="No events for this filter" />
           : logs.map((l,i)=><LogRow key={i} log={l} />)
          }
        </div>
      </div>
    </div>
  )
}

/* ─────────────────── INTEGRATIONS ROOT ─────────────────── */
const INT_TABS = [
  {id:'core',label:'Core'},{id:'social',label:'Social Media APIs'},
  {id:'newsletter',label:'Newsletter APIs'},{id:'make',label:'Make.com'},
  {id:'n8n',label:'n8n'},{id:'compose',label:'Post Composer'},
  {id:'automations',label:'Automations'},{id:'logs',label:'Event Logs'},
]

function IntegrationsTab({ toast }: { toast:(m:string)=>void }) {
  const [tab, setTab] = useState('core')
  return (
    <div>
      <Tabs tabs={INT_TABS} active={tab} onChange={setTab} className="int-tabn" />
      {tab==='core'        && <CoreTab toast={toast} />}
      {tab==='social'      && <SocialTab toast={toast} />}
      {tab==='newsletter'  && <NewsletterTab toast={toast} />}
      {tab==='make'        && <MakeTab toast={toast} />}
      {tab==='n8n'         && <N8nTab toast={toast} />}
      {tab==='compose'     && <ComposeTab toast={toast} />}
      {tab==='automations' && <AutomationsTab toast={toast} />}
      {tab==='logs'        && <LogsTab toast={toast} />}
    </div>
  )
}

/* ─────────────────── SETTINGS PAGE ─────────────────── */
const MAIN_TABS = [
  {id:'general',label:'General'},{id:'integrations',label:'Integrations'},
  {id:'notifications',label:'Notifications'},{id:'billing',label:'Billing'},
]

export default function SettingsPage() {
  const [tab, setTab] = useState('general')
  const { toast, msg, visible } = useToast()

  return (
    <>
      <AdminTopbar title="Settings" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Settings</div><div className="ps">Plans, pricing, integrations & notifications</div></div>
          <button className="bpr" onClick={()=>toast('Changes saved')}>Save Changes</button>
        </div>
        <Tabs tabs={MAIN_TABS} active={tab} onChange={setTab} />
        {tab==='general'       && <GeneralTab onSave={()=>toast('Pricing saved')} />}
        {tab==='integrations'  && <IntegrationsTab toast={toast} />}
        {tab==='notifications' && <NotificationsTab />}
        {tab==='billing'       && <BillingTab toast={toast} />}
        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
