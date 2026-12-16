'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input, Label } from '@indikart/ui'
import { exportPriceUsd, INR_PER_USD } from '@indikart/ui/utils'

const STEPS = ['Details', 'Pricing', 'Compliance', 'Review'] as const

const GST_RATES = [0, 5, 12, 18, 28]

const inputClass =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

type CountryOption = { code: string; name: string; min_days?: number | null; max_days?: number | null; currency_code?: string }
type UnitOption = { code: string; name: string; symbol: string | null }
type TierDraft = {
  kind: 'tier' | 'wholesale'
  buyer_type: 'all' | 'business'
  min_qty: string
  max_qty: string
  unit_price: string
  currency_code: string
  valid_from: string
  valid_until: string
}

export function ProductWizard({
  categories,
  countries,
  units,
}: {
  categories: string[]
  countries: CountryOption[]
  units: UnitOption[]
}) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [rfqOnly, setRfqOnly] = useState(false)
  const [negotiated, setNegotiated] = useState(true)
  const [selectedCountries, setSelectedCountries] = useState<string[]>(countries.map((c) => c.code))
  const [tiers, setTiers] = useState<TierDraft[]>([])
  const [form, setForm] = useState({
    title: '',
    description: '',
    story: '',
    category: categories[0] ?? 'Handicrafts',
    origin: '',
    price_inr: '',
    price_usd: '',
    stock: '10',
    hs_code: '',
    gst_rate: '18',
    thumbnail: '',
    unit_code: units[0]?.code ?? 'piece',
    moq: '1',
    max_qty_per_order: '',
    weight_grams: '',
    length_mm: '',
    width_mm: '',
    height_mm: '',
    packaging_type: '',
    packaging_notes: '',
    rfq_required_above: '',
  })

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const priceInr = Number(form.price_inr)
  const priceUsd = Number(form.price_usd)
  const stock = Number(form.stock)

  const stepValid = [
    form.title.trim().length >= 3 &&
      form.title.trim().length <= 120 &&
      form.description.trim().length >= 10 &&
      form.category.trim().length > 0 &&
      form.origin.trim().length > 0 &&
      !uploading,
    priceInr > 0 && priceUsd > 0 && Number.isInteger(stock) && stock >= 0,
    /^\d{6,8}$/.test(form.hs_code.trim()) && GST_RATES.includes(Number(form.gst_rate)),
    true,
  ][step]

  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setImageError('Choose an image file.')
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      setImageError('Image must be smaller than 4 MB.')
      return
    }

    setImageError(null)
    setUploading(true)
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('read failed'))
        reader.readAsDataURL(file)
      })
      const base64 = dataUrl.split(',')[1] ?? ''
      const res = await fetch('/api/uploads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ filename: file.name, mimeType: file.type, content: base64 }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setImageError(body.message ?? 'Could not upload the image.')
        return
      }
      set('thumbnail')(body.file.url)
    } catch {
      setImageError('Could not upload the image.')
    } finally {
      setUploading(false)
    }
  }

  async function submit() {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...form,
          price_inr: priceInr,
          price_usd: priceUsd,
          stock,
          gst_rate: Number(form.gst_rate),
          moq: Number(form.moq),
          max_qty_per_order: form.max_qty_per_order ? Number(form.max_qty_per_order) : null,
          weight_grams: form.weight_grams ? Number(form.weight_grams) : null,
          length_mm: form.length_mm ? Number(form.length_mm) : null,
          width_mm: form.width_mm ? Number(form.width_mm) : null,
          height_mm: form.height_mm ? Number(form.height_mm) : null,
          rfq_only: rfqOnly,
          rfq_required_above: form.rfq_required_above ? Number(form.rfq_required_above) : null,
          negotiated_pricing_allowed: negotiated,
          countries_available: selectedCountries,
          price_tiers: tiers
            .filter((tier) => tier.min_qty && tier.unit_price)
            .map((tier) => ({
              kind: tier.kind,
              buyer_type: tier.buyer_type,
              min_qty: Number(tier.min_qty),
              max_qty: tier.max_qty ? Number(tier.max_qty) : null,
              unit_price: Math.round(Number(tier.unit_price) * 100),
              currency_code: tier.currency_code,
              valid_from: tier.valid_from || null,
              valid_until: tier.valid_until || null,
            })),
        }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(body.message ?? 'Could not create the product.')
        setSaving(false)
        return
      }
      router.push(`/products?created=${encodeURIComponent(form.title.trim())}`)
      router.refresh()
    } catch {
      setError('Network error. Please try again.')
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <ol className="flex flex-wrap gap-2 text-sm">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? 'step' : undefined}
            className={`rounded-full px-3 py-1 font-medium ${
              index === step
                ? 'bg-brand-600 text-white'
                : index < step
                  ? 'bg-brand-100 text-brand-900'
                  : 'bg-muted text-muted-foreground'
            }`}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      <div className="rounded-2xl border border-border bg-white p-6">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Product title</Label>
              <Input
                id="title"
                className="mt-1"
                value={form.title}
                onChange={(e) => set('title')(e.target.value)}
                placeholder="Hand-carved rosewood jewellery box"
                maxLength={120}
              />
            </div>
            <div>
              <Label htmlFor="description">Short description</Label>
              <textarea
                id="description"
                className={`${inputClass} mt-1 h-24`}
                value={form.description}
                onChange={(e) => set('description')(e.target.value)}
                placeholder="What it is, materials, size — shown on the product page."
                maxLength={2000}
              />
            </div>
            <div>
              <Label htmlFor="story">Artisan story (optional)</Label>
              <textarea
                id="story"
                className={`${inputClass} mt-1 h-20`}
                value={form.story}
                onChange={(e) => set('story')(e.target.value)}
                placeholder="Who made it and how."
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  className={`${inputClass} mt-1`}
                  value={form.category}
                  onChange={(e) => set('category')(e.target.value)}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="origin">Made in (state)</Label>
                <Input
                  id="origin"
                  className="mt-1"
                  value={form.origin}
                  onChange={(e) => set('origin')(e.target.value)}
                  placeholder="Rajasthan"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="unit_code">Unit of measure</Label>
                <select
                  id="unit_code"
                  className={`${inputClass} mt-1`}
                  value={form.unit_code}
                  onChange={(e) => set('unit_code')(e.target.value)}
                >
                  {units.map((unit) => (
                    <option key={unit.code} value={unit.code}>
                      {unit.name}{unit.symbol ? ` (${unit.symbol})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="moq">MOQ</Label>
                  <Input id="moq" className="mt-1" type="number" min="1" step="1" value={form.moq} onChange={(e) => set('moq')(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="max_qty_per_order">Max / order</Label>
                  <Input id="max_qty_per_order" className="mt-1" type="number" min="1" step="1" value={form.max_qty_per_order} onChange={(e) => set('max_qty_per_order')(e.target.value)} />
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <Label htmlFor="weight_grams">Weight (g)</Label>
                <Input id="weight_grams" className="mt-1" type="number" min="0" value={form.weight_grams} onChange={(e) => set('weight_grams')(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="length_mm">Length (mm)</Label>
                <Input id="length_mm" className="mt-1" type="number" min="0" value={form.length_mm} onChange={(e) => set('length_mm')(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="width_mm">Width (mm)</Label>
                <Input id="width_mm" className="mt-1" type="number" min="0" value={form.width_mm} onChange={(e) => set('width_mm')(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="height_mm">Height (mm)</Label>
                <Input id="height_mm" className="mt-1" type="number" min="0" value={form.height_mm} onChange={(e) => set('height_mm')(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="packaging_type">Packaging</Label>
                <Input id="packaging_type" className="mt-1" value={form.packaging_type} onChange={(e) => set('packaging_type')(e.target.value)} placeholder="Carton / jute wrap" />
              </div>
              <div>
                <Label htmlFor="packaging_notes">Packaging notes</Label>
                <Input id="packaging_notes" className="mt-1" value={form.packaging_notes} onChange={(e) => set('packaging_notes')(e.target.value)} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={negotiated} onChange={(e) => setNegotiated(e.target.checked)} /> Negotiated pricing allowed
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={rfqOnly} onChange={(e) => setRfqOnly(e.target.checked)} /> RFQ only
              </label>
              {!rfqOnly && (
                <label className="flex items-center gap-2">
                  RFQ above qty
                  <Input className="w-24" type="number" min="1" value={form.rfq_required_above} onChange={(e) => set('rfq_required_above')(e.target.value)} />
                </label>
              )}
            </div>
            <fieldset>
              <legend className="text-sm font-medium">Available export destinations</legend>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                {countries.map((country) => (
                  <label key={country.code} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={selectedCountries.includes(country.code)}
                      onChange={(e) =>
                        setSelectedCountries((prev) =>
                          e.target.checked
                            ? [...prev, country.code]
                            : prev.filter((code) => code !== country.code)
                        )
                      }
                    />
                    {country.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <Label htmlFor="thumbnail">Product image</Label>
              <input
                id="thumbnail"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                onChange={onFileChange}
                disabled={uploading}
                className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-brand-700"
              />
              <p className="mt-1 text-xs text-muted-foreground">JPEG/PNG/WebP, up to 4 MB.</p>
              {uploading && <p className="mt-2 text-sm text-muted-foreground">Uploading…</p>}
              {imageError && (
                <p className="mt-2 text-sm text-red-600" role="alert">
                  {imageError}
                </p>
              )}
              {form.thumbnail && !uploading && (
                <div className="mt-3 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.thumbnail}
                    alt="Product preview"
                    className="h-20 w-20 rounded-lg border border-border object-cover"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => set('thumbnail')('')}
                  >
                    Remove
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Buyers see one price per channel. Enter the final selling price.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="price_inr">India price (INR ₹)</Label>
                <Input
                  id="price_inr"
                  className="mt-1"
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.price_inr}
                  onChange={(e) => set('price_inr')(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="price_usd">Export price (USD $)</Label>
                <Input
                  id="price_usd"
                  className="mt-1"
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.price_usd}
                  onChange={(e) => set('price_usd')(e.target.value)}
                />
                {priceInr > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Suggested: ${(exportPriceUsd(Math.round(priceInr * 100)) / 100).toFixed(2)}{' '}
                    (₹{INR_PER_USD}/$ + 60% export uplift){' '}
                    <button
                      type="button"
                      className="text-brand-600 underline"
                      onClick={() =>
                        set('price_usd')(
                          (exportPriceUsd(Math.round(priceInr * 100)) / 100).toFixed(2)
                        )
                      }
                    >
                      Use
                    </button>
                  </p>
                )}
              </div>
            </div>
            <div className="sm:max-w-[calc(50%-0.5rem)]">
              <Label htmlFor="stock">Stock available</Label>
              <Input
                id="stock"
                className="mt-1"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={(e) => set('stock')(e.target.value)}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Units ready to ship. Zero puts the product out of stock.
              </p>
            </div>
            <div className="border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Wholesale &amp; quantity tiers</p>
                  <p className="text-xs text-muted-foreground">
                    Tiers are optional and go live after Indikartz admin approval.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setTiers((prev) => [
                      ...prev,
                      {
                        kind: 'tier',
                        buyer_type: 'all',
                        min_qty: '',
                        max_qty: '',
                        unit_price: '',
                        currency_code: 'inr',
                        valid_from: '',
                        valid_until: '',
                      },
                    ])
                  }
                >
                  Add tier
                </Button>
              </div>
              {tiers.map((tier, index) => (
                <div key={index} className="mt-3 grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-4">
                  <label className="text-xs">
                    Min qty
                    <Input className="mt-1" type="number" min="1" value={tier.min_qty} onChange={(e) => setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, min_qty: e.target.value } : t)))} />
                  </label>
                  <label className="text-xs">
                    Max qty
                    <Input className="mt-1" type="number" min="1" value={tier.max_qty} onChange={(e) => setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, max_qty: e.target.value } : t)))} />
                  </label>
                  <label className="text-xs">
                    Unit price
                    <Input className="mt-1" type="number" min="0.01" step="0.01" value={tier.unit_price} onChange={(e) => setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, unit_price: e.target.value } : t)))} />
                  </label>
                  <label className="text-xs">
                    Currency
                    <select className={`${inputClass} mt-1`} value={tier.currency_code} onChange={(e) => setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, currency_code: e.target.value } : t)))}>
                      <option value="inr">INR</option>
                      <option value="usd">USD</option>
                    </select>
                  </label>
                  <label className="text-xs">
                    Kind
                    <select className={`${inputClass} mt-1`} value={tier.kind} onChange={(e) => setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, kind: e.target.value as 'tier' | 'wholesale' } : t)))}>
                      <option value="tier">Quantity tier</option>
                      <option value="wholesale">Wholesale</option>
                    </select>
                  </label>
                  <label className="text-xs">
                    Buyers
                    <select className={`${inputClass} mt-1`} value={tier.buyer_type} onChange={(e) => setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, buyer_type: e.target.value as 'all' | 'business' } : t)))}>
                      <option value="all">All buyers</option>
                      <option value="business">Business only</option>
                    </select>
                  </label>
                  <label className="text-xs">
                    Valid from
                    <Input className="mt-1" type="date" value={tier.valid_from} onChange={(e) => setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, valid_from: e.target.value } : t)))} />
                  </label>
                  <div className="flex items-end gap-2">
                    <label className="flex-1 text-xs">
                      Valid until
                      <Input className="mt-1" type="date" value={tier.valid_until} onChange={(e) => setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, valid_until: e.target.value } : t)))} />
                    </label>
                    <button type="button" className="pb-2 text-xs text-red-600 hover:underline" onClick={() => setTiers((prev) => prev.filter((_, i) => i !== index))}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="hs_code">HS code</Label>
                <Input
                  id="hs_code"
                  className="mt-1"
                  value={form.hs_code}
                  onChange={(e) => set('hs_code')(e.target.value.trim())}
                  placeholder="44201900"
                  inputMode="numeric"
                />
              </div>
              <div>
                <Label htmlFor="gst_rate">GST rate</Label>
                <select
                  id="gst_rate"
                  className={`${inputClass} mt-1`}
                  value={form.gst_rate}
                  onChange={(e) => set('gst_rate')(e.target.value)}
                >
                  {GST_RATES.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}%
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              6-8 digit customs code for export; GST slab for domestic sales.
            </p>
          </div>
        )}

        {step === 3 && (
          <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
            {[
              ['Title', form.title],
              ['Category', form.category],
              ['Origin', form.origin],
              ['India price', `₹${priceInr.toLocaleString('en-IN')}`],
              ['Export price', `$${priceUsd.toLocaleString('en-US')}`],
              ['Stock', `${stock}`],
              ['HS code', form.hs_code],
              ['GST', `${form.gst_rate}%`],
              ['Unit / MOQ', `${form.unit_code} · MOQ ${form.moq}`],
              ['Destinations', selectedCountries.length ? selectedCountries.join(', ') : 'None'],
              ['Tiers', `${tiers.length} pending approval`],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
                <dd className="mt-1 font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0 || saving}
        >
          Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!stepValid}>
            Continue
          </Button>
        ) : (
          <Button onClick={submit} loading={saving}>
            Submit for review
          </Button>
        )}
      </div>
    </div>
  )
}
