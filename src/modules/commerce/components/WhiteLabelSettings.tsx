import { useEffect, useMemo, useState } from 'react'
import { Globe, ImagePlus, Layers3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatCommerceCurrency, resolveProductFromPrice, resolveProductCurrency } from '../services/pricingService'
import type { CommerceProduct, ResellerProfile } from '../types'

type WhiteLabelSettingsProps = {
  profile: ResellerProfile | null
  products: CommerceProduct[]
  canUseWhiteLabel: boolean
  canUseCustomDomain: boolean
  loading: boolean
  error: string | null
  onSave: (profile: ResellerProfile) => Promise<void>
}

const EMPTY_PROFILE: ResellerProfile = {
  brandName: '',
  domain: '',
  logoUrl: '',
  markupPercentage: 0,
  pricingOverrides: {},
}

export default function WhiteLabelSettings({
  profile,
  products,
  canUseWhiteLabel,
  canUseCustomDomain,
  loading,
  error,
  onSave,
}: WhiteLabelSettingsProps) {
  const [draft, setDraft] = useState<ResellerProfile>(EMPTY_PROFILE)
  const [previewProductId, setPreviewProductId] = useState<string>('')

  useEffect(() => {
    setDraft(profile ?? EMPTY_PROFILE)
  }, [profile])

  const configurableProducts = useMemo(() => products.slice(0, 6), [products])
  const previewProduct = useMemo(
    () => configurableProducts.find((product) => product.id === previewProductId) ?? configurableProducts[0] ?? null,
    [configurableProducts, previewProductId],
  )
  const previewBasePrice = previewProduct ? resolveProductFromPrice(previewProduct, null) : 0
  const previewCurrency = previewProduct ? resolveProductCurrency(previewProduct) : 'USD'
  const previewOverride = previewProduct ? draft.pricingOverrides[previewProduct.id] : undefined
  const previewSellPrice = previewOverride ?? Math.round(previewBasePrice * (1 + draft.markupPercentage / 100))
  const previewMarginCents = Math.max(0, previewSellPrice - previewBasePrice)

  const handleLogoUpload = (file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setDraft((current) => ({
        ...current,
        logoUrl: typeof reader.result === 'string' ? reader.result : current.logoUrl,
      }))
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-6">
      <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
        <CardHeader>
          <CardTitle className="text-xl text-[color:var(--text-dark)]">Reseller onboarding</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-3">
          {[
            'Set brand and logo so the duplicated storefront feels native to the partner.',
            'Map the domain and markup strategy before traffic starts hitting checkout.',
            'Share product-level links and let every white-label order flow back into main analytics.',
          ].map((step, index) => (
            <div key={step} className="rounded-[20px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-5">
              <div className="text-xs font-medium uppercase tracking-[0.16em] text-[color:var(--text-muted)]">
                Step {index + 1}
              </div>
              <p className="mt-3 text-sm leading-7 text-[color:var(--text-mid)]">{step}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
        <CardHeader>
          <CardTitle className="text-xl text-[color:var(--text-dark)]">White-label storefront</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm leading-7 text-[color:var(--text-mid)]">
            Partners can brand a storefront, set margin, and resell founder gear without leaving the FoundersNest dashboard.
          </p>

          {!canUseWhiteLabel ? (
            <div className="rounded-[20px] bg-[color:var(--teal-light)] px-5 py-4 text-sm text-[color:var(--purple)]">
              White-label resale is gated to plans with custom branding enabled.
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--text-dark)]" htmlFor="reseller-brand-name">
                Brand name
              </label>
              <Input
                id="reseller-brand-name"
                value={draft.brandName}
                onChange={(event) => setDraft((current) => ({ ...current, brandName: event.target.value }))}
                placeholder="Partner storefront"
                disabled={!canUseWhiteLabel}
                className="rounded-full border-[color:var(--border)] bg-[color:var(--surface2)]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--text-dark)]" htmlFor="reseller-domain">
                Custom domain
              </label>
              <Input
                id="reseller-domain"
                value={draft.domain}
                onChange={(event) => setDraft((current) => ({ ...current, domain: event.target.value }))}
                placeholder="gear.partner.com"
                disabled={!canUseCustomDomain}
                className="rounded-full border-[color:var(--border)] bg-[color:var(--surface2)]"
              />
              {!canUseCustomDomain ? (
                <p className="text-xs text-[color:var(--text-muted)]">Custom domains unlock on plans with domain controls.</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--text-dark)]" htmlFor="reseller-markup">
                Margin / markup %
              </label>
              <Input
                id="reseller-markup"
                type="number"
                min={0}
                max={500}
                value={draft.markupPercentage}
                onChange={(event) => setDraft((current) => ({ ...current, markupPercentage: Number(event.target.value || 0) }))}
                disabled={!canUseWhiteLabel}
                className="rounded-full border-[color:var(--border)] bg-[color:var(--surface2)]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--text-dark)]" htmlFor="reseller-logo-upload">
                Logo upload
              </label>
              <div className="flex items-center gap-3">
                <label htmlFor="reseller-logo-upload" className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--surface2)] px-4 py-2 text-sm text-[color:var(--text-dark)]">
                  <ImagePlus className="h-4 w-4" />
                  Upload logo
                </label>
                <input
                  id="reseller-logo-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => handleLogoUpload(event.target.files?.[0] ?? null)}
                  disabled={!canUseWhiteLabel}
                />
                {draft.logoUrl ? (
                  <img src={draft.logoUrl} alt={draft.brandName || 'Reseller logo'} className="h-12 w-12 rounded-full border border-[color:var(--border)] bg-white object-cover" />
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-[20px] border border-[color:var(--border)] bg-[color:var(--surface2)] px-5 py-4 text-sm text-[color:var(--text-mid)]">
            <Globe className="h-4 w-4 text-[color:var(--purple)]" />
            <span>
              Branded storefront settings stay attached to the partner account, so each reseller keeps the right identity.
            </span>
          </div>

          <div className="rounded-[20px] border border-[color:var(--border)] bg-white p-5">
            <div className="text-sm font-medium text-[color:var(--text-dark)]">Storefront analytics routing</div>
            <p className="mt-2 text-sm leading-7 text-[color:var(--text-mid)]">
              White-label revenue still rolls into your core commerce analytics, vault records, affiliate attribution, and workflow automations.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => void onSave(draft)}
            disabled={!canUseWhiteLabel || loading}
            className="rounded-full border-0 bg-[color:var(--purple)] text-white hover:bg-[color:var(--teal-dark)]"
          >
            {loading ? 'Saving settings...' : 'Save white-label settings'}
          </Button>

          {error ? (
            <div className="rounded-[20px] bg-[color:var(--red-bg)] px-4 py-3 text-sm text-[color:var(--red)]">
              {error}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-[color:var(--border)] shadow-[var(--shadow-card)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl text-[color:var(--text-dark)]">
            <Layers3 className="h-5 w-5 text-[color:var(--purple)]" />
            Pricing overrides
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-7 text-[color:var(--text-mid)]">
            Override individual product pricing or leave the margin engine to apply the default markup.
          </p>

          <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-3 rounded-[22px] border border-[color:var(--border)] bg-white p-5">
              <div className="text-sm font-medium text-[color:var(--text-dark)]">Profit calculator</div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-[color:var(--text-dark)]" htmlFor="reseller-preview-product">
                  Preview product
                </label>
                <select
                  id="reseller-preview-product"
                  value={previewProduct?.id ?? ''}
                  onChange={(event) => setPreviewProductId(event.target.value)}
                  className="h-11 w-full rounded-full border border-[color:var(--border)] bg-[color:var(--surface2)] px-4 text-sm text-[color:var(--text-dark)]"
                >
                  {configurableProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-[18px] bg-[color:var(--surface2)] p-4">
                  <div className="text-xs uppercase tracking-[0.14em] text-[color:var(--text-muted)]">Base</div>
                  <div className="mt-2 font-semibold text-[color:var(--text-dark)]">
                    {formatCommerceCurrency(previewBasePrice, previewCurrency)}
                  </div>
                </div>
                <div className="rounded-[18px] bg-[color:var(--surface2)] p-4">
                  <div className="text-xs uppercase tracking-[0.14em] text-[color:var(--text-muted)]">Sell price</div>
                  <div className="mt-2 font-semibold text-[color:var(--text-dark)]">
                    {formatCommerceCurrency(previewSellPrice, previewCurrency)}
                  </div>
                </div>
                <div className="rounded-[18px] bg-[color:var(--surface2)] p-4">
                  <div className="text-xs uppercase tracking-[0.14em] text-[color:var(--text-muted)]">Margin</div>
                  <div className="mt-2 font-semibold text-[color:var(--text-dark)]">
                    {formatCommerceCurrency(previewMarginCents, previewCurrency)}
                  </div>
                </div>
              </div>
              <p className="text-sm text-[color:var(--text-mid)]">
                {previewOverride !== undefined
                  ? 'This preview is using a product-specific override.'
                  : `This preview is using the default ${draft.markupPercentage}% markup.`}
              </p>
            </div>

            <div className="space-y-3 rounded-[22px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-5">
              <div className="text-sm font-medium text-[color:var(--text-dark)]">Margin controls</div>
              <p className="text-sm leading-7 text-[color:var(--text-mid)]">
                Use the global markup for fast duplication, then override only the products that need brand-specific margin protection. This keeps reseller pricing flexible without hiding revenue from the core analytics stream.
              </p>
              <div className="rounded-[18px] bg-white p-4 text-sm text-[color:var(--text-mid)]">
                Custom domain: {canUseCustomDomain ? 'ready to map' : 'plan upgrade required'}
              </div>
              <div className="rounded-[18px] bg-white p-4 text-sm text-[color:var(--text-mid)]">
                Brand setup: {draft.brandName ? `${draft.brandName} configured` : 'brand name still needed'}
              </div>
              <div className="rounded-[18px] bg-white p-4 text-sm text-[color:var(--text-mid)]">
                Logo asset: {draft.logoUrl ? 'uploaded' : 'not uploaded yet'}
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {configurableProducts.map((product) => {
              const basePrice = resolveProductFromPrice(product, null)
              const currency = resolveProductCurrency(product)
              const override = draft.pricingOverrides[product.id]

              return (
                <div key={product.id} className="rounded-[20px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-4">
                  <div className="font-medium text-[color:var(--text-dark)]">{product.title}</div>
                  <div className="mt-1 text-sm text-[color:var(--text-mid)]">
                    Base from {formatCommerceCurrency(basePrice, currency)}
                  </div>
                  <Input
                    type="number"
                    min={0}
                    value={override ?? ''}
                    onChange={(event) =>
                      setDraft((current) => {
                        const nextOverrides = { ...current.pricingOverrides }
                        if (event.target.value) {
                          nextOverrides[product.id] = Number(event.target.value)
                        } else {
                          delete nextOverrides[product.id]
                        }
                        return {
                          ...current,
                          pricingOverrides: nextOverrides,
                        }
                      })
                    }
                    disabled={!canUseWhiteLabel}
                    placeholder="Override cents"
                    className="mt-3 rounded-full border-[color:var(--border)] bg-white"
                  />
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
