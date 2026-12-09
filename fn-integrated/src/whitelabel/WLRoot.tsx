// src/whitelabel/WLRoot.tsx
// Single mount point for the whitelabel partner console module.
// Mounts inside the existing app shell — no standalone router/auth/layout.

import WLGuard from '@/whitelabel/components/WLGuard'
import WLSidebar from '@/whitelabel/components/WLSidebar'
import '@/styles/admin.css'

export default function WLRoot({ children }: { children: React.ReactNode }) {
  return (
    <WLGuard>
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        <WLSidebar />
        <div className="fn-main">
          {children}
        </div>
      </div>
    </WLGuard>
  )
}
