// src/admin/pages/AffiliatesPage.tsx
// Full affiliate portal — replaces the stub single-table.
// 6 tabs: Overview · All Affiliates · Performance · Payouts · Applications · Settings
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import {
  StatCard, StatGrid, TwoCol, ProgBar, FilterChips, Tabs, Toast,
} from '@/pods/ui'
import { useToast } from '@/admin/hooks'
import type { AffiliateProfile, AffiliatePayout, AffiliateApplication } from '@/admin/types'

// ─── Seed data ────────────────────────────────────────────────────────────────
const AFFILIATES: AffiliateProfile[] = [
  {
    id:'sarah', initials:'SK', name:'Sarah K.', email:'sarah@creator.io',
    sub:'Creator · 12k followers', audienceSize:12000, audienceType:'Creator',
    code:'REF-SARAH04', color:'#6C3FC5', status:'Active', joinedDate:'Sep 15, 2024', tier:'VIP',
    clicks:840, conversions:32, convRate:'3.8%',
    revenue:2880, commissionRate:15, commissionEarned:432, commissionPaid:356, commissionPending:76,
    topChannel:'Funded',
    monthlyClicks: [68,94,112,124,148,162,132],
    monthlyConv:   [3,4,5,5,6,5,4],
    monthlyRevenue:[180,280,360,390,480,390,360],
    links:[
      { id:'l1', label:'Twitter bio',        url:'https://foundersnest.io?ref=REF-SARAH04&src=twitter',   channel:'Twitter',   clicks:412, conv:18, createdAt:'Sep 20, 2024' },
      { id:'l2', label:'Instagram story CTA', url:'https://foundersnest.io?ref=REF-SARAH04&src=instagram', channel:'Instagram', clicks:248, conv:9,  createdAt:'Oct 05, 2024' },
      { id:'l3', label:'Newsletter drop',     url:'https://foundersnest.io?ref=REF-SARAH04&src=email',    channel:'Email',     clicks:180, conv:5,  createdAt:'Nov 12, 2024' },
    ],
  },
  {
    id:'tyler', initials:'TK', name:'Tyler K.', email:'tyler@fashionfounder.co',
    sub:'Fashion / lifestyle · 8k', audienceSize:8000, audienceType:'Creator',
    code:'REF-TYLE1', color:'#E67E22', status:'Active', joinedDate:'Nov 02, 2024', tier:'Plus',
    clicks:612, conversions:29, convRate:'4.7%',
    revenue:1480, commissionRate:15, commissionEarned:222, commissionPaid:180, commissionPending:42,
    topChannel:'Uniform',
    monthlyClicks: [0,0,48,82,104,118,96],
    monthlyConv:   [0,0,4,6,8,7,4],
    monthlyRevenue:[0,0,180,280,360,320,240],
    links:[
      { id:'l4', label:'TikTok profile',    url:'https://foundersnest.io?ref=REF-TYLE1&src=tiktok',  channel:'TikTok',  clicks:380, conv:18, createdAt:'Nov 05, 2024' },
      { id:'l5', label:'YouTube end screen',url:'https://foundersnest.io?ref=REF-TYLE1&src=youtube', channel:'YouTube', clicks:232, conv:11, createdAt:'Dec 01, 2024' },
    ],
  },
  {
    id:'marcus', initials:'MJ', name:'Marcus J.', email:'marcus@founderdigest.com',
    sub:'Newsletter · 5k subscribers', audienceSize:5000, audienceType:'Newsletter',
    code:'REF-MARCJ', color:'#C8A94A', status:'Active', joinedDate:'Oct 10, 2024', tier:'Standard',
    clicks:420, conversions:18, convRate:'4.3%',
    revenue:540, commissionRate:15, commissionEarned:81, commissionPaid:81, commissionPending:0,
    topChannel:'The Nest',
    monthlyClicks: [0,52,68,74,82,76,68],
    monthlyConv:   [0,3,3,3,4,3,2],
    monthlyRevenue:[0,90,90,90,120,90,60],
    links:[
      { id:'l6', label:'Newsletter footer', url:'https://foundersnest.io?ref=REF-MARCJ&src=email',    channel:'Email',    clicks:294, conv:14, createdAt:'Oct 12, 2024' },
      { id:'l7', label:'LinkedIn post',      url:'https://foundersnest.io?ref=REF-MARCJ&src=linkedin', channel:'LinkedIn', clicks:126, conv:4,  createdAt:'Nov 28, 2024' },
    ],
  },
  {
    id:'lena', initials:'LB', name:'Lena B.', email:'lena@founderpodcast.fm',
    sub:'Podcast · 8k listeners', audienceSize:8000, audienceType:'Podcast',
    code:'REF-LENAB', color:'#0F7B6C', status:'Payout due', joinedDate:'Aug 28, 2024', tier:'VIP',
    clicks:310, conversions:11, convRate:'3.5%',
    revenue:2750, commissionRate:15, commissionEarned:412, commissionPaid:0, commissionPending:412,
    topChannel:'Portfolio',
    monthlyClicks: [44,52,56,48,60,58,42],
    monthlyConv:   [1,2,2,1,2,2,1],
    monthlyRevenue:[250,500,500,250,500,500,250],
    links:[
      { id:'l8', label:'Episode show notes',  url:'https://foundersnest.io?ref=REF-LENAB&src=podcast', channel:'Podcast', clicks:220, conv:9, createdAt:'Sep 01, 2024' },
      { id:'l9', label:'Spotify description', url:'https://foundersnest.io?ref=REF-LENAB&src=spotify', channel:'Spotify', clicks:90,  conv:2, createdAt:'Oct 20, 2024' },
    ],
  },
]

