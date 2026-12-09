// src/admin/components/AdminGuard.tsx
// Wraps every admin route. Reads from platform auth context — no standalone auth.
// Redirects non-admins to "/" using the platform router.

'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Skeleton } from '@/pods/ui'

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!user) { router.replace('/login'); return }
    if (!user.isAdmin) { router.replace('/'); return }
  }, [user, loading, router])

  if (loading) {
    return (
      <div style={{ padding: 40 }}>
        <Skeleton rows={6} />
      </div>
    )
  }

  if (!user?.isAdmin) return null

  return <>{children}</>
}
