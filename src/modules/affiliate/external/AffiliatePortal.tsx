import type { DashboardSectionId } from '../types'
import { AffiliateDashboard } from '../embedded/AffiliateDashboard'

type AffiliatePortalProps = {
  activeSection?: DashboardSectionId
  onNavigateSection?: (section: DashboardSectionId) => void
}

export function AffiliatePortal({ activeSection, onNavigateSection }: AffiliatePortalProps) {
  return (
    <div className="min-h-screen bg-[#f7f5ff] px-5 py-8">
      <div className="mx-auto max-w-6xl">
        <AffiliateDashboard
          mode="full"
          activeSection={activeSection}
          onNavigateSection={onNavigateSection}
        />
      </div>
    </div>
  )
}
