// src/admin/pages/CouponsPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatusBadge, Skeleton } from '@/pods/ui'
import { useAdminCoupons } from '@/admin/hooks'
import { COUPONS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

export default function CouponsPage() {
  const live = useAdminCoupons()
  const { data, loading } = withMockFallback(live, COUPONS)
  return (
    <>
      <AdminTopbar title="Coupons" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Coupons</div><div className="ps">Discount codes across all channels</div></div>
          <button className="bpr">+ Create Coupon</button>
        </div>
        {loading ? <Skeleton rows={5} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr><th>Code</th><th>Type</th><th>Value</th><th>Applies To</th><th>Uses</th><th>Limit</th><th>Status</th></tr>
              </thead>
              <tbody>
                {(data ?? []).map(c => (
                  <tr key={c.code}>
                    <td style={{ fontFamily:'monospace', fontWeight:700, color:'var(--pu)' }}>{c.code}</td>
                    <td>{c.type}</td>
                    <td style={{ fontWeight:600 }}>{c.value}</td>
                    <td>{c.applies}</td>
                    <td>{c.uses}</td>
                    <td>{c.limit ?? '∞'}</td>
                    <td><StatusBadge status={c.status} /></td>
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
