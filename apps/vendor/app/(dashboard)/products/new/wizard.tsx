'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input, Label } from '@indikart/ui'
import { exportPriceUsd, INR_PER_USD } from '@indikart/ui/utils'

const STEPS = ['Details', 'Pricing', 'Compliance', 'Review'] as const

const GST_RATES = [0, 5, 12, 18, 28]

const inputClass =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export function ProductWizard({ categories }: { categories: string[] }) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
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
