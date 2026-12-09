// src/admin/pages/OrdersPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { ChannelPill, StatusBadge, FilterChips, Skeleton } from '@/pods/ui'
import { useAdminOrders } from '@/admin/hooks'
import { ALL_ORDERS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

const FILTERS = ['All','Platform','Templates','Playbooks','Uniform','Refunds']

export default function OrdersPage() {
  const [filter, setFilter] = useState('All')
  const live = useAdminOrders(filter)
  const { data, loading } = withMockFallback(live, ALL_ORDERS)

  return (
    <>
      <AdminTopbar title="All Orders" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">All Orders</div><div className="ps">5 channels · 4 plan tiers</div></div>
          <button className="bot">Filter ▾</button>
        </div>
        <FilterChips options={FILTERS} active={filter} onChange={setFilter} />
        {loading ? <Skeleton rows={6} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr><th>Order #</th><th>Date</th><th>Customer</th><th>Product</th><th>Channel</th><th>Amount</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {(data ?? []).map(o => (
                  <tr key={o.id}>
                    <td style={{ color:'var(--pu)', fontWeight:600 }}>{o.id}</td>
                    <td style={{ color:'var(--mu)' }}>{o.date}</td>
                    <td>{o.customer}</td>
                    <td>{o.product}</td>
                    <td><ChannelPill channel={o.channel} /></td>
                    <td>{o.amount}</td>
                    <td><StatusBadge status={o.status} /></td>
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
