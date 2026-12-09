// src/admin/pages/UsersPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { UserCell, StatusBadge, Skeleton } from '@/pods/ui'
import { useAdminUsers } from '@/admin/hooks'
import { USERS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

const PLAN_CLS: Record<string, string> = {
  'The Nest':'nest', 'Funded':'funded', 'Portfolio':'portfolio', 'Ecosystem':'ecosystem',
}

export default function UsersPage() {
  const live = useAdminUsers()
  const { data, loading } = withMockFallback(live, USERS)
  return (
    <>
      <AdminTopbar title="Users" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Users</div><div className="ps">All platform subscribers across 4 tiers</div></div>
          <button className="bpr">+ Invite User</button>
        </div>
        {loading ? <Skeleton rows={5} /> : (
          <div className="tc">
            <table>
              <thead><tr><th style={{width:'30%'}}>User</th><th>Plan</th><th>Joined</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {(data ?? []).map(u => (
                  <tr key={u.email}>
                    <td><UserCell initials={u.initials} name={u.name} sub={u.email} color={u.color} /></td>
                    <td><span className={`bdg ${PLAN_CLS[u.plan] ?? 'gray'}`}>{u.plan}</span></td>
                    <td style={{ color:'var(--mu)' }}>{u.joined}</td>
                    <td><StatusBadge status={u.status} /></td>
                    <td><button className="bot btn-sm">View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
