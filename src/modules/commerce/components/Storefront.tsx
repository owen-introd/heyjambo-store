import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { ArrowRight, Clock3, ExternalLink, Package, Search, ShoppingBag, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/sonner'
import { commitInternalNavigation, hardNavigate } from '@/lib/navigationGuard'
import { useAuth, useWorkspace } from '@/modules/auth'
import { getStoredReferralAttribution } from '@/lib/referralAttribution'
import { usePodVerification } from '@/lib/pod-verification'
import type { PanelName } from '@/components/Sidebar'
import { commerceReducer } from '../actions'
import { useAffiliateTracking } from '../hooks/useAffiliateTracking'
import { useCheckout } from '../hooks/useCheckout'
import { useOrders } from '../hooks/useOrders'
import { useProducts } from '../hooks/useProducts'
import { trackStoreEvent } from '../services/lifecycleService'
import {
  formatCommerceCurrency,
  resolveProductFromPrice,
  resolveProductPriceLabel,
} from '../services/pricingService'
import {
  clearStoredCart,
  markPendingCheckoutAbandonedTracked,
  readStoredCart,
  writeStoredCart,
} from '../storage'
import { createInitialCommerceState } from '../state'
import {
  selectCartCount,
  selectCartSubtotal,
  selectCategories,
  selectClaimEligibleCount,
  selectFeaturedProducts,
  selectVisibleProducts,
} from '../selectors'
import type { CommerceProduct } from '../types'
import AffiliatePanel from './AffiliatePanel'
import CheckoutModal from './CheckoutModal'
import OrderHistory from './OrderHistory'
import ProductDetailModal from './ProductDetailModal'
import ProductGrid from './ProductGrid'
import StickyCheckoutBar from './StickyCheckoutBar'

type StorefrontProps = {
  onNavigate: (page: PanelName) => void
}

const CHECKOUT_ABANDONED_AFTER_MS = 45 * 60 * 1000

export default function Storefront({ onNavigate }: StorefrontProps) {
  usePodVerification('commerce')

  const { workspace } = useWorkspace()
  const { user } = useAuth()
  const [state, dispatch] = useReducer(commerceReducer, undefined, createInitialCommerceState)
  const [checkoutEmail, setCheckoutEmail] = useState(user?.email ?? '')
  const [useCredits, setUseCredits] = useState(true)
  const [recentlyCompletedOrderId, setRecentlyCompletedOrderId] = useState<string | null>(null)
  const [cartHydrated, setCartHydrated] = useState(false)

  const checkoutRecoveryAttemptRef = useRef<string>('')
  const deepLinkedProductRef = useRef<string>('')

  const productState = useProducts(workspace.id)
  const orderState = useOrders(workspace.id)
  const checkoutState = useCheckout(workspace.id)
  const affiliateState = useAffiliateTracking(workspace.id, productState.products)

  const referralAttribution = getStoredReferralAttribution()
  const effectiveReferralCode = referralAttribution?.referralCode ?? affiliateState.summary.referralCode ?? null

  useEffect(() => {
    setCheckoutEmail(user?.email ?? '')
  }, [user?.email])

  useEffect(() => {
    if (!workspace.id) {
      setCartHydrated(false)
      dispatch({ type: 'hydrate_cart', cart: [] })
      return
    }

    dispatch({ type: 'hydrate_cart', cart: readStoredCart(workspace.id) })
    setCartHydrated(true)
  }, [workspace.id])

  useEffect(() => {
    if (!workspace.id || !cartHydrated) return
    writeStoredCart(workspace.id, state.cart)
  }, [cartHydrated, state.cart, workspace.id])

  const categories = useMemo(() => selectCategories(productState.products), [productState.products])
  const featuredProducts = useMemo(() => selectFeaturedProducts(productState.products).slice(0, 3), [productState.products])
  const visibleProducts = useMemo(
    () =>
      selectVisibleProducts(productState.products, {
        selectedCategory: state.selectedCategory,
        searchQuery: state.searchQuery,
      }),
    [productState.products, state.searchQuery, state.selectedCategory],
  )
  const heroProduct = featuredProducts[0] ?? visibleProducts[0] ?? null
  const emptyStateNeedsSetup = Boolean(productState.error && productState.error.toLowerCase().includes('shopify integration'))
  const topProductNames = useMemo(
    () => orderState.analytics.topProducts.map((product) => product.name),
    [orderState.analytics.topProducts],
  )
  const cartCount = useMemo(() => selectCartCount(state.cart), [state.cart])
  const cartSubtotal = useMemo(() => selectCartSubtotal(state.cart), [state.cart])
  const claimEligibleCount = useMemo(() => selectClaimEligibleCount(state.cart), [state.cart])
  const cartCurrency = state.cart[0]?.currency || heroProduct?.priceRange.currency || 'USD'
  const claimLimitReached = Boolean(
    claimEligibleCount > 0
      && productState.claimUsage
      && productState.claimUsage.limit !== null
      && productState.claimUsage.used >= productState.claimUsage.limit,
  )
  const canUseCredits = Boolean(
    claimEligibleCount > 0
      && (
        !productState.claimUsage
        || productState.claimUsage.limit === null
        || productState.claimUsage.used < productState.claimUsage.limit
      ),
  )
  const pendingCheckoutUrl =
    checkoutState.recovery?.checkoutSession?.checkoutUrl
    || checkoutState.pendingCheckout?.checkoutUrl
    || null
  const canResumeCheckout = Boolean(checkoutState.recovery?.canResume || pendingCheckoutUrl)
  const recoveryOrder = checkoutState.recovery?.order ?? null
  const recoveryStatus = recoveryOrder?.status || checkoutState.recovery?.checkoutSession?.status || null

  const upsellProduct = useMemo(() => {
    const excluded = new Set<string>()
    if (recoveryOrder?.productId) excluded.add(recoveryOrder.productId)
    for (const line of state.cart) excluded.add(line.productId)
    return [...featuredProducts, ...visibleProducts, ...productState.products].find((product) => !excluded.has(product.id)) ?? null
  }, [featuredProducts, productState.products, recoveryOrder?.productId, state.cart, visibleProducts])

  useEffect(() => {
    if (claimEligibleCount === 0 || claimLimitReached) {
      setUseCredits(false)
    }
  }, [claimEligibleCount, claimLimitReached])

  const handleOpenProduct = useCallback((product: CommerceProduct) => {
    dispatch({ type: 'open_product', product })

    if (!workspace.id) return

    void trackStoreEvent({
      workspaceId: workspace.id,
      eventName: 'product_viewed',
      productId: product.id,
      productTitle: product.title,
      priceCents: resolveProductFromPrice(product, affiliateState.resellerProfile),
      referralCode: effectiveReferralCode,
    }).catch(() => null)
  }, [affiliateState.resellerProfile, effectiveReferralCode, workspace.id])

  useEffect(() => {
    const productParam = new URLSearchParams(window.location.search).get('product')
    if (!productParam || !productState.products.length) return
    if (deepLinkedProductRef.current === productParam) return

    const targetProduct = productState.products.find(
      (product) => product.id === productParam || product.handle === productParam,
    )
    if (!targetProduct) return

    deepLinkedProductRef.current = productParam
    handleOpenProduct(targetProduct)
  }, [handleOpenProduct, productState.products])

  useEffect(() => {
    if (!workspace.id) {
      checkoutRecoveryAttemptRef.current = ''
      return
    }

    const params = new URLSearchParams(window.location.search)
    const checkoutReturned = params.get('checkout') === 'success'
    const pendingSessionId = checkoutState.pendingCheckout?.checkoutSessionId || ''

    if (!checkoutReturned && !pendingSessionId) {
      checkoutRecoveryAttemptRef.current = ''
      return
    }

    const attemptKey = `${checkoutReturned ? 'success' : 'resume'}:${pendingSessionId || 'current'}`
    if (checkoutRecoveryAttemptRef.current === attemptKey) return
    checkoutRecoveryAttemptRef.current = attemptKey

    let cancelled = false

    const recoverCheckout = async () => {
      try {
        const recovery = await checkoutState.recoverPending()
        if (cancelled) return

        if (checkoutReturned) {
          params.delete('checkout')
          const nextSearch = params.toString()
          commitInternalNavigation(`${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`, {
            replace: true,
            scroll: false,
          })
        }

        if (!recovery) {
          if (checkoutReturned) {
            toast.message('Returned from payment. FoundersNest did not find an active checkout session to recover.')
          }
          return
        }

        if (recovery.isTerminal && recovery.order) {
          setRecentlyCompletedOrderId(recovery.order.id)
          dispatch({ type: 'clear_cart' })
          clearStoredCart(workspace.id)
          toast.success('Payment captured. FoundersNest refreshed the order ledger and lifecycle status.')
          await orderState.refresh()
          return
        }

        if (recovery.canResume && !checkoutReturned) {
          toast.message('Recovered your in-progress checkout. Resume payment or edit the cart.')
          return
        }

        if (checkoutReturned) {
          toast.message('Payment is still processing. FoundersNest kept the session active and is tracking the order.')
          await orderState.refresh()
        }
      } catch (error) {
        if (cancelled) return
        const message = error instanceof Error ? error.message : 'Unable to recover checkout state.'
        toast.error(message)
      }
    }

    void recoverCheckout()

    return () => {
      cancelled = true
    }
  }, [
    checkoutState.pendingCheckout?.checkoutSessionId,
    checkoutState.recoverPending,
    orderState.refresh,
    workspace.id,
  ])

  useEffect(() => {
    const pending = checkoutState.pendingCheckout
    if (!workspace.id || !pending || pending.abandonedTrackedAt) return

    const createdAtMs = new Date(pending.createdAt).getTime()
    const localStale = Number.isFinite(createdAtMs) && Date.now() - createdAtMs >= CHECKOUT_ABANDONED_AFTER_MS
    if (!checkoutState.recovery?.stale && !localStale) return

    void trackStoreEvent({
      workspaceId: workspace.id,
      eventName: 'checkout_abandoned',
      checkoutSessionId: pending.checkoutSessionId,
      referralCode: pending.referralCode ?? effectiveReferralCode,
    })
      .then(() => {
        markPendingCheckoutAbandonedTracked(workspace.id)
      })
      .catch(() => null)
  }, [
    checkoutState.pendingCheckout,
    checkoutState.recovery?.stale,
    effectiveReferralCode,
    workspace.id,
  ])

  const handleAddToCart = useCallback((line: {
    productId: string
    variantId: string
    quantity: number
    title: string
    variantTitle: string
    amountCents: number
    currency: string
    imageUrl: string | null
    claimEligible: boolean
  }) => {
    dispatch({ type: 'add_to_cart', line })
    dispatch({ type: 'close_product' })
    toast.success(`${line.title} added to checkout.`)

    if (!workspace.id) return

    void trackStoreEvent({
      workspaceId: workspace.id,
      eventName: 'product_added_to_cart',
      productId: line.productId,
      productTitle: line.title,
      priceCents: line.amountCents * line.quantity,
      quantity: line.quantity,
      referralCode: effectiveReferralCode,
    }).catch(() => null)
  }, [effectiveReferralCode, workspace.id])

  const handleCheckout = useCallback(async () => {
    try {
      const payload = await checkoutState.beginCheckout({
        lines: state.cart,
        referralCode: effectiveReferralCode,
        customerEmail: checkoutEmail || user?.email || undefined,
        returnPath: '/store?checkout=success',
        useCredits,
      })
      toast.success(`Checkout ${payload.order.id} created. Redirecting to Shopify payment.`)
      hardNavigate(payload.checkoutUrl)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to continue to payment.'
      toast.error(message)
    }
  }, [checkoutEmail, checkoutState, effectiveReferralCode, state.cart, useCredits, user?.email])

  const handleResumeCheckout = useCallback(() => {
    if (!pendingCheckoutUrl) return
    hardNavigate(pendingCheckoutUrl)
  }, [pendingCheckoutUrl])

  const handleCopyAffiliateLink = useCallback(async (url?: string | null) => {
    if (!url) return

    try {
      await navigator.clipboard.writeText(url)
      toast.success('Affiliate link copied.')
    } catch {
      toast.error('Clipboard access failed.')
    }
  }, [])

  const showUpsellCard = Boolean(
    upsellProduct
    && (recentlyCompletedOrderId || ['paid', 'fulfilled', 'partially_fulfilled'].includes(recoveryStatus || '')),
  )

  return (
    <div className="space-y-6">
      <Tabs value={state.activeTab} onValueChange={(value) => dispatch({ type: 'set_tab', tab: value as typeof state.activeTab })}>
        <TabsList className="h-auto flex-wrap justify-start gap-2 rounded-[24px] bg-transparent p-0">
          {[
            { id: 'store', label: 'Store' },
            { id: 'orders', label: 'Orders' },
            { id: 'affiliates', label: 'Affiliates' },
          ].map((tab) => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] px-5 py-2 text-[color:var(--text-mid)] data-[state=active]:border-[color:var(--purple)] data-[state=active]:bg-[color:var(--teal-light)] data-[state=active]:text-[color:var(--purple)]"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="store" className="space-y-6">
          <Card className="overflow-hidden rounded-[30px] border-[color:var(--border)] bg-[linear-gradient(135deg,rgba(155,48,255,0.98),rgba(123,0,212,0.94))] text-white shadow-[var(--shadow-lg)]">
            <CardContent className="grid gap-8 p-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-[0.2em] text-white/80">
                  <Sparkles className="h-3.5 w-3.5" />
                  Uniform for Founders
                </div>
                <div className="space-y-3">
                  <h1 className="max-w-[700px] text-4xl font-semibold leading-tight lg:text-5xl">
                    Founder merch, lifecycle revenue, and affiliate resale in one place.
                  </h1>
                  <p className="max-w-[640px] text-sm leading-7 text-white/80">
                    Shopify powers the live catalog and payment, Printful covers fulfillment, Customer.io handles lifecycle messaging, and every transaction lands back in FoundersNest.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    onClick={() => dispatch({ type: 'open_checkout' })}
                    className="rounded-full border-0 bg-white text-[color:var(--purple)] hover:bg-white/90"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Open checkout ({cartCount})
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onNavigate('integrations')}
                    className="rounded-full border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Connect Shopify / Printful
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[24px] bg-white/10 p-5 backdrop-blur">
                  <div className="text-xs uppercase tracking-[0.16em] text-white/70">Revenue</div>
                  <div className="mt-3 text-3xl font-semibold">
                    {formatCommerceCurrency(orderState.analytics.revenueCents)}
                  </div>
                  <p className="mt-2 text-sm text-white/75">{orderState.analytics.paidOrders} paid orders</p>
                </div>
                <div className="rounded-[24px] bg-white/10 p-5 backdrop-blur">
                  <div className="text-xs uppercase tracking-[0.16em] text-white/70">Conversion</div>
                  <div className="mt-3 text-3xl font-semibold">
                    {(orderState.analytics.conversionRate * 100).toFixed(1)}%
                  </div>
                  <p className="mt-2 text-sm text-white/75">
                    {orderState.analytics.checkoutSessions} sessions · {orderState.analytics.abandonedCheckouts} abandoned
                  </p>
                </div>
                <div className="rounded-[24px] bg-white/10 p-5 backdrop-blur">
                  <div className="text-xs uppercase tracking-[0.16em] text-white/70">Partner influenced</div>
                  <div className="mt-3 text-3xl font-semibold">
                    {formatCommerceCurrency(orderState.analytics.affiliateRevenueCents)}
                  </div>
                  <p className="mt-2 text-sm text-white/75">
                    {affiliateState.summary.conversions} affiliate conversions
                  </p>
                </div>
                <div className="rounded-[24px] bg-white/10 p-5 backdrop-blur">
                  <div className="text-xs uppercase tracking-[0.16em] text-white/70">AOV</div>
                  <div className="mt-3 text-3xl font-semibold">
                    {formatCommerceCurrency(orderState.analytics.averageOrderValueCents)}
                  </div>
                  <p className="mt-2 text-sm text-white/75">
                    {orderState.analytics.repeatCustomers} repeat buyers
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {emptyStateNeedsSetup ? (
            <div className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-6 shadow-[var(--shadow-card)]">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-[color:var(--text-dark)]">Shopify connection required</h2>
                  <p className="mt-2 text-sm text-[color:var(--text-mid)]">
                    Connect your Shopify Storefront token and shop domain to load live products in this workspace.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => onNavigate('integrations')}
                  className="rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
                >
                  Open integrations
                </Button>
              </div>
            </div>
          ) : null}

          {(canResumeCheckout || checkoutState.recovering || checkoutState.recovery?.stale) ? (
            <div className="flex flex-col gap-4 rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-[color:var(--text-dark)]">
                  <Clock3 className="h-4 w-4 text-[color:var(--purple)]" />
                  Checkout recovery
                </div>
                <p className="text-sm text-[color:var(--text-mid)]">
                  {checkoutState.recovery?.stale
                    ? 'This checkout sat idle long enough to count as abandoned. You can still review the cart or resume payment if the session is alive.'
                    : canResumeCheckout
                      ? 'A payment session is still open for this cart. Resume payment or edit the cart without losing attribution.'
                      : 'FoundersNest is recovering the latest checkout state.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {canResumeCheckout ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResumeCheckout}
                    className="rounded-full border-[color:var(--border)] bg-white text-[color:var(--text-dark)]"
                  >
                    Resume payment
                  </Button>
                ) : null}
                <Button
                  type="button"
                  onClick={() => dispatch({ type: 'open_checkout' })}
                  className="rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
                >
                  Review cart
                </Button>
              </div>
            </div>
          ) : null}

          {showUpsellCard && upsellProduct ? (
            <div className="grid gap-6 rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[var(--shadow-card)] lg:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-[color:var(--teal-light)] px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[color:var(--purple)]">
                  Post-checkout upsell
                </div>
                <div>
                  <h2 className="text-2xl font-semibold text-[color:var(--text-dark)]">Keep the momentum going</h2>
                  <p className="mt-2 text-sm leading-7 text-[color:var(--text-mid)]">
                    The last order is recorded. Add a second founder drop while the buyer intent is still warm.
                  </p>
                </div>
                <div className="rounded-[20px] bg-[color:var(--surface2)] px-5 py-4">
                  <div className="font-medium text-[color:var(--text-dark)]">{upsellProduct.title}</div>
                  <div className="mt-2 text-sm text-[color:var(--text-mid)]">
                    {resolveProductPriceLabel(upsellProduct, affiliateState.resellerProfile)}
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={() => handleOpenProduct(upsellProduct)}
                  className="rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
                >
                  Add the next item
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
              <div className="overflow-hidden rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface2)]">
                {upsellProduct.featuredImageUrl ? (
                  <img src={upsellProduct.featuredImageUrl} alt={upsellProduct.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex min-h-[240px] items-center justify-center text-[color:var(--text-muted)]">
                    <Package className="h-10 w-10" />
                  </div>
                )}
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--text-muted)]" />
              <Input
                value={state.searchQuery}
                onChange={(event) => dispatch({ type: 'set_search', value: event.target.value })}
                placeholder="Search hoodies, hats, premium drops..."
                className="h-12 rounded-full border-[color:var(--border)] bg-[color:var(--surface)] pl-11"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => dispatch({ type: 'set_category', category })}
                  className={`rounded-full px-4 py-2 text-sm transition-colors ${
                    state.selectedCategory === category
                      ? 'bg-[color:var(--purple)] text-white'
                      : 'border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--text-mid)]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {heroProduct ? (
            <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[var(--shadow-card)]">
                <div className="text-xs uppercase tracking-[0.18em] text-[color:var(--text-muted)]">Featured Drop</div>
                <h2 className="mt-3 text-3xl font-semibold text-[color:var(--text-dark)]">{heroProduct.title}</h2>
                <p className="mt-3 max-w-[620px] text-sm leading-7 text-[color:var(--text-mid)]">
                  {heroProduct.description}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <div className="rounded-full bg-[color:var(--teal-light)] px-4 py-2 text-sm font-medium text-[color:var(--purple)]">
                    {resolveProductPriceLabel(heroProduct, affiliateState.resellerProfile)}
                  </div>
                  {heroProduct.access.claimEligible ? (
                    <div className="rounded-full bg-black px-4 py-2 text-sm text-white">Uses monthly credits</div>
                  ) : null}
                  {topProductNames.includes(heroProduct.title) ? (
                    <div className="rounded-full bg-[color:var(--surface2)] px-4 py-2 text-sm text-[color:var(--text-dark)]">
                      Top drop this week
                    </div>
                  ) : null}
                </div>
                {heroProduct.access.claimLockedReason ? (
                  <p className="mt-4 text-sm text-[color:var(--text-mid)]">{heroProduct.access.claimLockedReason}</p>
                ) : null}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    type="button"
                    onClick={() => handleOpenProduct(heroProduct)}
                    className="rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
                  >
                    Explore the drop
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => dispatch({ type: 'open_checkout' })}
                    className="rounded-full border-[color:var(--border)] bg-white text-[color:var(--text-dark)]"
                  >
                    Cart ({cartCount})
                  </Button>
                </div>
              </div>

              <Card className="overflow-hidden rounded-[28px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
                <CardContent className="h-full p-0">
                  {heroProduct.featuredImageUrl ? (
                    <img src={heroProduct.featuredImageUrl} alt={heroProduct.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full min-h-[320px] items-center justify-center bg-[color:var(--surface2)] text-[color:var(--text-muted)]">
                      <Package className="h-10 w-10" />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : null}

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-[color:var(--text-dark)]">All products</h2>
                <p className="mt-1 text-sm text-[color:var(--text-mid)]">
                  Browse your live Shopify catalog without leaving FoundersNest.
                </p>
              </div>
              <div className="rounded-full bg-[color:var(--surface)] px-4 py-2 text-sm text-[color:var(--text-mid)] shadow-[var(--shadow-sm)]">
                {visibleProducts.length} active products
              </div>
            </div>
            <ProductGrid
              products={visibleProducts}
              resellerProfile={affiliateState.resellerProfile}
              topProductNames={topProductNames}
              onOpenProduct={handleOpenProduct}
              emptyTitle={productState.loading ? 'Loading founder gear...' : 'No products match this slice.'}
              emptyDescription={
                productState.error
                  ? productState.error
                  : 'Adjust the category filter or connect Shopify to start loading your merch catalog.'
              }
            />
          </section>
        </TabsContent>

        <TabsContent value="orders">
          <OrderHistory
            orders={orderState.orders}
            analytics={orderState.analytics}
            loading={orderState.loading}
            onRefreshOrder={(orderId) => void orderState.refreshOrderStatus(orderId)}
          />
        </TabsContent>

        <TabsContent value="affiliates">
          <AffiliatePanel summary={affiliateState.summary} onCopyLink={(url) => void handleCopyAffiliateLink(url)} />
        </TabsContent>
      </Tabs>

      {state.activeTab === 'store' ? (
        <StickyCheckoutBar
          cartCount={cartCount}
          subtotalCents={cartSubtotal}
          currency={cartCurrency}
          claimEligibleCount={claimEligibleCount}
          busy={checkoutState.busy}
          canResume={canResumeCheckout}
          onOpenCheckout={() => dispatch({ type: 'open_checkout' })}
          onResumeCheckout={handleResumeCheckout}
        />
      ) : null}

      <ProductDetailModal
        product={state.selectedProduct}
        open={state.productModalOpen}
        resellerProfile={affiliateState.resellerProfile}
        isTrending={Boolean(state.selectedProduct && topProductNames.includes(state.selectedProduct.title))}
        onOpenChange={(open) => {
          if (!open) dispatch({ type: 'close_product' })
        }}
        onAddToCart={handleAddToCart}
      />

      <CheckoutModal
        open={state.checkoutOpen}
        cart={state.cart}
        claimUsage={productState.claimUsage}
        customerEmail={checkoutEmail}
        busy={checkoutState.busy}
        recovering={checkoutState.recovering}
        error={checkoutState.error}
        useCredits={useCredits}
        canUseCredits={canUseCredits}
        claimLimitReached={claimLimitReached}
        pendingCheckoutUrl={pendingCheckoutUrl}
        onOpenChange={(open) => dispatch({ type: open ? 'open_checkout' : 'close_checkout' })}
        onCustomerEmailChange={setCheckoutEmail}
        onUseCreditsChange={setUseCredits}
        onSetQuantity={(variantId, quantity) => dispatch({ type: 'set_quantity', variantId, quantity })}
        onRemoveLine={(variantId) => dispatch({ type: 'remove_from_cart', variantId })}
        onCheckout={() => void handleCheckout()}
        onResumeCheckout={handleResumeCheckout}
      />
    </div>
  )
}
