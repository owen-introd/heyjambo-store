// src/whitelabel/pages/FeaturesPage.tsx
'use client'
import AdminTopbar from '@/admin/components/AdminTopbar'
import { Toggle, Section, Skeleton, Toast } from '@/pods/ui'
import { useWLFeatures } from '@/whitelabel/hooks'
import { WL_FEATURES } from './_data'
import { withMockFallback } from '@/admin/hooks/useMockData'
import { useToast } from '@/admin/hooks'

export default function FeaturesPage() {
  const live = useWLFeatures()
  const { data, loading, toggle } = withMockFallback(live, WL_FEATURES) as any
  const { toast, msg, visible } = useToast()

  const core = (data ?? []).filter((f: any) => f.category === 'core')
  const wl   = (data ?? []).filter((f: any) => f.category === 'whitelabel')

  if (loading) return (
    <>
      <AdminTopbar title="Feature Flags" />
      <div className="fn-page"><Skeleton rows={8} /></div>
    </>
  )

  const renderFlags = (flags: any[]) => flags.map((f: any) => (
    <div className="tr" key={f.id}>
      <div className="tri">
        <h4>{f.label}{f.planRequirement && <span className={`bdg ${f.planRequirement === 'enterprise' ? 'dark' : 'go'}`} style={{ marginLeft:8, fontSize:9 }}>{f.planRequirement}+</span>}</h4>
        <p>{f.description}</p>
      </div>
      <Toggle on={f.enabled} onChange={async v => { await toggle?.(f.id, v); toast(`${f.label} ${v ? 'enabled' : 'disabled'}`); }} />
    </div>
  ))

  return (
    <>
      <AdminTopbar title="Feature Flags" />
      <div className="fn-page">
        <div className="ph">
          <div><div className="pt">Feature Flags</div><div className="ps">Enable or disable platform features per partner tier</div></div>
        </div>
        <Section head="Core platform features" headRight={<span style={{ fontSize:11, color:'var(--mu)' }}>Available based on plan tier</span>}>
          {renderFlags(core)}
        </Section>
        <Section head="Whitelabel-specific features" headRight={<span style={{ fontSize:11, color:'var(--mu)' }}>Configuration options per instance</span>}>
          {renderFlags(wl)}
        </Section>
        <Toast msg={msg} visible={visible} />
      </div>
    </>
  )
}
