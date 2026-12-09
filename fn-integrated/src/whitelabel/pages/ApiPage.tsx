// src/whitelabel/pages/ApiPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { StatCard, StatGrid, Skeleton, Toast } from '@/pods/ui'
import { useWLApiKeys } from '@/whitelabel/hooks'
import { WL_API_KEYS } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'
import { useToast } from '@/admin/hooks'

export default function ApiPage() {
  const live = useWLApiKeys()
  const { data, loading, rotate } = withMockFallback(live, WL_API_KEYS) as any
  const { toast, msg, visible } = useToast()

  const WH_CLS = { Healthy:'green', Degraded:'go', Failing:'red' } as const

  return (
    <>
      <AdminTopbar title="API & Webhooks" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">API & Webhooks</div><div className="ps">Partner API keys, webhook endpoints, and usage logs</div></div>
          <button className="bpr">+ Generate Key</button>
        </div>
        <StatGrid cols={4}>
          <StatCard label="Active API Keys"    value="14"    change="1 per partner"   color="pu" />
          <StatCard label="API Calls (30d)"    value="284k"  change="↑ 34%"           color="go" />
          <StatCard label="Webhook Success"    value="99.2%" change="↑ 0.4%"          color="gr" />
          <StatCard label="Failed Webhooks"    value="8"     change="Last 24h"        color="re" changeCls="neg" />
        </StatGrid>
        {loading ? <Skeleton rows={5} /> : (
          <div className="tc">
            <table>
              <thead>
                <tr><th style={{width:'20%'}}>Partner</th><th style={{width:'32%'}}>API key</th><th style={{width:'14%'}}>Calls (30d)</th><th style={{width:'14%'}}>Last used</th><th style={{width:'20%'}}>Webhook status</th></tr>
              </thead>
              <tbody>
                {(data ?? []).map((k: any) => (
                  <tr key={k.partnerId}>
                    <td style={{ fontWeight:500 }}>{k.partnerName}</td>
                    <td style={{ fontFamily:'monospace', fontSize:11, color:'var(--pu)' }}>{k.apiKey}</td>
                    <td>{k.callsThisMonth.toLocaleString()}</td>
                    <td style={{ color:'var(--mu)' }}>{k.lastUsed}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <span className={`bdg ${WH_CLS[k.webhookStatus as keyof typeof WH_CLS] ?? 'gray'}`}>
                          {k.webhookStatus}{k.webhookFailures > 0 ? ` · ${k.webhookFailures} fail` : ''}
                        </span>
                        <button className="bot btn-sm" onClick={async () => { await rotate?.(k.partnerId); toast(`Rotated key for ${k.partnerName}`); }}>Rotate</button>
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
