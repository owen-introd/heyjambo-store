// src/whitelabel/pages/OnboardingPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, Skeleton, Toast } from '@/pods/ui'
import { useWLOnboarding } from '@/whitelabel/hooks'
import { WL_ONBOARDING } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'
import { useToast } from '@/admin/hooks'

const STEP_LABELS = ['Account created', 'Branding uploaded', 'DNS setup', 'Feature config', 'Go live']

function StepDot({ step, currentStep, blockedStep }: { step: number; currentStep: number; blockedStep?: number }) {
  const isBlocked  = step === blockedStep
  const isDone     = step < currentStep && step !== blockedStep
  const isCurrent  = step === currentStep && !isBlocked
  const isPending  = step > currentStep

  let bg = '#F3F4F6', color = '#9CA3AF', content: React.ReactNode = step.toString()
  let border = 'none'

  if (isDone)    { bg='#DCFCE7'; color='#166534'; content='✓' }
  else if (isBlocked) { bg='#FEF3EE'; border='2px solid var(--or)'; color='var(--or)'; content='!' }
  else if (isCurrent) { bg='var(--pl)'; border='2px solid var(--pu)'; color='var(--pu)' }

  return (
    <div style={{ textAlign:'center' }}>
      <div style={{ width:32, height:32, borderRadius:'50%', background:bg, border, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 6px', fontSize:12, fontWeight:700, color }}>{content}</div>
      <div style={{ fontSize:10, fontWeight: (isDone||isCurrent||isBlocked) ? 600 : 500, color: isDone ? '#166534' : isBlocked ? 'var(--or)' : isCurrent ? 'var(--pu)' : 'var(--mu)' }}>{STEP_LABELS[step-1]}</div>
    </div>
  )
}

export default function OnboardingPage() {
  const live = useWLOnboarding()
  const { data, loading, recheckDns, sendInstructions } = withMockFallback(live, WL_ONBOARDING) as any
  const { toast, msg, visible } = useToast()

  const PLAN_CLS = { starter:'pu', growth:'go', enterprise:'dark', custom:'teal' } as const

  return (
    <>
      <AdminTopbar title="Partner Onboarding" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Partner Onboarding</div><div className="ps">3 partners in progress — track setup completion</div></div>
          <button className="bpr">+ Invite Partner</button>
        </div>
        <StatGrid cols={4}>
          <StatCard label="In Onboarding"    value="3"       change="Avg 6.2 days to live"  color="pu" changeCls="muted" />
          <StatCard label="Completed (30d)"  value="4"       change="↑ 2 vs last month"     color="go" />
          <StatCard label="Avg Time to Live" value="6.2 days" change="↓ 1.4 days improved"  color="gr" />
          <StatCard label="Blocked"          value="1"       change="DNS issue — ClimateLaunch" color="re" changeCls="neg" />
        </StatGrid>

        {loading ? <Skeleton rows={6} /> : (data ?? []).map((p: any) => (
          <div className="ss" key={p.partnerId}>
            <div className="ssh" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div>
                <h3>{p.partnerName}</h3>
                <p><span className={`bdg ${PLAN_CLS[p.plan as keyof typeof PLAN_CLS] ?? 'gray'}`}>{p.plan}</span> · Started {p.startDate}</p>
              </div>
              <span className={`bdg ${p.status === 'Blocked' ? 'red' : p.status === 'Active' ? 'pu' : 'gray'}`}>
                {p.status === 'Blocked' ? 'Blocked' : `Step ${p.currentStep} of 5`}
              </span>
            </div>
            <div className="ssb">
              <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:12 }}>
                {[1,2,3,4,5].map(s => (
                  <StepDot key={s} step={s} currentStep={p.currentStep} blockedStep={p.blockedStep} />
                ))}
              </div>
              {p.blockReason && (
                <div style={{ marginTop:14, padding:'10px 14px', background:'#FEF3EE', borderRadius:8, fontSize:12, color:'#9A3412' }}>
                  {p.blockReason}
                </div>
              )}
              {p.blockedStep && (
                <div style={{ marginTop:12, display:'flex', gap:8 }}>
                  <button className="bpr" style={{ height:30, fontSize:11 }} onClick={async () => { await recheckDns?.(p.partnerId); toast('Re-checking DNS...'); }}>Re-check DNS</button>
                  <button className="bot" style={{ height:30, fontSize:11 }} onClick={async () => { await sendInstructions?.(p.partnerId); toast('Instructions sent'); }}>Send instructions</button>
                </div>
              )}
            </div>
          </div>
        ))}

        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
