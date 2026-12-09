// src/whitelabel/components/WLGuard.tsx
// Protects all /whitelabel/* routes. Reads from platform auth — never its own auth.
// Only super-admins can access the partner console.

'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Skeleton } from '@/pods/ui'

export default function WLGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!user) { router.replace('/login'); return }
    // Partner console is super-admin only — not just isAdmin
    if (!user.isAdmin) { router.replace('/'); return }
  }, [user, loading, router])

  if (loading) return <div style={{ padding: 40 }}><Skeleton rows={6} /></div>
  if (!user?.isAdmin) return null

  return <>{children}</>
}
