// src/app/onboarding/page.tsx
// Standalone member onboarding wizard at /onboarding
// 5 steps: profile → plan → first grant search → template/playbook → dashboard intro
'use client'
import { useState } from 'react'

const STAGES   = ['idea','pre-seed','seed','series a+']
const INDUSTRIES = ['SaaS / Tech','Climate / DeepTech','HealthTech','EdTech','Consumer','FinTech','Social Impact','Other']
const GOALS    = ['Get funded','Hire my first team','Launch GTM','Do everything']

const PLANS = [
  {
    id:'nest', name:'The Nest', price:'$29.99/mo', color:'#6C3FC5',
    features:['Grant discovery engine','5 templates included','Community access','Email support'],
    badge:null,
  },
  {
    id:'funded', name:'Funded', price:'$99.99/mo', color:'#C8A94A',
    features:['Everything in Nest','All 10 templates','All 4 playbooks','AI funding assistant','Priority support'],
    badge:'Most popular',
  },
  {
    id:'portfolio', name:'Portfolio', price:'$249.99/mo', color:'#0F7B6C',
    features:['Everything in Funded','Unlimited AI queries','Concierge onboarding','Dedicated CSM','SLA guarantee'],
    badge:null,
  },
]

const GRANTS = [
  { name:'SBIR Phase I — NSF',           amount:'Up to $275,000', deadline:'Apr 30, 2026', match:98, type:'Federal'   },
  { name:'Google.org Impact Challenge',  amount:'Up to $150,000', deadline:'May 15, 2026', match:94, type:'Corporate' },
  { name:'Founders of the Future Grant', amount:'Up to $50,000',  deadline:'Jun 01, 2026', match:91, type:'Foundation'},
]

const RECOMMENDATIONS: Record<string, {templates: string[]; playbooks: string[]}> = {
  'Get funded':      { templates:['Pitch Deck Kit','Investor Outreach Kit'], playbooks:['Fundraising Playbook']       },
  'Hire my first team': { templates:['Hiring Plan Builder','Cap Table Template'], playbooks:['Hiring Playbook']       },
  'Launch GTM':      { templates:['Go-To-Market Planner','Cold Email Sequences'], playbooks:['GTM Playbook']          },
  'Do everything':   { templates:['Startup Grant Database','Pitch Deck Kit'],    playbooks:['Fundraising Playbook']   },
}

const STEP_LABELS = ['Your profile','Choose plan','First grants','Your toolkit','You\'re in!']

