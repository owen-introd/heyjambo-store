import { Storefront } from '@/modules/commerce'
import type { PanelName } from '@/components/Sidebar'

type CommercePageProps = {
  onNavigate: (page: PanelName) => void
}

export default function CommercePage({ onNavigate }: CommercePageProps) {
  return <Storefront onNavigate={onNavigate} />
}
