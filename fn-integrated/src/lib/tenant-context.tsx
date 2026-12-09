// src/lib/tenant-context.tsx
// Platform-wide tenant resolution. Admin reads tenant from here.
// Never resolves its own tenant — always delegates to this.

'use client'
import { createContext, useContext, useEffect, useState } from 'react'

interface Tenant {
  id: string
  slug: string
  name: string
  plan: string
  domain: string | null
}

interface TenantState {
  tenant: Tenant | null
  loading: boolean
}

const TenantContext = createContext<TenantState>({ tenant: null, loading: true })

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Resolve tenant from hostname or path prefix — platform's own resolution
    fetch('/api/tenant/current')
      .then(r => (r.ok ? r.json() : null))
      .then((data: Tenant | null) => { setTenant(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  return (
    <TenantContext.Provider value={{ tenant, loading }}>
      {children}
    </TenantContext.Provider>
  )
}

export function useTenant() {
  return useContext(TenantContext)
}
