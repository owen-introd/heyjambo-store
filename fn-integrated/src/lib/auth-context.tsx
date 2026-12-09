// src/lib/auth-context.tsx
// Platform-wide auth context. Admin does NOT define its own auth.
// Every protected route (admin or otherwise) reads from this context.

'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import type { AdminUser } from '@/admin/types'

interface AuthState {
  user: AdminUser | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  signOut: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Hydrate from existing session — platform's own session mechanism
    const token = document.cookie
      .split(';')
      .find(c => c.trim().startsWith('fn_token='))
      ?.split('=')[1]

    if (!token) { setLoading(false); return }

    // Validate token with platform backend — NOT a standalone admin call
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => (r.ok ? r.json() : null))
      .then((data: AdminUser | null) => {
        setUser(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const signOut = async () => {
    await fetch('/api/auth/sign-out', { method: 'POST' }).catch(() => {})
    document.cookie = 'fn_token=; path=/; max-age=0'
    setUser(null)
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
