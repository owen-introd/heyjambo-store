// src/whitelabel/pages/BrandingPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { Skeleton, Toast } from '@/pods/ui'
import { useWLThemes } from '@/whitelabel/hooks'
import { WL_THEMES } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'
import { useToast } from '@/admin/hooks'

export default function BrandingPage() {
  const live = useWLThemes()
  const { data, loading, pushLive } = withMockFallback(live, WL_THEMES) as any
  const { toast, msg, visible } = useToast()

  return (
    <>
      <AdminTopbar title="Branding & Themes" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Branding & Themes</div><div className="ps">Per-partner logo, colors, typography and UI customization</div></div>
          <button className="bpr">+ New Theme</button>
        </div>
        {loading ? <Skeleton rows={6} /> : (data ?? []).map((t: any) => (
          <div className="ss" key={t.partnerId}>
            <div className="ssh" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div><h3>{t.partnerName}</h3><p style={{ fontSize:11, color:'var(--mu)', marginTop:2 }}>{t.plan} · {t.domain}</p></div>
              <span className={`bdg ${t.liveStatus === 'Live' ? 'green' : 'go'}`}>{t.liveStatus}</span>
            </div>
            <div className="ssb">
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:18, marginBottom:14 }}>
                <div>
                  <div style={{ fontSize:11, fontWeight:600, marginBottom:8 }}>Brand colors</div>
                  {[
                    [t.primaryColor, 'Primary'],
                    [t.accentColor,  'Accent'],
                    [t.bgColor,      'Background'],
                  ].map(([c, l]) => (
                    <div key={l} style={{ display:'flex', gap:8, alignItems:'center', marginBottom:6 }}>
                      <div style={{ width:18, height:18, borderRadius:4, background:c, border:'1px solid rgba(0,0,0,.1)', flexShrink:0 }} />
                      <span style={{ fontFamily:'monospace', fontSize:11, color:'var(--mu)' }}>{c}</span>
                      <span style={{ fontSize:10, color:'var(--mu)' }}>{l}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <div style={{ fontSize:11, fontWeight:600, marginBottom:8 }}>Typography</div>
                  {[['Heading font', t.headingFont],['Body font', t.bodyFont]].map(([l,v])=>(
                    <div key={l} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid rgba(108,63,197,.06)', fontSize:12 }}>
                      <span style={{ color:'var(--mu)' }}>{l}</span>
                      <span style={{ fontWeight:600 }}>{v}</span>
                    </div>
                  ))}
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'7px 0', fontSize:12 }}>
                    <span style={{ color:'var(--mu)' }}>Logo uploaded</span>
                    <span className={`bdg ${t.logoUploaded ? 'green' : 'red'}`}>{t.logoUploaded ? 'Yes' : 'No'}</span>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:11, fontWeight:600, marginBottom:8 }}>Platform identity</div>
                  {[['Display name', t.displayName],['Support email', t.supportEmail]].map(([l,v])=>(
                    <div key={l} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid rgba(108,63,197,.06)', fontSize:12 }}>
                      <span style={{ color:'var(--mu)' }}>{l}</span>
                      <span style={{ fontWeight:600, fontSize:11 }}>{v}</span>
                    </div>
                  ))}
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'7px 0', fontSize:12 }}>
                    <span style={{ color:'var(--mu)' }}>Favicon</span>
                    <span className={`bdg ${t.faviconStatus === 'Uploaded' ? 'green' : 'go'}`}>{t.faviconStatus}</span>
                  </div>
                </div>
              </div>
              <div style={{ display:'flex', gap:8 }}>
                {t.liveStatus !== 'Live' && <button className="bpr" style={{ height:28, fontSize:11 }} onClick={async () => { await pushLive?.(t.partnerId); toast(`${t.partnerName} pushed live`); }}>Push to live</button>}
                <button className="bot" style={{ height:28, fontSize:11 }} onClick={() => toast('Opening theme editor...')}>Edit theme</button>
                <button className="bot" style={{ height:28, fontSize:11 }} onClick={() => toast('Opening preview...')}>Preview</button>
              </div>
            </div>
          </div>
        ))}
        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