const PAYOUTS: AffiliatePayout[] = [
  { id:'p1', affiliateId:'sarah',  affiliateName:'Sarah K.',  affiliateInitials:'SK', affiliateColor:'#6C3FC5', period:'Mar 2026', amount:76,  commissionRate:15, conversions:5,  revenue:507,  status:'Pending',    paidDate:null,           method:'Stripe Connect' },
  { id:'p2', affiliateId:'tyler',  affiliateName:'Tyler K.',  affiliateInitials:'TK', affiliateColor:'#E67E22', period:'Mar 2026', amount:42,  commissionRate:15, conversions:4,  revenue:280,  status:'Pending',    paidDate:null,           method:'Stripe Connect' },
  { id:'p3', affiliateId:'lena',   affiliateName:'Lena B.',   affiliateInitials:'LB', affiliateColor:'#0F7B6C', period:'All time', amount:412, commissionRate:15, conversions:11, revenue:2750, status:'Pending',    paidDate:null,           method:'Stripe Connect' },
  { id:'p4', affiliateId:'sarah',  affiliateName:'Sarah K.',  affiliateInitials:'SK', affiliateColor:'#6C3FC5', period:'Feb 2026', amount:390, commissionRate:15, conversions:26, revenue:2600, status:'Paid',       paidDate:'Mar 01, 2026', method:'Stripe Connect' },
  { id:'p5', affiliateId:'tyler',  affiliateName:'Tyler K.',  affiliateInitials:'TK', affiliateColor:'#E67E22', period:'Feb 2026', amount:180, commissionRate:15, conversions:12, revenue:1200, status:'Paid',       paidDate:'Mar 01, 2026', method:'Stripe Connect' },
  { id:'p6', affiliateId:'marcus', affiliateName:'Marcus J.', affiliateInitials:'MJ', affiliateColor:'#C8A94A', period:'Feb 2026', amount:81,  commissionRate:15, conversions:6,  revenue:540,  status:'Paid',       paidDate:'Mar 01, 2026', method:'Bank transfer'  },
  { id:'p7', affiliateId:'sarah',  affiliateName:'Sarah K.',  affiliateInitials:'SK', affiliateColor:'#6C3FC5', period:'Jan 2026', amount:290, commissionRate:15, conversions:19, revenue:1933, status:'Paid',       paidDate:'Feb 01, 2026', method:'Stripe Connect' },
]

const APPLICATIONS: AffiliateApplication[] = [
  { id:'a1', name:'Amara O.', email:'amara@founderafrica.com', website:'founderafrica.com',     audienceType:'Community',  audienceSize:15000, description:'Pan-African founder community newsletter, 15k subscribers, 42% open rate. Focus on African startup ecosystem and non-dilutive funding.',                appliedDate:'Mar 24, 2026', status:'Pending',  color:'#BE185D', initials:'AO' },
  { id:'a2', name:'Dev P.',   email:'dev@techbuilderpod.com',  website:'techbuilderpod.com',    audienceType:'Podcast',    audienceSize:22000, description:'Weekly podcast interviewing technical founders. 22k listeners, top 100 startup podcast on Spotify. My audience maps perfectly to your Funded tier.',    appliedDate:'Mar 22, 2026', status:'Pending',  color:'#0369A1', initials:'DP' },
  { id:'a3', name:'Yemi A.',  email:'yemi@ycfounder.com',      website:'yemibuilds.substack.com', audienceType:'Newsletter', audienceSize:8400, description:'YC-alum writing about fundraising and early-stage building. Deep alignment with FoundersNest grant discovery and Funded plan.',                      appliedDate:'Mar 20, 2026', status:'Pending',  color:'#6D28D9', initials:'YA' },
  { id:'a4', name:'Chris M.', email:'chris@growthops.co',      website:'growthops.co',          audienceType:'Blog',       audienceSize:3200, description:'Growth marketing blog. Audience is primarily B2B SaaS operators, less aligned with founder funding journey.',                                       appliedDate:'Mar 18, 2026', status:'Rejected', color:'#6B7280', initials:'CM' },
]

const COMMISSION_RATES = [
  { channel:'Platform subscriptions (all tiers)', rate:15, description:'Nest · Funded · Portfolio · Ecosystem',          minPayout:50  },
  { channel:'Template singles & bundles',          rate:10, description:'Single $9.99 · Bundle $89.99',                   minPayout:25  },
  { channel:'Playbook singles & bundles',          rate:12, description:'Single $29.99 · Starter $49.99 · Growth $99.99', minPayout:25  },
  { channel:'Founders Uniform',                    rate:8,  description:'All apparel items and bundles',                  minPayout:25  },
  { channel:'Whitelabel partner referrals',        rate:20, description:'Growth/Enterprise partner referrals',            minPayout:100 },
]

const MONTHS = ['Oct','Nov','Dec','Jan','Feb','Mar','Apr']
const TABS = [
  { id:'overview',     label:'Overview'     },
  { id:'affiliates',   label:'Affiliates'   },
  { id:'performance',  label:'Performance'  },
  { id:'payouts',      label:'Payouts'      },
  { id:'applications', label:'Applications' },
  { id:'settings',     label:'Settings'     },
]
const TIER_CLS:   Record<string,string> = { VIP:'pu', Plus:'go', Standard:'gray' }
const STATUS_CLS: Record<string,string> = { Active:'green', 'Payout due':'go', Paused:'gray', Pending:'go', Rejected:'red' }
const PAY_CLS:    Record<string,string> = { Paid:'green', Pending:'go', Processing:'blue', Failed:'red' }
const APP_CLS:    Record<string,string> = { Pending:'go', Approved:'green', Rejected:'gray' }

