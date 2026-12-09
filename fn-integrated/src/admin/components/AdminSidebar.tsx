// src/admin/components/AdminSidebar.tsx
// Sidebar for admin. Uses Next.js Link + usePathname from platform router.
// Does NOT define its own router or nav state.

'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'

interface NavItem {
  href: string
  label: string
  badge?: string
  badgeCls?: string
  icon: React.ReactNode
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        href: '/admin', label: 'Dashboard',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="1" width="6" height="6" rx="1.5"/><rect x="9" y="1" width="6" height="6" rx="1.5"/><rect x="1" y="9" width="6" height="6" rx="1.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/></svg>,
      },
      {
        href: '/admin/revenue', label: 'Revenue',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="1,11 5,7 8,9 15,3"/><polyline points="10,3 15,3 15,8"/></svg>,
      },
      {
        href: '/admin/ai-insights', label: 'AI Insights', badge: '✦',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1l1.5 4h4l-3.2 2.4 1.2 4L8 9l-3.5 2.4 1.2-4L2.5 5h4z"/></svg>,
      },
      {
        href: '/admin/notifications', label: 'Notifications', badge: '6', badgeCls: 'red',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1a5 5 0 015 5v3l1.5 2h-13L3 9V6a5 5 0 015-5z"/><path d="M6.5 13a1.5 1.5 0 003 0"/></svg>,
      },
    ],
  },
  {
    label: 'Products',
    items: [
      {
        href: '/admin/platform', label: 'Platform Plans',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="3" width="14" height="10" rx="2"/><path d="M5 3V2M11 3V2M1 7h14"/></svg>,
      },
      {
        href: '/admin/templates', label: 'Templates',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="12" height="12" rx="2"/><path d="M5 6h6M5 9h4"/></svg>,
      },
      {
        href: '/admin/playbooks', label: 'Playbooks',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 2h10v12H3z"/><path d="M6 5h4M6 8h4M6 11h2"/></svg>,
      },
      {
        href: '/admin/apparel', label: 'Founders Uniform', badge: 'New',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 2L2 5v2h2v7h8V7h2V5l-4-3"/><path d="M6 2c0 1.1.9 2 2 2s2-.9 2-2"/></svg>,
      },
      {
        href: '/admin/orders', label: 'All Orders', badge: '9',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 2h2l2 8h6l2-6H4"/><circle cx="7" cy="13" r="1"/><circle cx="12" cy="13" r="1"/></svg>,
      },
      {
        href: '/admin/coupons', label: 'Coupons',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 8l1-5h12l1 5M1 8h14M4 8v5h8V8"/></svg>,
      },
      {
        href: '/admin/promo-codes', label: 'Promo Codes',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 6h12M2 10h12M6 2v12M10 2v12" strokeDasharray="2 1.5"/><rect x="1" y="1" width="14" height="14" rx="2"/></svg>,
      },
    ],
  },
  {
    label: 'Members',
    items: [
      {
        href: '/admin/users', label: 'Users',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/></svg>,
      },
      {
        href: '/admin/subscribers', label: 'Subscribers',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 3h14v10H1z"/><path d="M1 3l7 6 7-6"/></svg>,
      },
      {
        href: '/admin/affiliates', label: 'Affiliate Portal', badge: '3',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="4" cy="4" r="2"/><circle cx="12" cy="4" r="2"/><circle cx="8" cy="12" r="2"/><line x1="4" y1="6" x2="8" y2="10"/><line x1="12" y1="6" x2="8" y2="10"/></svg>,
      },
      {
        href: '/admin/waitlist', label: 'Waitlist', badge: '244',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M11 8v5M8.5 10.5h5"/></svg>,
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        href: '/admin/settings', label: 'Settings',
        icon: <svg className="fn-nic" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="2.5"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.1 3.1l1.4 1.4M11.5 11.5l1.4 1.4M3.1 12.9l1.4-1.4M11.5 4.5l1.4-1.4"/></svg>,
      },
    ],
  },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const { user, signOut } = useAuth()

  const initials = user?.name
    ?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) ?? 'OW'

  return (
    <nav className="fn-sidebar">
      <div className="fn-logo-wrap">
        <div className="fn-logo-row">
          <div className="fn-logo-icon">FN</div>
          <div>
            <div className="fn-logo-text">FoundersNest</div>
            <div className="fn-logo-sub">Admin Console</div>
          </div>
        </div>
      </div>

      {NAV.map(group => (
        <div className="fn-sbs" key={group.label}>
          <div className="fn-sbl">{group.label}</div>
          {group.items.map(item => {
            // Exact match for /admin, prefix match for sub-routes
            const active = item.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(item.href)

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`fn-ni${active ? ' active' : ''}`}
              >
                {item.icon}
                {item.label}
                {item.badge && (
                  <span className={`fn-nbdg${item.badgeCls ? ` ${item.badgeCls}` : ''}`}>
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      ))}

      <div className="fn-sbf">
        <button
          type="button"
          className="fn-adb"
          style={{ width: '100%', background: 'rgba(255,255,255,.05)', border: 'none', cursor: 'pointer', textAlign: 'left' }}
          onClick={signOut}
          title="Sign out"
        >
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
