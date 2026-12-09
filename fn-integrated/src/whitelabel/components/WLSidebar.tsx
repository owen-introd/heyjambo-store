// src/whitelabel/components/WLSidebar.tsx
'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'

const NAV = [
  {
    label: 'Overview',
    items: [
      { href:'/whitelabel',           label:'Overview',       badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="1" width="6" height="6" rx="1.5"/><rect x="9" y="1" width="6" height="6" rx="1.5"/><rect x="1" y="9" width="6" height="6" rx="1.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/></svg> },
      { href:'/whitelabel/revenue',   label:'Revenue & Billing', badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="1,11 5,7 8,9 15,3"/><polyline points="10,3 15,3 15,8"/></svg> },
    ],
  },
  {
    label: 'Analytics',
    items: [
      { href:'/whitelabel/analytics',   label:'Analytics',         badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="1,11 5,7 8,9 15,3"/><polyline points="10,3 15,3 15,8"/></svg> },
      { href:'/whitelabel/commissions', label:'Commissions',       badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 5v3l2 2"/></svg> },
      { href:'/whitelabel/comms',       label:'Comms Hub',         badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 3h14v10H1z"/><path d="M1 3l7 6 7-6"/></svg> },
      { href:'/whitelabel/contracts',   label:'Contracts',         badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 2h10v12H3z"/><path d="M6 5h4M6 8h4M6 11h2"/></svg> },
    ],
  },
  {
    label: 'Partners',
    items: [
      { href:'/whitelabel/partners',   label:'All Partners',        badge:'14',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="3" width="14" height="10" rx="2"/><path d="M5 3V2M11 3V2M1 7h14"/></svg> },
      { href:'/whitelabel/onboarding', label:'Onboarding',          badge:'3',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M12 8v5M9.5 10.5h5"/></svg> },
      { href:'/whitelabel/branding',   label:'Branding & Themes',   badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="5"/><path d="M8 3v2M8 11v2M3 8h2M11 8h2"/></svg> },
      { href:'/whitelabel/domains',    label:'Custom Domains',      badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 2c-2 2-3 4-3 6s1 4 3 6"/><path d="M8 2c2 2 3 4 3 6s-1 4-3 6"/><path d="M2 8h12"/></svg> },
      { href:'/whitelabel/members',    label:'Partner Members',     badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5" cy="5" r="2.5"/><circle cx="11" cy="5" r="2.5"/><path d="M1 14c0-2.8 1.8-5 4-5"/><path d="M7 14c0-2.8 1.8-5 4-5s4 2.2 4 5"/></svg> },
    ],
  },
  {
    label: 'Configuration',
    items: [
      { href:'/whitelabel/features',  label:'Feature Flags',    badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 4h12M4 8h8M6 12h4"/></svg> },
      { href:'/whitelabel/api',       label:'API & Webhooks',   badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 4l-3 4 3 4M11 4l3 4-3 4M9 2l-2 12"/></svg> },
      { href:'/whitelabel/support',   label:'Support Tickets',  badge:'5', badgeCls:'red',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 5v3l2 2"/></svg> },
    ],
  },
  {
    label: 'System',
    items: [
      { href:'/whitelabel/settings',  label:'Settings',         badge: undefined,
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="2.5"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.1 3.1l1.4 1.4M11.5 11.5l1.4 1.4M3.1 12.9l1.4-1.4M11.5 4.5l1.4-1.4"/></svg> },
    ],
  },
] as const

export default function WLSidebar() {
  const pathname = usePathname()
  const { user, signOut } = useAuth()
  const initials = user?.name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2) ?? 'OW'

  return (
    <nav className="fn-sidebar">
      <div className="fn-logo-wrap">
        <div className="fn-logo-row">
          <div className="fn-logo-icon">FN</div>
          <div>
            <div className="fn-logo-text">FoundersNest</div>
            <div className="fn-logo-sub">Partner Console</div>
          </div>
        </div>
      </div>

      {NAV.map(group => (
        <div className="fn-sbs" key={group.label}>
          <div className="fn-sbl">{group.label}</div>
          {group.items.map(item => {
            const active = item.href === '/whitelabel'
              ? pathname === '/whitelabel'
              : pathname.startsWith(item.href)
            return (
              <Link key={item.href} href={item.href} className={`fn-ni${active ? ' active' : ''}`}>
                {item.icon}
                {item.label}
                {item.badge && (
                  <span className={`fn-nbdg${'badgeCls' in item && item.badgeCls ? ` ${item.badgeCls}` : ''}`}>
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      ))}

      <div className="fn-sbf">
        <button type="button" className="fn-adb"
          style={{ width:'100%', background:'rgba(255,255,255,.05)', border:'none', cursor:'pointer', textAlign:'left' }}
          onClick={signOut} title="Sign out">
          <div className="fn-adav">{initials}</div>
          <div>
            <div className="fn-adnm">{user?.name ?? 'Admin'}</div>
            <div className="fn-adrl">Sign out</div>
          </div>
        </button>
      </div>
    </nav>
  )
}
