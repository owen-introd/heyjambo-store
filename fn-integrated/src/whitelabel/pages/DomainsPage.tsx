// src/whitelabel/pages/DomainsPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, Skeleton, Toast } from '@/pods/ui'
import { useWLDomains } from '@/whitelabel/hooks'
import { WL_DOMAINS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'
import { useToast } from '@/admin/hooks'

export default function DomainsPage() {
  const live = useWLDomains()
  const { data, loading, verify } = withMockFallback(live, WL_DOMAINS) as any
  const { toast, msg, visible } = useToast()

  const SSL_CLS: Record<string, string> = { Valid:'green', Expiring:'go', 'Not issued':'red', Pending:'gray' }
  const DOM_CLS: Record<string, string> = { Live:'green', Verifying:'go', 'DNS error':'red', Pending:'gray', Expired:'red' }

  return (
    <>
      <AdminTopbar title="Custom Domains" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Custom Domains</div><div className="ps">SSL, DNS verification, and CNAME management</div></div>
          <button className="bpr">+ Add Domain</button>
        </div>
        <StatGrid cols={4}>
          <StatCard label="Verified Domains"      value="11"  change="SSL active"                  color="gr" />
          <StatCard label="DNS Issues"            value="1"   change="ClimateLaunch blocked"         color="re" changeCls="neg" />
          <StatCard label="SSL Expiring"          value="2"   change="Within 30 days"               color="go" changeCls="muted" />
          <StatCard label="Pending Verification"  value="2"   change="AgriFounders + SoloF"          color="pu" />
        </StatGrid>
        {loading ? <Skeleton rows={6} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr><th style={{width:'28%'}}>Partner</th><th style={{width:'26%'}}>Custom domain</th><th style={{width:'16%'}}>SSL cert</th><th style={{width:'14%'}}>Last verified</th><th style={{width:'16%'}}>Status</th></tr>
              </thead>
              <tbody>
                {(data ?? []).map((d: any) => (
                  <tr key={d.partnerId}>
                    <td style={{ fontWeight:500 }}>{d.partnerName}</td>
                    <td><span style={{ fontFamily:'monospace', fontSize:11, color:'var(--pu)', background:'var(--pl)', padding:'2px 8px', borderRadius:6, fontWeight:600 }}>{d.domain}</span></td>
                    <td>
                      {d.sslStatus === 'Valid' && <span className="bdg green">Valid · {d.sslDaysLeft}d</span>}
                      {d.sslStatus === 'Expiring' && <span className="bdg go">Expiring · {d.sslDaysLeft}d</span>}
                      {d.sslStatus === 'Not issued' && <span className="bdg red">Not issued</span>}
                      {d.sslStatus === 'Pending' && <span className="bdg gray">Pending</span>}
                    </td>
                    <td style={{ color:'var(--mu)' }}>{d.lastVerified ?? '—'}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <span className={`bdg ${DOM_CLS[d.status] ?? 'gray'}`}>{d.status}</span>
                        {d.status !== 'Live' && (
                          <button className="bot btn-sm" onClick={async () => { await verify?.(d.partnerId); toast(`Verifying ${d.domain}...`); }}>Verify</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
