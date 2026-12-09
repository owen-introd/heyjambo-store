import WLRoot from '@/whitelabel/WLRoot'
export const metadata = { title: 'FoundersNest Partner Console', robots: { index: false } }
export default function WLLayout({ children }: { children: React.ReactNode }) {
  return <WLRoot>{children}</WLRoot>
}
