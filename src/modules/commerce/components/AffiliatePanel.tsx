import { Copy, Megaphone, MousePointerClick, Trophy, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatCommerceCurrency } from '../services/pricingService'
import type { AffiliateCommerceSummary } from '../types'

type AffiliatePanelProps = {
  summary: AffiliateCommerceSummary
  onCopyLink: (url?: string | null) => void
}

export default function AffiliatePanel({ summary, onCopyLink }: AffiliatePanelProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <Wallet className="h-4 w-4 text-[color:var(--purple)]" />
              Revenue generated
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-[color:var(--text-dark)]">
              {formatCommerceCurrency(summary.revenueCents)}
            </div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {formatCommerceCurrency(summary.commissionCents)} commission earned
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <MousePointerClick className="h-4 w-4 text-[color:var(--purple)]" />
              Conversion rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-[color:var(--text-dark)]">
              {(summary.conversionRate * 100).toFixed(1)}%
            </div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {summary.clicks} clicks · {summary.conversions} conversions
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <Megaphone className="h-4 w-4 text-[color:var(--purple)]" />
              Payout status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-semibold text-[color:var(--text-dark)]">{summary.payoutStatus}</div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {formatCommerceCurrency(summary.pendingCommissionCents)} pending · {formatCommerceCurrency(summary.paidCommissionCents)} approved
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <Wallet className="h-4 w-4 text-[color:var(--purple)]" />
              Program activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-[color:var(--text-dark)]">{summary.shares}</div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              shares sent · code {summary.referralCode || 'pending'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
        <CardHeader>
          <CardTitle className="text-xl text-[color:var(--text-dark)]">Partner resale link</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-7 text-[color:var(--text-mid)]">
            Every store conversion rolls into the existing Partners attribution model, so partner resale can use one referral code across growth loops, payouts, and commerce.
          </p>
          <div className="flex flex-col gap-3 lg:flex-row">
            <Input
              readOnly
              value={summary.referralLink || 'Affiliate link will appear once your partner profile is ready.'}
              className="rounded-full border-[color:var(--border)] bg-[color:var(--surface2)]"
            />
            <Button
              type="button"
              onClick={() => onCopyLink(summary.referralLink)}
              disabled={!summary.referralLink}
              className="rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
            >
              <Copy className="h-4 w-4" />
              Copy link
            </Button>
          </div>
          {summary.error ? (
            <div className="rounded-[18px] bg-[color:var(--red-bg)] px-4 py-3 text-sm text-[color:var(--red)]">
              {summary.error}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="text-xl text-[color:var(--text-dark)]">Per-product referral links</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.shareLinks.length === 0 ? (
              <p className="text-sm text-[color:var(--text-mid)]">
                Product-specific share links will appear once your referral code and catalog are ready.
              </p>
            ) : (
              summary.shareLinks.map((entry) => (
                <div key={entry.productId} className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <div className="font-medium text-[color:var(--text-dark)]">{entry.title}</div>
                      <div className="mt-1 text-xs text-[color:var(--text-muted)]">{entry.url}</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onCopyLink(entry.url)}
                      className="rounded-full border-[color:var(--border)] bg-white text-[color:var(--text-dark)]"
                    >
                      <Copy className="h-4 w-4" />
                      Copy product link
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle className="text-xl text-[color:var(--text-dark)]">Top products</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.topProducts.length === 0 ? (
                <p className="text-sm text-[color:var(--text-mid)]">
                  Sales-influenced products will rank here after affiliate conversions start landing.
                </p>
              ) : (
                summary.topProducts.map((product) => (
                  <div key={product.name} className="flex items-center justify-between gap-4 rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] px-4 py-3">
                    <div>
                      <div className="font-medium text-[color:var(--text-dark)]">{product.name}</div>
                      <div className="mt-1 text-sm text-[color:var(--text-mid)]">{product.units} units</div>
                    </div>
                    <div className="text-sm font-semibold text-[color:var(--text-dark)]">
                      {formatCommerceCurrency(product.revenueCents)}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-[color:var(--text-dark)]">
                <Trophy className="h-5 w-5 text-[color:var(--purple)]" />
                Affiliate leaderboard
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.leaderboard.length === 0 ? (
                <p className="text-sm text-[color:var(--text-mid)]">
                  Leaderboard data will appear once partner sales start coming in.
                </p>
              ) : (
                summary.leaderboard.map((entry) => (
                  <div key={`${entry.rank}-${entry.name}`} className="flex items-center justify-between gap-4 rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] px-4 py-3">
                    <div>
                      <div className="font-medium text-[color:var(--text-dark)]">
                        #{entry.rank} {entry.name}
                        {entry.isCurrentUser ? ' · You' : ''}
                      </div>
                      <div className="mt-1 text-sm text-[color:var(--text-mid)]">{entry.referrals} referrals</div>
                    </div>
                    <div className="text-sm font-semibold text-[color:var(--text-dark)]">
                      {formatCommerceCurrency(entry.revenueCents)}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
