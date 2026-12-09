// src/admin/AdminRoot.tsx
// Single mount point for the entire admin module.
// The main app imports THIS — not individual admin pages.
// AdminRoot mounts inside the existing app shell — does not define its own layout,
// router, or auth. Those all come from the platform.

import AdminGuard from '@/admin/components/AdminGuard'
import AdminSidebar from '@/admin/components/AdminSidebar'
import '@/styles/admin.css'

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <AdminGuard>
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        <AdminSidebar />
        <div className="fn-main">
          {children}
        </div>
      </div>
    </AdminGuard>
  )
}