// ─── Mini bar chart ───────────────────────────────────────────────────────────
function MiniBar({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data, 1)
  return (
    <div style={{ display:'flex', alignItems:'flex-end', gap:3, height:44, marginTop:8 }}>
      {data.map((v,i) => (
        <div key={i} style={{
          flex:1, borderRadius:'3px 3px 0 0', minHeight: v > 0 ? 2 : 0,
          background: i === data.length-1 ? color : color+'55',
          height:`${Math.round((v/max)*100)}%`,
        }} />
      ))}
    </div>
  )
}

// ─── Affiliate summary card ───────────────────────────────────────────────────
function AffCard({ a, onView }: { a: AffiliateProfile; onView: ()=>void }) {
  const pendingPct = a.commissionEarned > 0 ? Math.round((a.commissionPending/a.commissionEarned)*100) : 0
  return (
    <div style={{ background:'#fff', border:'1px solid var(--bd)', borderRadius:14, padding:'18px 20px', cursor:'pointer', borderTop:`3px solid ${a.color}`, transition:'border-color .15s, box-shadow .15s' }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor=a.color; el.style.boxShadow=`0 4px 16px ${a.color}22`; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor='var(--bd)'; el.style.boxShadow='none'; }}
      onClick={onView}
    >
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:14 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:38, height:38, borderRadius:'50%', background:a.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, color:'#fff', flexShrink:0 }}>{a.initials}</div>
          <div>
            <div style={{ fontWeight:600, fontSize:14 }}>{a.name}</div>
            <div style={{ fontSize:11, color:'var(--mu)' }}>{a.sub}</div>
            <div style={{ fontSize:10, color:'var(--mu)', marginTop:2, fontFamily:'monospace' }}>{a.code}</div>
          </div>
        </div>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:4 }}>
          <span className={`bdg ${TIER_CLS[a.tier]}`}>{a.tier}</span>
          <span className={`bdg ${STATUS_CLS[a.status]}`}>{a.status}</span>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8, marginBottom:14 }}>
        {[
          { l:'Revenue',     v:`$${a.revenue.toLocaleString()}` },
          { l:'Conv.',       v:String(a.conversions)            },
          { l:'CVR',         v:a.convRate                       },
          { l:'Clicks',      v:a.clicks.toLocaleString()        },
        ].map(s => (
          <div key={s.l} style={{ textAlign:'center', padding:'8px 4px', background:'#FAFAF9', borderRadius:8 }}>
            <div style={{ fontSize:9, color:'var(--mu)', fontWeight:600, textTransform:'uppercase', letterSpacing:'.04em' }}>{s.l}</div>
            <div style={{ fontFamily:'var(--pp)', fontWeight:700, fontSize:14, color:a.color, marginTop:2 }}>{s.v}</div>
          </div>
        ))}
      </div>

      {/* Commission bar */}
      <div style={{ marginBottom:4 }}>
        <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, marginBottom:3 }}>
          <span style={{ color:'var(--mu)' }}>Commission</span>
          <span style={{ fontWeight:600 }}>${a.commissionEarned} earned</span>
        </div>
        <ProgBar pct={100-pendingPct} cls="" />
        <div style={{ display:'flex', justifyContent:'space-between', marginTop:4, fontSize:11 }}>
          <span style={{ color:'#16A34A', fontWeight:500 }}>Paid: ${a.commissionPaid}</span>
          <span style={{ color: a.commissionPending>0 ? '#F59E0B' : 'var(--mu)', fontWeight: a.commissionPending>0 ? 600 : 400 }}>
            {a.commissionPending>0 ? `$${a.commissionPending} pending` : 'All paid ✓'}
          </span>
        </div>
      </div>

      {/* Click trend */}
      <MiniBar data={a.monthlyClicks} color={a.color} />
      <div style={{ display:'flex', gap:2, marginTop:3 }}>
        {MONTHS.map(m => <span key={m} style={{ flex:1, textAlign:'center', fontSize:8, color:'var(--mu)' }}>{m}</span>)}
      </div>
    </div>
  )
}

