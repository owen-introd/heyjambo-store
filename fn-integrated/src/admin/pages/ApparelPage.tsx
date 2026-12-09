// src/admin/pages/ApparelPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, StatusBadge, ProgBar, TwoCol, Skeleton } from '@/pods/ui'
import { useAdminApparel } from '@/admin/hooks'
import { APPAREL } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'

const STOCK_CLS: Record<string, string> = { 'In stock': 'green', 'Low stock': 'go' }

export default function ApparelPage() {
  const live = useAdminApparel()
  const { data, loading } = withMockFallback(live, APPAREL)
  return (
    <>
      <AdminTopbar title="Founders Uniform" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Founders Uniform Store</div><div className="ps">Apparel · print-on-demand · Shopify + Printful</div></div>
          <button className="bpr">+ Add Product</button>
        </div>
        <StatGrid cols={4}>
          <StatCard label="Apparel Revenue" value="$3,210" change="↑ 44% — fastest growing" color="co" />
          <StatCard label="Orders"          value="91"     change="↑ 18 this week"            color="pu" />
          <StatCard label="Items Shipped"   value="184"    change="Avg 2.0 items/order"       color="gr" />
          <StatCard label="Top Seller"      value="Founder Hoodie" change="62 units sold"     color="bl" />
        </StatGrid>
        {loading ? <Skeleton rows={5} /> : (
          <>
            <div className="tc">
              <div className="cath">Apparel products</div>
              <table>
                <thead>
                  <tr><th style={{width:'28%'}}>Product</th><th>SKU</th><th>Price</th><th>Sold</th><th>Revenue</th><th>Stock</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {(data ?? []).map(a => (
                    <tr key={a.sku}>
                      <td>
                        <div className="api-row">
                          <div className="apt">{a.icon}</div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 12 }}>{a.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--mu)' }}>{a.sub}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--mu)' }}>{a.sku}</td>
                      <td>{a.price}</td>
                      <td>{a.sold ?? '—'}</td>
                      <td style={{ fontWeight: 600, color: '#E67E22' }}>{a.revenue ?? '—'}</td>
                      <td>{a.stock ? <span className={`bdg ${STOCK_CLS[a.stock] ?? 'gray'}`}>{a.stock}</span> : '—'}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td><button className="bot btn-sm">Edit</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TwoCol>
              <div className="cc">
                <div className="stl" style={{ marginBottom: 14 }}>Sales growth</div>
                <div className="mbar">
                  {[18,28,42,55,68,80,95].map((h,i) => (
                    <div key={i} className={`bar co-b${i===6?' hi':''}`} style={{ height: `${h}%` }} />
                  ))}
                </div>
                <div className="bls">{['Sep','Oct','Nov','Dec','Jan','Feb','Mar'].map(m=><span key={m}>{m}</span>)}</div>
              </div>
              <div className="cc">
                <div className="stl" style={{ marginBottom: 14 }}>Units sold by product</div>
                {(data ?? []).filter(a => a.sold).map(a => (
                  <div key={a.sku}>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, marginBottom:3 }}>
                      <span style={{ color:'var(--mu)' }}>{a.name}</span>
                      <span style={{ fontWeight:600 }}>{a.sold} units</span>
                    </div>
                    <ProgBar pct={a.sold!} cls="co" />
                    <div style={{ marginBottom: 9 }} />
                  </div>
                ))}
              </div>
            </TwoCol>
          </>
        )}
      </div>
    </>
  )
}
