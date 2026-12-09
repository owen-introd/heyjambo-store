// src/app/admin/layout.tsx
// Admin layout. Mounts AdminRoot (which contains guard + sidebar).
// Does NOT define BrowserRouter, AuthProvider, or TenantProvider —
// those are already mounted higher up in src/app/layout.tsx.

import AdminRoot from '@/admin/AdminRoot'

export const metadata = {
  title: 'FoundersNest Admin',
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminRoot>{children}</AdminRoot>
}