export default function OnboardingWizard() {
  const [step, setStep]       = useState(1)
  const [profile, setProfile] = useState({ name:'', company:'', stage:'seed', industry:'SaaS / Tech', goal:'Get funded' })
  const [plan, setPlan]       = useState('funded')
  const [saved, setSaved]     = useState<string[]>([])
  const [confetti, setConfetti] = useState(false)

  const recs = RECOMMENDATIONS[profile.goal] ?? RECOMMENDATIONS['Get funded']

  const goNext = () => {
    if (step === 4) { setConfetti(true); setTimeout(() => setConfetti(false), 3000) }
    setStep(s => Math.min(s + 1, 5))
  }
  const goBack = () => setStep(s => Math.max(s - 1, 1))
  const toggleSaved = (item: string) =>
    setSaved(prev => prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item])

  const selectedPlan = PLANS.find(p => p.id === plan)!

  return (
    <div style={{
      minHeight:'100vh', background:'#FAFAF9',
      fontFamily:"'Poppins', sans-serif", color:'#2D2356',
      display:'flex', flexDirection:'column', alignItems:'center',
      padding:'32px 16px',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        input, select { font-family: inherit; }
        .ob-btn { height:42px; padding:0 24px; border-radius:10px; font-family:inherit; font-size:14px; font-weight:500; cursor:pointer; border:none; transition:all .15s; }
        .ob-btn-pri { background:#6C3FC5; color:#fff; }
        .ob-btn-pri:hover { background:#5730A8; }
        .ob-btn-out { background:#fff; color:#2D2356; border:1px solid rgba(108,63,197,.2); }
        .ob-btn-out:hover { background:#EDE8FA; color:#6C3FC5; border-color:#6C3FC5; }
        .ob-btn:disabled { opacity:.45; cursor:not-allowed; }
        .ob-input { height:42px; border:1.5px solid rgba(108,63,197,.2); border-radius:10px; padding:0 14px; font-size:14px; color:#2D2356; font-family:inherit; outline:none; background:#fff; width:100%; }
        .ob-input:focus { border-color:#6C3FC5; }
        .ob-select { height:42px; border:1.5px solid rgba(108,63,197,.2); border-radius:10px; padding:0 14px; font-size:14px; color:#2D2356; font-family:inherit; outline:none; background:#fff; width:100%; }
        .ob-label { font-size:12px; font-weight:600; color:#7B6FA0; margin-bottom:6px; display:block; }
        .ob-chip { padding:7px 16px; border-radius:20px; font-size:13px; font-weight:500; cursor:pointer; border:1.5px solid rgba(108,63,197,.2); background:#fff; color:#7B6FA0; transition:all .15s; }
        .ob-chip.active { background:#6C3FC5; color:#fff; border-color:#6C3FC5; }
        .ob-chip:hover:not(.active) { border-color:#6C3FC5; color:#6C3FC5; }
        @keyframes confettiFall { 0%{transform:translateY(-20px) rotate(0);opacity:1} 100%{transform:translateY(100vh) rotate(720deg);opacity:0} }
      `}</style>

      {/* Confetti */}
      {confetti && (
        <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:9999, overflow:'hidden' }}>
          {Array.from({length:60}).map((_,i) => (
            <div key={i} style={{
              position:'absolute', width:8, height:8, borderRadius:2,
              left:`${Math.random()*100}%`,
              background:['#6C3FC5','#C8A94A','#0F7B6C','#E67E22','#3B82F6'][i%5],
              animation:`confettiFall ${1.5 + Math.random()*1.5}s ${Math.random()*0.8}s forwards`,
            }} />
          ))}
        </div>
      )}

      {/* Logo */}
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:40 }}>
        <div style={{ width:36, height:36, borderRadius:9, background:'linear-gradient(135deg,#6C3FC5,#C8A94A)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:14, color:'#fff' }}>FN</div>
        <div style={{ fontWeight:700, fontSize:16 }}>FoundersNest</div>
      </div>

      {/* Progress bar */}
      <div style={{ width:'100%', maxWidth:640, marginBottom:36 }}>
        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
          {STEP_LABELS.map((l,i) => (
            <div key={l} style={{ textAlign:'center', flex:1 }}>
              <div style={{ width:28, height:28, borderRadius:'50%', margin:'0 auto 4px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700,
                background: i+1 < step ? '#6C3FC5' : i+1 === step ? '#EDE8FA' : '#F3F4F6',
                color: i+1 < step ? '#fff' : i+1 === step ? '#6C3FC5' : '#9CA3AF',
                border: i+1 === step ? '2px solid #6C3FC5' : 'none',
              }}>{i+1 < step ? '✓' : i+1}</div>
              <div style={{ fontSize:10, color: i+1 === step ? '#6C3FC5' : '#9CA3AF', fontWeight: i+1 === step ? 600 : 400 }}>{l}</div>
            </div>
          ))}
        </div>
        <div style={{ height:4, background:'#EDE8FA', borderRadius:2, overflow:'hidden' }}>
          <div style={{ height:'100%', borderRadius:2, background:'linear-gradient(90deg,#6C3FC5,#C8A94A)', width:`${((step-1)/4)*100}%`, transition:'width .4s ease' }} />
        </div>
      </div>

      {/* Card */}
      <div style={{ width:'100%', maxWidth:640, background:'#fff', borderRadius:20, border:'1px solid rgba(108,63,197,.12)', padding:'36px 40px', boxShadow:'0 4px 32px rgba(108,63,197,.08)' }}>

        {/* ── Step 1 — Profile ── */}
        {step === 1 && (
          <>
            <div style={{ fontWeight:700, fontSize:22, marginBottom:6 }}>Welcome to FoundersNest 👋</div>
            <div style={{ fontSize:14, color:'#7B6FA0', marginBottom:28 }}>Tell us about yourself — we'll personalise everything from here.</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
              <div><label className="ob-label">Your name</label><input className="ob-input" value={profile.name} onChange={e => setProfile(p=>({...p,name:e.target.value}))} placeholder="e.g. Priya Sharma" /></div>
              <div><label className="ob-label">Company / startup name</label><input className="ob-input" value={profile.company} onChange={e => setProfile(p=>({...p,company:e.target.value}))} placeholder="e.g. BuildFast AI" /></div>
            </div>
            <div style={{ marginBottom:16 }}>
              <label className="ob-label">What stage are you at?</label>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop:4 }}>
                {STAGES.map(s => <button key={s} className={`ob-chip${profile.stage===s?' active':''}`} onClick={()=>setProfile(p=>({...p,stage:s}))}>{s}</button>)}
              </div>
            </div>
            <div style={{ marginBottom:16 }}>
              <label className="ob-label">Industry</label>
              <select className="ob-select" value={profile.industry} onChange={e=>setProfile(p=>({...p,industry:e.target.value}))}>
                {INDUSTRIES.map(i=><option key={i}>{i}</option>)}
              </select>
            </div>
            <div style={{ marginBottom:28 }}>
              <label className="ob-label">What's your primary goal right now?</label>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop:4 }}>
                {GOALS.map(g => <button key={g} className={`ob-chip${profile.goal===g?' active':''}`} onClick={()=>setProfile(p=>({...p,goal:g}))}>{g}</button>)}
              </div>
            </div>
            <button className="ob-btn ob-btn-pri" onClick={goNext} disabled={!profile.name.trim() || !profile.company.trim()}>
              Continue →
            </button>
          </>
        )}

        {/* ── Step 2 — Plan ── */}
        {step === 2 && (
          <>
            <div style={{ fontWeight:700, fontSize:22, marginBottom:6 }}>Choose your plan</div>
            <div style={{ fontSize:14, color:'#7B6FA0', marginBottom:28 }}>
              Based on your stage ({profile.stage}), we recommend <strong style={{color:'#C8A94A'}}>Funded</strong>.
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14, marginBottom:28 }}>
              {PLANS.map(p => (
                <div
                  key={p.id}
                  onClick={() => setPlan(p.id)}
                  style={{
                    border:`2px solid ${plan===p.id ? p.color : 'rgba(108,63,197,.15)'}`,
                    borderRadius:14, padding:'18px 16px', cursor:'pointer',
                    background: plan===p.id ? p.color+'0d' : '#fff',
                    position:'relative', transition:'all .15s',
                  }}
                >
                  {p.badge && (
                    <div style={{ position:'absolute', top:-10, left:'50%', transform:'translateX(-50%)', background:p.color, color:'#fff', fontSize:10, fontWeight:700, padding:'2px 10px', borderRadius:20, whiteSpace:'nowrap' }}>{p.badge}</div>
                  )}
                  <div style={{ fontWeight:700, fontSize:14, color:p.color, marginBottom:4 }}>{p.name}</div>
                  <div style={{ fontWeight:700, fontSize:20, marginBottom:12 }}>{p.price}</div>
                  {p.features.map(f => (
                    <div key={f} style={{ fontSize:11, color:'#7B6FA0', marginBottom:5, display:'flex', gap:6 }}>
                      <span style={{ color:p.color }}>✓</span>{f}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button className="ob-btn ob-btn-out" onClick={goBack}>← Back</button>
              <button className="ob-btn ob-btn-pri" onClick={goNext}>
                Start with {selectedPlan.name} →
              </button>
            </div>
          </>
        )}

        {/* ── Step 3 — First grants ── */}
        {step === 3 && (
          <>
            <div style={{ fontWeight:700, fontSize:22, marginBottom:6 }}>Your first 3 grants 🎯</div>
            <div style={{ fontSize:14, color:'#7B6FA0', marginBottom:24 }}>
              Matched to your profile — <strong>{profile.industry}</strong>, <strong>{profile.stage}</strong> stage.
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:28 }}>
              {GRANTS.map((g,i) => (
                <div key={g.name} style={{ border:'1px solid rgba(108,63,197,.15)', borderRadius:12, padding:'16px 18px', display:'flex', alignItems:'center', gap:16, background: i===0 ? '#F8F7FC' : '#fff' }}>
                  <div style={{ width:42, height:42, borderRadius:10, background:'#EDE8FA', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:13, color:'#6C3FC5', flexShrink:0 }}>{g.match}%</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:14 }}>{g.name}</div>
                    <div style={{ fontSize:12, color:'#7B6FA0', marginTop:2 }}>{g.amount} · Deadline {g.deadline}</div>
                  </div>
                  <span style={{ padding:'3px 10px', borderRadius:20, fontSize:10, fontWeight:700, background: g.type==='Federal'?'#DBEAFE' : g.type==='Corporate'?'#FAF3DC':'#E0F5F1', color: g.type==='Federal'?'#1E40AF':g.type==='Corporate'?'#8B6B0A':'#0F7B6C' }}>{g.type}</span>
                </div>
              ))}
            </div>
            <div style={{ padding:'12px 16px', background:'#E0F5F1', borderRadius:10, fontSize:13, color:'#0F7B6C', marginBottom:24 }}>
              💡 <strong>{GRANTS.length} grants matched</strong> — the full engine has 500+ live grants. You'll see all of them in your dashboard.
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button className="ob-btn ob-btn-out" onClick={goBack}>← Back</button>
              <button className="ob-btn ob-btn-pri" onClick={goNext}>Save these and continue →</button>
            </div>
          </>
        )}

        {/* ── Step 4 — Template/Playbook ── */}
        {step === 4 && (
          <>
            <div style={{ fontWeight:700, fontSize:22, marginBottom:6 }}>Your starter toolkit 📦</div>
            <div style={{ fontSize:14, color:'#7B6FA0', marginBottom:24 }}>
              Based on your goal (<strong>{profile.goal}</strong>), we recommend these. Add to your library in one click.
            </div>
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:12, fontWeight:700, color:'#7B6FA0', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:10 }}>Templates</div>
              {recs.templates.map(t => (
                <div key={t} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 16px', border:`1px solid ${saved.includes(t)?'#22C55E':'rgba(108,63,197,.15)'}`, borderRadius:10, marginBottom:8, background: saved.includes(t)?'#F0FDF4':'#fff' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:32, height:32, borderRadius:8, background:'#FAF3DC', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>📄</div>
                    <div>
                      <div style={{ fontWeight:500, fontSize:13 }}>{t}</div>
                      <div style={{ fontSize:11, color:'#7B6FA0' }}>Template · $9.99 value · included in your plan</div>
                    </div>
                  </div>
                  <button className={`ob-btn ${saved.includes(t)?'ob-btn-out':'ob-btn-pri'}`} style={{height:32,fontSize:12,padding:'0 14px'}} onClick={()=>toggleSaved(t)}>
                    {saved.includes(t) ? '✓ Added' : 'Add'}
                  </button>
                </div>
              ))}
            </div>
            <div style={{ marginBottom:24 }}>
              <div style={{ fontSize:12, fontWeight:700, color:'#7B6FA0', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:10 }}>Playbooks</div>
              {recs.playbooks.map(p => (
                <div key={p} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 16px', border:`1px solid ${saved.includes(p)?'#22C55E':'rgba(108,63,197,.15)'}`, borderRadius:10, marginBottom:8, background: saved.includes(p)?'#F0FDF4':'#fff' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:32, height:32, borderRadius:8, background:'#E0F5F1', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>📖</div>
                    <div>
                      <div style={{ fontWeight:500, fontSize:13 }}>{p}</div>
                      <div style={{ fontSize:11, color:'#7B6FA0' }}>Playbook · $29.99 value · included in your plan</div>
                    </div>
                  </div>
                  <button className={`ob-btn ${saved.includes(p)?'ob-btn-out':'ob-btn-pri'}`} style={{height:32,fontSize:12,padding:'0 14px'}} onClick={()=>toggleSaved(p)}>
                    {saved.includes(p) ? '✓ Added' : 'Add'}
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button className="ob-btn ob-btn-out" onClick={goBack}>← Back</button>
              <button className="ob-btn ob-btn-pri" onClick={goNext}>
                {saved.length > 0 ? `Save ${saved.length} item${saved.length>1?'s':''} and finish →` : 'Skip for now →'}
              </button>
            </div>
          </>
        )}

        {/* ── Step 5 — You're in ── */}
        {step === 5 && (
          <div style={{ textAlign:'center' }}>
            <div style={{ fontSize:48, marginBottom:16 }}>🎉</div>
            <div style={{ fontWeight:700, fontSize:26, marginBottom:8 }}>You're in, {profile.name.split(' ')[0] || 'Founder'}!</div>
            <div style={{ fontSize:14, color:'#7B6FA0', marginBottom:32, lineHeight:1.6 }}>
              Your FoundersNest workspace is ready.<br />Here's what's waiting for you:
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:32 }}>
              {[
                { icon:'🎯', label:'Grants matched',       value:'3'                            },
                { icon:'📄', label:'Templates in library', value:String(saved.filter(s=>s.includes('Kit')||s.includes('Builder')||s.includes('Model')||s.includes('Sequences')||s.includes('Planner')||s.includes('Template')||s.includes('Database')||s.includes('Deck')||s.includes('Table')||s.includes('Outreach')).length + (saved.length > 0 ? recs.templates.filter(t=>saved.includes(t)).length : 0)) || String(recs.templates.length)  },
                { icon:'📖', label:'Playbooks saved',      value:String(recs.playbooks.filter(p=>saved.includes(p)).length) || '1' },
              ].map(c => (
                <div key={c.label} style={{ padding:'16px', background:'#F8F7FC', borderRadius:12, border:'1px solid rgba(108,63,197,.12)' }}>
                  <div style={{ fontSize:22, marginBottom:6 }}>{c.icon}</div>
                  <div style={{ fontWeight:700, fontSize:22, color:'#6C3FC5' }}>{c.value}</div>
                  <div style={{ fontSize:11, color:'#7B6FA0' }}>{c.label}</div>
                </div>
              ))}
            </div>
            <div style={{ padding:'12px 16px', background:'#EDE8FA', borderRadius:10, fontSize:13, color:'#6C3FC5', marginBottom:28, textAlign:'left' }}>
              📬 <strong>Welcome email sent</strong> — check your inbox for your first Customer.io onboarding sequence.
            </div>
            <a href="/admin" style={{ display:'inline-block' }}>
              <button className="ob-btn ob-btn-pri" style={{ width:'100%', fontSize:15, height:48 }}>
                Go to my dashboard →
              </button>
            </a>
          </div>
        )}
      </div>

      {/* Step indicator footer */}
      <div style={{ marginTop:24, fontSize:12, color:'#9CA3AF' }}>
        Step {step} of 5 · FoundersNest · Need help? jessica@foundersnest.io
      </div>
    </div>
  )
}
