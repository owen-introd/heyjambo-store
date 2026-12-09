// src/whitelabel/pages/SettingsPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { Toggle, Section, Tabs, Toast } from '@/pods/ui'
import { useToast } from '@/admin/hooks'

const MAIN_TABS = [
  { id:'plans',         label:'Plan Tiers'     },
  { id:'defaults',      label:'Default Config' },
  { id:'notifications', label:'Notifications'  },
  { id:'integrations',  label:'Integrations'   },
]

function PlansTab({ onSave }: { onSave: () => void }) {
  const fields: [string, string][] = [
    ['Starter plan',         '$199/mo — up to 100 members'],
    ['Growth plan',          '$499/mo — up to 500 members'],
    ['Enterprise plan',      '$999/mo+ — unlimited members'],
    ['Custom plan',          'Custom pricing — contact sales'],
    ['Overage charge',       '$2.50/mo over limit'],
    ['Annual discount',      '20% off (2 months free)'],
  ]
  return (
    <Section head="Whitelabel plan pricing" headRight={<p style={{fontSize:11,color:'var(--mu)'}}>Partner-facing subscription tiers</p>}>
      <div className="fr">
        {fields.map(([l,v]) => <div key={l} className="fg"><label>{l}</label><input defaultValue={v} /></div>)}
      </div>
    </Section>
  )
}

function DefaultsTab() {
  const items = [
    { label:'Auto-provision on payment',          sub:'Instantly create partner environment after subscription confirmed' },
    { label:'Send welcome email to partner admin', sub:'Trigger onboarding sequence on account creation' },
    { label:'Enforce email domain restriction',    sub:'Optionally restrict member sign-ups to partner domain' },
    { label:'Show FoundersNest branding (non-Enterprise)', sub:'Starter and Growth plans show powered-by footer' },
  ]
  const [states, setStates] = useState([true, true, false, true])
  return (
    <Section head="Default partner configuration" headRight={<p style={{fontSize:11,color:'var(--mu)'}}>Applied to all new partners on signup</p>}>
      {items.map((n,i) => (
        <div className="tr" key={n.label}>
          <div className="tri"><h4>{n.label}</h4><p>{n.sub}</p></div>
          <Toggle on={states[i]} onChange={v => setStates(s => s.map((x,j) => j===i?v:x))} />
        </div>
      ))}
    </Section>
  )
}

function NotificationsTab() {
  const items = [
    { label:'New partner signup',              sub:'Alert Owento when a new whitelabel partner subscribes' },
    { label:'Onboarding completion',           sub:'Notify when a partner goes live' },
    { label:'DNS / SSL issue detected',        sub:'Immediate alert on certificate or domain failure' },
    { label:'Member seat limit reached',       sub:'Alert partner and admin when seat cap is hit' },
    { label:'Payment overdue (7d)',            sub:'Alert and trigger dunning sequence' },
    { label:'Support ticket opened (urgent)',  sub:'Immediate Slack ping for urgent tier tickets' },
    { label:'Partner churn risk (usage <20%)', sub:'Weekly digest of at-risk accounts' },
  ]
  const [states, setStates] = useState(items.map(() => true))
  return (
    <Section head="Admin alert rules">
      {items.map((n,i) => (
        <div className="tr" key={n.label}>
          <div className="tri"><h4>{n.label}</h4><p>{n.sub}</p></div>
          <Toggle on={states[i]} onChange={v => setStates(s => s.map((x,j) => j===i?v:x))} />
        </div>
      ))}
    </Section>
  )
}

function IntegrationsTab() {
  const items = [
    { label:'Stripe',      sub:'Partner subscription billing and invoicing',               on:true  },
    { label:'Vercel',      sub:'Automatic subdomain + custom domain provisioning',          on:true  },
    { label:'Cloudflare',  sub:'DNS management, SSL certificates, DDoS protection',        on:true  },
    { label:'Supabase',    sub:'Per-partner isolated database environments',                on:true  },
    { label:'Customer.io', sub:'Partner admin + member onboarding email sequences',        on:true  },
    { label:'Intercom',    sub:'Embedded support widget for partner portals',               on:false },
  ]
  const [states, setStates] = useState(items.map(i => i.on))
  return (
    <Section head="Partner infrastructure integrations">
      {items.map((n,i) => (
        <div className="tr" key={n.label}>
          <div className="tri"><h4>{n.label}</h4><p>{n.sub}</p></div>
          <Toggle on={states[i]} onChange={v => setStates(s => s.map((x,j) => j===i?v:x))} />
        </div>
      ))}
    </Section>
  )
}

export default function WLSettingsPage() {
  const [tab, setTab] = useState('plans')
  const { toast, msg, visible } = useToast()

  return (
    <>
      <AdminTopbar title="Settings" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Partner Program Settings</div><div className="ps">Global configuration for the whitelabel program</div></div>
          <button className="bpr" onClick={() => toast('Changes saved')}>Save Changes</button>
        </div>
        <Tabs tabs={MAIN_TABS} active={tab} onChange={setTab} />
        {tab === 'plans'         && <PlansTab onSave={() => toast('Plans saved')} />}
        {tab === 'defaults'      && <DefaultsTab />}
        {tab === 'notifications' && <NotificationsTab />}
        {tab === 'integrations'  && <IntegrationsTab />}
        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
