import { BarChart3, PackageSearch, RefreshCcw, Repeat, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCommerceCurrency } from '../services/pricingService'
import type { CommerceAnalytics, CommerceOrder } from '../types'

type OrderHistoryProps = {
  orders: CommerceOrder[]
  analytics: CommerceAnalytics
  loading: boolean
  onRefreshOrder: (orderId: string) => void
}

function statusTone(status: string): string {
  if (status === 'fulfilled') return 'bg-emerald-100 text-emerald-800'
  if (status === 'paid' || status === 'partially_fulfilled') return 'bg-[color:var(--teal-light)] text-[color:var(--purple)]'
  if (status === 'refunded' || status === 'cancelled') return 'bg-[color:var(--red-bg)] text-[color:var(--red)]'
  return 'bg-slate-100 text-slate-700'
}

export default function OrderHistory({ orders, analytics, loading, onRefreshOrder }: OrderHistoryProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <Wallet className="h-4 w-4 text-[color:var(--purple)]" />
              Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-[color:var(--text-dark)]">
              {formatCommerceCurrency(analytics.revenueCents)}
            </div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {analytics.paidOrders} settled orders
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <BarChart3 className="h-4 w-4 text-[color:var(--purple)]" />
              AOV
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-[color:var(--text-dark)]">
              {formatCommerceCurrency(analytics.averageOrderValueCents)}
            </div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {analytics.unitsSold} units sold
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <PackageSearch className="h-4 w-4 text-[color:var(--purple)]" />
              Conversion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-[color:var(--text-dark)]">
              {(analytics.conversionRate * 100).toFixed(1)}%
            </div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {analytics.checkoutSessions} sessions · {analytics.abandonedCheckouts} abandoned
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <Repeat className="h-4 w-4 text-[color:var(--purple)]" />
              Repeat buyers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-[color:var(--text-dark)]">{analytics.repeatCustomers}</div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {analytics.repeatPurchases} repeat purchases
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <Wallet className="h-4 w-4 text-[color:var(--purple)]" />
              Affiliate revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-[color:var(--text-dark)]">
              {formatCommerceCurrency(analytics.affiliateRevenueCents)}
            </div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {formatCommerceCurrency(analytics.affiliateCommissionCents)} commission liability
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[22px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-[color:var(--text-dark)]">
              <PackageSearch className="h-4 w-4 text-[color:var(--purple)]" />
              Top product
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-base font-semibold text-[color:var(--text-dark)]">
              {analytics.topProducts[0]?.name || 'Waiting for first sale'}
            </div>
            <p className="mt-2 text-sm text-[color:var(--text-mid)]">
              {analytics.topProducts[0]
                ? `${analytics.topProducts[0].units} units · ${formatCommerceCurrency(analytics.topProducts[0].revenueCents)}`
                : 'Top products will surface after checkout.'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="text-xl text-[color:var(--text-dark)]">Lifecycle funnel</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: 'Views', value: analytics.views },
              { label: 'Add to cart', value: analytics.addToCartEvents },
              { label: 'Checkout started', value: analytics.checkoutStartedEvents },
              { label: 'Purchases', value: analytics.purchaseEvents },
              { label: 'Fulfilled', value: analytics.fulfilledEvents },
            ].map((entry) => (
              <div key={entry.label} className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-4">
                <div className="text-xs uppercase tracking-[0.16em] text-[color:var(--text-muted)]">{entry.label}</div>
                <div className="mt-3 text-2xl font-semibold text-[color:var(--text-dark)]">{entry.value}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="text-xl text-[color:var(--text-dark)]">Top affiliate partners</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.topAffiliates.length === 0 ? (
              <p className="text-sm text-[color:var(--text-mid)]">
                Affiliate rankings will appear after partner-influenced commerce orders settle.
              </p>
            ) : (
              analytics.topAffiliates.map((affiliate) => (
                <div key={affiliate.affiliateId || affiliate.name} className="flex items-center justify-between gap-4 rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] px-4 py-3">
                  <div>
                    <div className="font-medium text-[color:var(--text-dark)]">{affiliate.name}</div>
                    <div className="mt-1 text-sm text-[color:var(--text-mid)]">{affiliate.conversions} conversions</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-[color:var(--text-dark)]">{formatCommerceCurrency(affiliate.revenueCents)}</div>
                    <div className="mt-1 text-xs text-[color:var(--text-muted)]">
                      {formatCommerceCurrency(affiliate.commissionCents)} commission
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
        <CardHeader>
          <CardTitle className="text-xl text-[color:var(--text-dark)]">Order history</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <p className="text-sm text-[color:var(--text-muted)]">Loading order ledger...</p>
          ) : orders.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[color:var(--border)] bg-[color:var(--surface2)] px-5 py-10 text-center">
              <p className="text-sm text-[color:var(--text-mid)]">
                No commerce orders yet. The first Shopify checkout will appear here and in Vault.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="rounded-[20px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-semibold text-[color:var(--text-dark)]">
                        {order.lineItems[0]?.title || order.productId || 'Founder Gear'}
                      </h3>
                      <Badge className={statusTone(order.status)}>{order.status}</Badge>
                      {order.fulfillmentStatus ? (
                        <Badge variant="secondary" className="border-0 bg-white text-[color:var(--text-dark)]">
                          {order.fulfillmentStatus}
                        </Badge>
                      ) : null}
                      {order.affiliateId ? (
                        <Badge variant="secondary" className="border-0 bg-white text-[color:var(--purple)]">
                          Affiliate attributed
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm text-[color:var(--text-mid)]">
                      {formatCommerceCurrency(order.amountCents, order.currency)} · {order.customerEmail || 'No customer email yet'}
                    </p>
                    <p className="text-xs text-[color:var(--text-muted)]">
                      Created {order.createdAt ? new Date(order.createdAt).toLocaleString() : 'just now'}
                      {order.vaultDocumentId ? ' · Vault synced' : ' · Vault sync pending'}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onRefreshOrder(order.id)}
                    className="rounded-full border-[color:var(--border)] bg-white text-[color:var(--text-dark)]"
                  >
                    <RefreshCcw className="h-4 w-4" />
                    Refresh status
                  </Button>
                </div>

                {order.lineItems.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {order.lineItems.map((line) => (
                      <Badge key={`${order.id}-${line.variantId || line.title}`} variant="secondary" className="border-0 bg-white text-[color:var(--text-mid)]">
                        {line.title} x{line.quantity}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
