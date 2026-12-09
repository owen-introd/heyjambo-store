// src/whitelabel/pages/PartnersPage.tsx
'use client'
import { useState } from 'react'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatusBadge, FilterChips, Skeleton } from '@/pods/ui'
import { useWLPartners } from '@/whitelabel/hooks'
import { WL_PARTNERS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

const PLAN_CLS = { starter:'pu', growth:'go', enterprise:'dark', custom:'teal' } as const
const STATUS_CLS: Record<string, string> = { Active:'green', Onboarding:'go', Overdue:'red', Churned:'gray', Suspended:'gray' }
const FILTERS = ['All','Enterprise','Growth','Starter','Custom','Churned']

export default function PartnersPage() {
  const [filter, setFilter] = useState('All')
  const live = useWLPartners(filter === 'All' ? '' : filter.toLowerCase())
  const { data, loading } = withMockFallback(live, WL_PARTNERS)

  return (
    <>
      <AdminTopbar title="All Partners" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">All Partners</div><div className="ps">14 whitelabel partners · 3,841 total members</div></div>
          <button className="bpr">+ Add Partner</button>
        </div>
        <FilterChips options={FILTERS} active={filter} onChange={setFilter} />
        {loading ? <Skeleton rows={8} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr>
                  <th style={{width:'26%'}}>Partner</th><th style={{width:'14%'}}>Plan</th>
                  <th style={{width:'18%'}}>Domain</th><th style={{width:'10%'}}>Members</th>
                  <th style={{width:'11%'}}>MRR</th><th style={{width:'9%'}}>Since</th>
                  <th style={{width:'12%'}}>Status</th>
                </tr>
              </thead>
              <tbody>
                {(data ?? []).map(p => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <div style={{ width:32, height:32, borderRadius:8, background:p.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'#fff', flexShrink:0 }}>{p.initials}</div>
                        <div>
                          <div style={{ fontSize:12, fontWeight:600 }}>{p.name}</div>
                          <div style={{ fontSize:11, color:'var(--mu)' }}>{p.description}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className={`bdg ${PLAN_CLS[p.plan]}`}>{p.plan}</span></td>
                    <td><span style={{ fontFamily:'monospace', fontSize:11, color:'var(--pu)', background:'var(--pl)', padding:'2px 8px', borderRadius:6, fontWeight:600 }}>{p.domain}</span></td>
                    <td>{p.members.toLocaleString()}</td>
                    <td style={{ fontWeight:600, color: p.plan === 'enterprise' ? 'var(--pu)' : 'var(--go)' }}>${p.mrr.toLocaleString()}</td>
                    <td style={{ color:'var(--mu)' }}>{p.since}</td>
                    <td><span className={`bdg ${STATUS_CLS[p.status] ?? 'gray'}`}>{p.status}</span></td>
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