// ─── Main ────────────────────────────────────────────────────────────────────
export default function AffiliatesPage() {
  const [tab, setTab]           = useState('overview')
  const [selected, setSelected] = useState<AffiliateProfile | null>(null)
  const [payFilter, setPayFilter] = useState('All')
  const [appFilter, setAppFilter] = useState('All')
  const [linkAffId, setLinkAffId] = useState('sarah')
  const [linkLabel, setLinkLabel] = useState('')
  const [linkChan,  setLinkChan]  = useState('Twitter')
  const [generating, setGenerating] = useState(false)
  const [genLink, setGenLink] = useState('')
  const [payingAll, setPayingAll] = useState(false)
  const { toast, msg, visible } = useToast()

  const totalRevenue    = AFFILIATES.reduce((s,a)=>s+a.revenue,0)
  const totalCommission = AFFILIATES.reduce((s,a)=>s+a.commissionEarned,0)
  const totalPending    = AFFILIATES.reduce((s,a)=>s+a.commissionPending,0)
  const totalClicks     = AFFILIATES.reduce((s,a)=>s+a.clicks,0)
  const totalConv       = AFFILIATES.reduce((s,a)=>s+a.conversions,0)
  const pendingPayouts  = PAYOUTS.filter(p=>p.status==='Pending')

  const filteredPay = payFilter==='All' ? PAYOUTS : PAYOUTS.filter(p=>p.status===payFilter)
  const filteredApp = appFilter==='All' ? APPLICATIONS : APPLICATIONS.filter(a=>a.status===appFilter)

  const generateLink = async () => {
    if (!linkLabel.trim()) { toast('Enter a label first'); return }
    setGenerating(true)
    await new Promise(r=>setTimeout(r,600))
    const aff = AFFILIATES.find(a=>a.id===linkAffId)!
    setGenLink(`https://foundersnest.io?ref=${aff.code}&src=${linkChan.toLowerCase()}&lbl=${encodeURIComponent(linkLabel)}`)
    setGenerating(false)
    toast('Tracking link generated')
  }

  const payAll = async () => {
    setPayingAll(true)
    await new Promise(r=>setTimeout(r,1200))
    setPayingAll(false)
    toast(`Paid ${pendingPayouts.length} affiliates · $${totalPending} via Stripe Connect`)
  }

  return (
    <>
      <AdminTopbar title="Affiliate Portal" />
      <div className="fn-page">

        {/* Page header */}
        <div className="ph">
          <div>
            <div className="pt">Affiliate Portal</div>
            <div className="ps">{AFFILIATES.length} affiliates · 15% base commission · all 5 revenue channels</div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            {totalPending > 0 && (
              <button className="bpr" onClick={payAll} disabled={payingAll}>
                {payingAll ? 'Processing...' : `Pay all pending · $${totalPending}`}
              </button>
            )}
            <button className="bot" onClick={()=>setTab('applications')}>+ Invite affiliate</button>
          </div>
        </div>

        {/* Global KPIs */}
        <StatGrid cols={5}>
          <StatCard label="Active affiliates"   value={String(AFFILIATES.filter(a=>a.status!=='Paused').length)} change="↑ 1 this month"                      color="pu" />
          <StatCard label="Affiliate revenue"   value={`$${totalRevenue.toLocaleString()}`}                      change="31% of total revenue"                color="go" />
          <StatCard label="Total commissions"   value={`$${totalCommission}`}                                     change="↑ 18% this month"                    color="gr" />
          <StatCard label="Pending payout"      value={`$${totalPending}`}                                        change={`${pendingPayouts.length} affiliates`} color={totalPending>0?'re':'bl'} />
          <StatCard label="Avg conv. rate"      value={`${(totalConv/totalClicks*100).toFixed(1)}%`}              change="↑ 0.4% vs last mo"                   color="bl" />
        </StatGrid>

        <Tabs tabs={TABS} active={tab} onChange={setTab} />

        {/* ════════ OVERVIEW ════════ */}
        {tab==='overview' && (
          <>
            {/* Affiliate cards grid */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:16, marginBottom:24 }}>
              {AFFILIATES.map(a => (
                <AffCard key={a.id} a={a} onView={()=>{ setSelected(a); setTab('performance'); }} />
              ))}
            </div>

            <TwoCol>
              {/* Revenue by channel */}
              <div className="cc">
                <div className="stl" style={{ marginBottom:14 }}>Affiliate-driven revenue by channel</div>
                {[
                  { ch:'Platform — Funded / Portfolio', rev:3420, pct:50, cls:'pu' },
                  { ch:'Whitelabel partner referrals',  rev:2750, pct:40, cls:'te' },
                  { ch:'Founders Uniform',              rev:1480, pct:22, cls:''   },
                  { ch:'Platform — The Nest',            rev:540,  pct:8,  cls:'pu' },
                  { ch:'Templates + Playbooks',         rev:490,  pct:7,  cls:'go' },
                ].map(r => (
                  <div key={r.ch} style={{ marginBottom:10 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, marginBottom:3 }}>
                      <span style={{ color:'var(--mu)' }}>{r.ch}</span>
                      <span style={{ fontWeight:600 }}>${r.rev.toLocaleString()}</span>
                    </div>
                    <ProgBar pct={r.pct} cls={r.cls} />
                  </div>
                ))}
              </div>

              {/* Payout summary */}
              <div className="cc">
                <div className="stl" style={{ marginBottom:14 }}>Commission summary — March 2026</div>
                {AFFILIATES.map(a => (
                  <div key={a.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'9px 0', borderBottom:'1px solid rgba(108,63,197,.06)' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                      <div style={{ width:28, height:28, borderRadius:'50%', background:a.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'#fff', flexShrink:0 }}>{a.initials}</div>
                      <div>
                        <div style={{ fontSize:12, fontWeight:500 }}>{a.name}</div>
                        <div style={{ fontSize:11, color:'var(--mu)' }}>{a.conversions} conv · {a.convRate} CVR</div>
                      </div>
                    </div>
                    <div style={{ textAlign:'right' }}>
                      <div style={{ fontWeight:700, fontSize:13, color: a.commissionPending>0 ? '#F59E0B' : '#16A34A' }}>
                        {a.commissionPending>0 ? `$${a.commissionPending} due` : 'All paid ✓'}
                      </div>
                      <div style={{ fontSize:11, color:'var(--mu)' }}>Earned: ${a.commissionEarned}</div>
                    </div>
                  </div>
                ))}
                {totalPending > 0 && (
                  <div style={{ marginTop:14, paddingTop:12, borderTop:'1px solid var(--bd)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:12, color:'var(--mu)' }}>Total pending</span>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <span style={{ fontFamily:'var(--pp)', fontWeight:700, fontSize:16, color:'#F59E0B' }}>${totalPending}</span>
                      <button className="bpr" style={{ height:28, fontSize:11 }} onClick={payAll} disabled={payingAll}>
                        {payingAll ? '...' : 'Pay now'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </TwoCol>

            {/* Link generator */}
            <div className="ss">
              <div className="ssh">
                <h3>Quick link generator</h3>
                <p>Create trackable affiliate URLs for any channel or campaign</p>
              </div>
              <div className="ssb">
                <div className="fr">
                  <div className="fg">
                    <label>Affiliate</label>
                    <select value={linkAffId} onChange={e=>setLinkAffId(e.target.value)}>
                      {AFFILIATES.map(a=><option key={a.id} value={a.id}>{a.name} ({a.code})</option>)}
                    </select>
                  </div>
                  <div className="fg">
                    <label>Channel / placement</label>
                    <select value={linkChan} onChange={e=>setLinkChan(e.target.value)}>
                      {['Twitter','Instagram','TikTok','YouTube','LinkedIn','Newsletter','Podcast','Blog','SMS','Other'].map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div className="fr">
                  <div className="fg">
                    <label>Link label (internal reference)</label>
                    <input value={linkLabel} onChange={e=>setLinkLabel(e.target.value)} placeholder="e.g. April newsletter drop, SXSW booth QR" />
                  </div>
                  <div className="fg" style={{ justifyContent:'flex-end' }}>
                    <label>&nbsp;</label>
                    <button className="bpr" onClick={generateLink} disabled={generating}>
                      {generating ? 'Generating...' : '⚡ Generate link'}
                    </button>
                  </div>
                </div>
                {genLink && (
                  <div style={{ padding:'12px 14px', background:'var(--pl)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
                    <span style={{ fontFamily:'monospace', fontSize:11, color:'var(--pu)', wordBreak:'break-all', flex:1 }}>{genLink}</span>
                    <div style={{ display:'flex', gap:6, flexShrink:0 }}>
                      <button className="bot" style={{ height:28, fontSize:11 }} onClick={()=>{ navigator.clipboard?.writeText(genLink); toast('Copied!'); }}>Copy</button>
                      <button className="bot" style={{ height:28, fontSize:11 }} onClick={()=>toast('Link saved to affiliate profile')}>Save</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* ════════ ALL AFFILIATES ════════ */}
        {tab==='affiliates' && (
          <>
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:14 }}>
              <button className="bpr" onClick={()=>toast('Opening invite form...')}>+ Add affiliate</button>
            </div>
            <div className="tc">
              <table>
                <thead>
                  <tr>
                    <th style={{width:'22%'}}>Affiliate</th>
                    <th style={{width:'10%'}}>Code</th>
                    <th style={{width:'7%'}}>Tier</th>
                    <th style={{width:'7%'}}>Clicks</th>
                    <th style={{width:'7%'}}>Conv.</th>
                    <th style={{width:'7%'}}>CVR</th>
                    <th style={{width:'9%'}}>Revenue</th>
                    <th style={{width:'9%'}}>Earned</th>
                    <th style={{width:'9%'}}>Pending</th>
                    <th style={{width:'9%'}}>Status</th>
                    <th style={{width:'9%'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {AFFILIATES.map(a=>(
                    <tr key={a.id}>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                          <div style={{ width:30, height:30, borderRadius:'50%', background:a.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'#fff', flexShrink:0 }}>{a.initials}</div>
                          <div>
                            <div style={{ fontSize:12, fontWeight:500 }}>{a.name}</div>
                            <div style={{ fontSize:11, color:'var(--mu)' }}>{a.sub}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontFamily:'monospace', fontSize:10, color:'var(--pu)', fontWeight:700 }}>{a.code}</td>
                      <td><span className={`bdg ${TIER_CLS[a.tier]}`}>{a.tier}</span></td>
                      <td>{a.clicks.toLocaleString()}</td>
                      <td>{a.conversions}</td>
                      <td style={{ fontWeight:600 }}>{a.convRate}</td>
                      <td style={{ fontWeight:600 }}>${a.revenue.toLocaleString()}</td>
                      <td style={{ color:'#16A34A', fontWeight:600 }}>${a.commissionEarned}</td>
                      <td style={{ color: a.commissionPending>0 ? '#F59E0B' : 'var(--mu)', fontWeight: a.commissionPending>0 ? 700 : 400 }}>
                        {a.commissionPending>0 ? `$${a.commissionPending}` : '—'}
                      </td>
                      <td><span className={`bdg ${STATUS_CLS[a.status]}`}>{a.status}</span></td>
                      <td>
                        <div style={{ display:'flex', gap:4 }}>
                          <button className="bot" style={{ height:26, fontSize:10 }} onClick={()=>{ setSelected(a); setTab('performance'); }}>View</button>
                          {a.commissionPending>0 && (
                            <button className="bpr" style={{ height:26, fontSize:10 }} onClick={()=>toast(`Paying $${a.commissionPending} to ${a.name}...`)}>Pay</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ════════ PERFORMANCE ════════ */}
        {tab==='performance' && (
          <>
            {/* Affiliate selector pills */}
            <div style={{ display:'flex', gap:8, marginBottom:20, flexWrap:'wrap' }}>
              {AFFILIATES.map(a=>(
                <button key={a.id} onClick={()=>setSelected(a)} style={{
                  padding:'6px 14px', borderRadius:20, fontSize:12, fontWeight:500, cursor:'pointer',
                  border:`1.5px solid ${selected?.id===a.id ? a.color : 'var(--bd)'}`,
                  background: selected?.id===a.id ? a.color+'18' : '#fff',
                  color: selected?.id===a.id ? a.color : 'var(--mu)',
                  display:'flex', alignItems:'center', gap:7, transition:'all .15s',
                }}>
                  <div style={{ width:20, height:20, borderRadius:'50%', background:a.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:9, fontWeight:700, color:'#fff' }}>{a.initials}</div>
                  {a.name}
                </button>
              ))}
            </div>

            {selected ? (
              <>
                <StatGrid cols={5}>
                  <StatCard label="Total clicks"     value={selected.clicks.toLocaleString()}          change={`${selected.convRate} CVR`}                                    color="pu" />
                  <StatCard label="Conversions"      value={String(selected.conversions)}               change={`$${(selected.revenue/selected.conversions).toFixed(0)} avg`} color="go" />
                  <StatCard label="Revenue driven"   value={`$${selected.revenue.toLocaleString()}`}   change={`${selected.commissionRate}% commission rate`}                 color="gr" />
                  <StatCard label="Commission earned" value={`$${selected.commissionEarned}`}           change={`$${selected.commissionPaid} paid`}                           color="bl" />
                  <StatCard label="Pending"          value={`$${selected.commissionPending}`}           change={selected.commissionPending>0?'Due now':'All paid'} color={selected.commissionPending>0?'re':'gr'} />
                </StatGrid>

                <TwoCol>
                  {/* Monthly clicks chart */}
                  <div className="cc">
                    <div className="stl" style={{ marginBottom:4 }}>Monthly clicks — {selected.name}</div>
                    <div style={{ fontSize:11, color:'var(--mu)', marginBottom:12 }}>{selected.monthlyClicks.reduce((s,v)=>s+v,0).toLocaleString()} total clicks across all links</div>
                    <div style={{ display:'flex', alignItems:'flex-end', gap:6, height:90 }}>
                      {selected.monthlyClicks.map((v,i)=>{
                        const max = Math.max(...selected.monthlyClicks,1)
                        return (
                          <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3, height:'100%', justifyContent:'flex-end' }}>
                            <div style={{ fontSize:9, color:'var(--mu)' }}>{v>0?v:''}</div>
                            <div style={{ width:'100%', borderRadius:'3px 3px 0 0', height:`${Math.round((v/max)*100)}%`, minHeight:v>0?3:0, background:i===selected.monthlyClicks.length-1?selected.color:selected.color+'55', transition:'height .3s' }} />
                          </div>
                        )
                      })}
                    </div>
                    <div style={{ display:'flex', gap:4, marginTop:6 }}>
                      {MONTHS.map(m=><span key={m} style={{ flex:1, textAlign:'center', fontSize:9, color:'var(--mu)' }}>{m}</span>)}
                    </div>
                  </div>

                  {/* Monthly revenue chart */}
                  <div className="cc">
                    <div className="stl" style={{ marginBottom:4 }}>Monthly revenue driven — {selected.name}</div>
                    <div style={{ fontSize:11, color:'var(--mu)', marginBottom:12 }}>${selected.monthlyRevenue.reduce((s,v)=>s+v,0).toLocaleString()} total revenue · ${selected.commissionEarned} commission</div>
                    <div style={{ display:'flex', alignItems:'flex-end', gap:6, height:90 }}>
                      {selected.monthlyRevenue.map((v,i)=>{
                        const max = Math.max(...selected.monthlyRevenue,1)
                        return (
                          <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3, height:'100%', justifyContent:'flex-end' }}>
                            <div style={{ fontSize:9, color:'var(--mu)' }}>{v>0?`$${v}`:''}</div>
                            <div style={{ width:'100%', borderRadius:'3px 3px 0 0', height:`${Math.round((v/max)*100)}%`, minHeight:v>0?3:0, background:i===selected.monthlyRevenue.length-1?'#22C55E':'#22C55E55', transition:'height .3s' }} />
                          </div>
                        )
                      })}
                    </div>
                    <div style={{ display:'flex', gap:4, marginTop:6 }}>
                      {MONTHS.map(m=><span key={m} style={{ flex:1, textAlign:'center', fontSize:9, color:'var(--mu)' }}>{m}</span>)}
                    </div>
                  </div>
                </TwoCol>

                {/* Tracked links table */}
                <div className="ss">
                  <div className="ssh" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <div>
                      <h3>Tracked links — {selected.name}</h3>
                      <p>{selected.links.length} links · {selected.clicks.toLocaleString()} total clicks</p>
                    </div>
                    <button className="bpr" style={{ height:28, fontSize:11 }} onClick={()=>{ setTab('overview'); setTimeout(()=>setLinkAffId(selected.id),50); }}>+ New link</button>
                  </div>
                  <div className="ssb" style={{ padding:0 }}>
                    <table style={{ width:'100%', borderCollapse:'collapse' }}>
                      <thead>
                        <tr>
                          {['Label','Channel','Tracking URL','Clicks','Conv.','Created'].map(h=>(
                            <th key={h} style={{ textAlign:'left', padding:'10px 14px', fontSize:10, fontWeight:600, color:'var(--mu)', textTransform:'uppercase', letterSpacing:'.06em', background:'#FAFAF9', borderBottom:'1px solid var(--bd)' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {selected.links.map(l=>(
                          <tr key={l.id}>
                            <td style={{ padding:'11px 14px', fontSize:12, fontWeight:500, borderBottom:'1px solid rgba(108,63,197,.06)' }}>{l.label}</td>
                            <td style={{ padding:'11px 14px', borderBottom:'1px solid rgba(108,63,197,.06)' }}><span className="bdg pu">{l.channel}</span></td>
                            <td style={{ padding:'11px 14px', borderBottom:'1px solid rgba(108,63,197,.06)' }}>
                              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                                <span style={{ fontFamily:'monospace', fontSize:10, color:'var(--mu)', flex:1 }}>{l.url.replace('https://foundersnest.io','fnest.io')}</span>
                                <button className="bot" style={{ height:22, fontSize:10, flexShrink:0 }} onClick={()=>{ navigator.clipboard?.writeText(l.url); toast('Copied'); }}>Copy</button>
                              </div>
                            </td>
                            <td style={{ padding:'11px 14px', fontWeight:600, borderBottom:'1px solid rgba(108,63,197,.06)' }}>{l.clicks.toLocaleString()}</td>
                            <td style={{ padding:'11px 14px', color:'#16A34A', fontWeight:600, borderBottom:'1px solid rgba(108,63,197,.06)' }}>{l.conv}</td>
                            <td style={{ padding:'11px 14px', color:'var(--mu)', fontSize:11, borderBottom:'1px solid rgba(108,63,197,.06)' }}>{l.createdAt}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ padding:'64px 0', textAlign:'center', color:'var(--mu)', fontSize:13 }}>
                Select an affiliate above to view their performance data, charts, and tracked links.
              </div>
            )}
          </>
        )}

        {/* ════════ PAYOUTS ════════ */}
        {tab==='payouts' && (
          <>
            <StatGrid cols={4}>
              <StatCard label="Pending payouts"  value={`$${totalPending}`} change={`${pendingPayouts.length} affiliates`}    color={totalPending>0?'re':'gr'} />
              <StatCard label="Paid this month"  value="$651"               change="Sarah · Tyler · Marcus"                    color="gr" />
              <StatCard label="Paid all time"    value="$1,313"             change="Since launch"                              color="bl" />
              <StatCard label="Next payout date" value="Apr 1, 2026"        change="Monthly · 1st of each month"               color="pu" />
            </StatGrid>

            {pendingPayouts.length > 0 && (
              <div style={{ background:'var(--gl)', border:'1px solid rgba(200,169,74,.3)', borderRadius:12, padding:'14px 18px', marginBottom:18, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div>
                  <div style={{ fontWeight:600, fontSize:13 }}>{pendingPayouts.length} pending payouts · total ${totalPending}</div>
                  <div style={{ fontSize:12, color:'var(--mu)', marginTop:2 }}>
                    {pendingPayouts.map(p=>`${p.affiliateName} ($${p.amount})`).join(' · ')}
                  </div>
                </div>
                <button className="bpr" onClick={payAll} disabled={payingAll}>
                  {payingAll ? 'Processing...' : `Pay all · $${totalPending}`}
                </button>
              </div>
            )}

            <FilterChips options={['All','Pending','Paid','Processing','Failed']} active={payFilter} onChange={setPayFilter} />

            <div className="tc">
              <table>
                <thead>
                  <tr>
                    <th style={{width:'18%'}}>Affiliate</th>
                    <th style={{width:'11%'}}>Period</th>
                    <th style={{width:'8%'}}>Conv.</th>
                    <th style={{width:'11%'}}>Revenue</th>
                    <th style={{width:'7%'}}>Rate</th>
                    <th style={{width:'9%'}}>Amount</th>
                    <th style={{width:'13%'}}>Method</th>
                    <th style={{width:'11%'}}>Paid date</th>
                    <th style={{width:'9%'}}>Status</th>
                    <th style={{width:'9%'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPay.map(p=>(
                    <tr key={p.id}>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div style={{ width:26, height:26, borderRadius:'50%', background:p.affiliateColor, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:'#fff', flexShrink:0 }}>{p.affiliateInitials}</div>
                          <span style={{ fontSize:12, fontWeight:500 }}>{p.affiliateName}</span>
                        </div>
                      </td>
                      <td style={{ color:'var(--mu)', fontSize:11 }}>{p.period}</td>
                      <td>{p.conversions}</td>
                      <td style={{ fontWeight:500 }}>${p.revenue.toLocaleString()}</td>
                      <td style={{ color:'var(--mu)' }}>{p.commissionRate}%</td>
                      <td style={{ fontWeight:700, color:p.status==='Pending'?'#F59E0B':'#16A34A' }}>${p.amount}</td>
                      <td style={{ fontSize:11, color:'var(--mu)' }}>{p.method}</td>
                      <td style={{ fontSize:11, color:'var(--mu)' }}>{p.paidDate??'—'}</td>
                      <td><span className={`bdg ${PAY_CLS[p.status]??'gray'}`}>{p.status}</span></td>
                      <td>
                        {p.status==='Pending' && (
                          <button className="bpr" style={{ height:26, fontSize:10 }} onClick={()=>toast(`Paying $${p.amount} to ${p.affiliateName}...`)}>Pay</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ════════ APPLICATIONS ════════ */}
        {tab==='applications' && (
          <>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
              <FilterChips options={['All','Pending','Approved','Rejected']} active={appFilter} onChange={setAppFilter} />
              <button className="bpr" onClick={()=>toast('Opening invite form...')}>+ Invite directly</button>
            </div>

            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {filteredApp.map(a=>(
                <div key={a.id} className="ss" style={{ marginBottom:0 }}>
                  <div className="ssh" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ width:34, height:34, borderRadius:'50%', background:a.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, color:'#fff', flexShrink:0 }}>{a.initials}</div>
                      <div>
                        <h3>{a.name}</h3>
                        <p>
                          {a.email} · <span style={{ color:'var(--pu)', cursor:'pointer' }} onClick={()=>toast(`Opening ${a.website}...`)}>{a.website}</span>
                        </p>
                      </div>
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span className="bdg pu">{a.audienceType}</span>
                      <span style={{ fontSize:11, color:'var(--mu)', fontWeight:500 }}>{a.audienceSize.toLocaleString()} audience</span>
                      <span className={`bdg ${APP_CLS[a.status]}`}>{a.status}</span>
                    </div>
                  </div>
                  <div className="ssb">
                    <p style={{ fontSize:13, color:'var(--tx)', lineHeight:1.65, marginBottom:14 }}>{a.description}</p>
                    <div style={{ fontSize:11, color:'var(--mu)', marginBottom:14 }}>Applied {a.appliedDate}</div>
                    {a.status==='Pending' && (
                      <div style={{ display:'flex', gap:8 }}>
                        <button className="bpr" style={{ height:30, fontSize:11 }} onClick={()=>toast(`${a.name} approved · welcome email sent`)}>✓ Approve</button>
                        <button className="bot" style={{ height:30, fontSize:11 }} onClick={()=>toast(`${a.name} rejected`)}>✕ Reject</button>
                        <button className="bot" style={{ height:30, fontSize:11 }} onClick={()=>toast(`Follow-up sent to ${a.email}`)}>💬 Follow up</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ════════ SETTINGS ════════ */}
        {tab==='settings' && (
          <>
            {/* Commission rates */}
            <div className="ss">
              <div className="ssh">
                <h3>Commission rates by channel</h3>
                <p>Standard tier rates — Plus adds +1%, VIP adds +2% across all channels</p>
              </div>
              <div className="ssb" style={{ padding:0 }}>
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <thead>
                    <tr>
                      {['Channel','Rate','Description','Min payout',''].map(h=>(
                        <th key={h} style={{ textAlign:'left', padding:'10px 14px', fontSize:10, fontWeight:600, color:'var(--mu)', textTransform:'uppercase', letterSpacing:'.06em', background:'#FAFAF9', borderBottom:'1px solid var(--bd)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMMISSION_RATES.map((r,i)=>(
                      <tr key={i}>
                        <td style={{ padding:'12px 14px', fontSize:12, fontWeight:500, borderBottom:'1px solid rgba(108,63,197,.06)' }}>{r.channel}</td>
                        <td style={{ padding:'12px 14px', borderBottom:'1px solid rgba(108,63,197,.06)' }}>
                          <span style={{ fontFamily:'var(--pp)', fontWeight:700, fontSize:18, color:'var(--pu)' }}>{r.rate}%</span>
                        </td>
                        <td style={{ padding:'12px 14px', fontSize:12, color:'var(--mu)', borderBottom:'1px solid rgba(108,63,197,.06)' }}>{r.description}</td>
                        <td style={{ padding:'12px 14px', fontSize:12, borderBottom:'1px solid rgba(108,63,197,.06)' }}>${r.minPayout}</td>
                        <td style={{ padding:'12px 14px', borderBottom:'1px solid rgba(108,63,197,.06)' }}>
                          <button className="bot" style={{ height:26, fontSize:11 }} onClick={()=>toast(`Editing ${r.channel}...`)}>Edit</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tier rules */}
            <div className="ss">
              <div className="ssh"><h3>Affiliate tier rules</h3><p>Automatic promotion thresholds</p></div>
              <div className="ssb">
                {[
                  { tier:'Standard', badge:'gray', desc:'All new affiliates start here',                                bonus:'Base rate only'       },
                  { tier:'Plus',     badge:'go',   desc:'10+ conversions OR $1,000+ revenue driven in any month',       bonus:'+1% on all channels' },
                  { tier:'VIP',      badge:'pu',   desc:'25+ conversions OR $2,500+ revenue · or manual assignment',    bonus:'+2% on all channels' },
                ].map(t=>(
                  <div key={t.tier} className="tr">
                    <div className="tri">
                      <h4 style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <span className={`bdg ${t.badge}`}>{t.tier}</span>{t.desc}
                      </h4>
                      <p>Bonus: {t.bonus}</p>
                    </div>
                    <button className="bot" style={{ height:26, fontSize:11 }} onClick={()=>toast(`Editing ${t.tier} threshold...`)}>Edit</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Programme config */}
            <div className="ss">
              <div className="ssh"><h3>Programme settings</h3></div>
              <div className="ssb">
                <div className="fr">
                  <div className="fg"><label>Cookie window (days)</label><input defaultValue="30" type="number" /></div>
                  <div className="fg"><label>Payout schedule</label><select><option>Monthly (1st)</option><option>Weekly</option><option>Manual</option></select></div>
                </div>
                <div className="fr">
                  <div className="fg"><label>Minimum payout ($)</label><input defaultValue="25" type="number" /></div>
                  <div className="fg"><label>Default payout method</label><select><option>Stripe Connect</option><option>Bank transfer</option><option>PayPal</option></select></div>
                </div>
                <div className="fr">
                  <div className="fg"><label>Attribution model</label><select><option>Last click</option><option>First click</option><option>Linear</option></select></div>
                  <div className="fg"><label>Self-referral</label><select><option>Not allowed (blocked)</option><option>Allowed</option></select></div>
                </div>
                <button className="bpr" onClick={()=>toast('Settings saved')}>Save settings</button>
              </div>
            </div>
          </>
        )}

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
