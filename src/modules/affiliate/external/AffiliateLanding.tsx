import { ArrowRight, BadgeCheck, Sparkles } from 'lucide-react'
import BrandLogo from '@/components/BrandLogo'
import MarketingChrome from '@/components/MarketingChrome'
import { AFFILIATE_TESTIMONIALS } from '@/data/siteSocialProof'
import type { AffiliateLeaderboardRow } from '../types'
import { AffiliateLeaderboard } from '../components/AffiliateLeaderboard'
import { AffiliateSignup } from './AffiliateSignup'

type AffiliateLandingProps = {
  onNavigate: (path: string) => void
  onSignIn: () => void
  showSignup?: boolean
}

const DEFAULT_LEADERBOARD: AffiliateLeaderboardRow[] = [
  { rank: 1, name: 'Alex Chen', revenueCents: 224000, referrals: 42 },
  { rank: 2, name: 'Maria Lopez', revenueCents: 183000, referrals: 33 },
  { rank: 3, name: 'Startup Daily', revenueCents: 142000, referrals: 27 },
]

const BENEFITS = [
  'Recurring commission instead of one-off promo payouts',
  'Partner dashboard with clicks, conversions, and payout visibility',
  'Ready-to-share messaging for founder audiences',
  'Attribution that survives session changes and delayed signups',
]

export function AffiliateLanding({ onNavigate, onSignIn, showSignup = false }: AffiliateLandingProps) {
  return (
    <MarketingChrome onNavigate={onNavigate} onNavCtaClick={() => onNavigate('/apply')} navCtaLabel="Become a partner">
      <div className="bg-[radial-gradient(circle_at_top_left,_rgba(101,69,230,0.14),_transparent_32%),linear-gradient(180deg,_#f7f5ff_0%,_#ffffff_62%)]">
        <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[1.2fr,0.8fr] lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d7d2f5] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-[#5b3fd1]">
              <Sparkles size={12} />
              Affiliate Partner Program
            </div>
            <h1 className="mt-6 text-5xl font-black tracking-tight text-[#1f2b4a]">
              Turn your network into revenue
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#556482]">
              Earn recurring income by sharing FoundersNest with founders who need grants, competitions, events, and execution support.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/apply')}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#5b3fd1] px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_40px_rgba(91,63,209,0.28)]"
              >
                Start earning in 2 minutes
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#d7d2f5] bg-white px-5 py-3 text-sm font-semibold text-[#5b3fd1]"
              >
                Log in to your portal
              </button>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {BENEFITS.map((benefit) => (
                <div key={benefit} className="flex items-start gap-3 rounded-2xl border border-[#e9e4ff] bg-white/90 p-4">
                  <BadgeCheck className="mt-0.5 text-[#5b3fd1]" size={18} />
                  <p className="text-sm leading-6 text-[#415270]">{benefit}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            {showSignup ? <AffiliateSignup onEmailAuth={onSignIn} /> : null}
            <section className="rounded-3xl border border-[#d7d2f5] bg-white p-6 shadow-[0_30px_80px_rgba(62,39,148,0.12)]">
              <div className="flex items-center gap-3">
                <BrandLogo size={38} variant="marketing" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6f79a6]">Commission clarity</p>
                  <h3 className="text-2xl font-semibold text-[#1f2b4a]">Earn up to $120+ per referral</h3>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#5f6b8b]">
                The funnel is simple: share qualified founder traffic, attribute the click, track the signup, then compound recurring revenue.
              </p>
            </section>
            <AffiliateLeaderboard rows={DEFAULT_LEADERBOARD} />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="grid gap-4 md:grid-cols-3">
            {AFFILIATE_TESTIMONIALS.map((item) => (
              <article key={item.name} className="rounded-2xl border border-[#e9e4ff] bg-white p-5 shadow-sm">
                <p className="text-sm leading-7 text-[#415270]">"{item.quote}"</p>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-[#1f2b4a]">{item.name}</p>
                  <p className="text-xs text-[#6f79a6]">{item.title}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </MarketingChrome>
  )
}
