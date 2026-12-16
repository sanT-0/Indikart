'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@indikart/ui'
import { useCart } from '@/components/cart-provider'

export type RfqProductOption = {
  product_id: string
  variant_id: string | null
  handle: string
  title: string
  unit: string
  vendor: string
}

export type RfqCountryOption = { code: string; name: string }

type RfqLine = {
  product_id: string
  variant_id: string | null
  title: string
  quantity: number
  unit: string
}

type Attachment = { file_name: string; mime_type: string; content_base64: string }

const MAX_FILES = 3
const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])
const INCOTERMS = ['DDP', 'DAP', 'CIF', 'FOB', 'EXW']

const field =
  'mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground'

export function RfqRequestForm({
  products,
  countries,
  initialItems,
  initialCountry,
  fromCart,
  defaults,
}: {
  products: RfqProductOption[]
  countries: RfqCountryOption[]
  initialItems: RfqLine[]
  initialCountry: string
  fromCart: boolean
  defaults: {
    company_name: string
    contact_name: string
    contact_phone: string
    email: string
  }
}) {
  const router = useRouter()
  const { items: cartItems, loading: cartLoading } = useCart()
  const [lines, setLines] = useState<RfqLine[]>(initialItems)
  const [addProductId, setAddProductId] = useState('')
  const [country, setCountry] = useState(initialCountry)
  const [city, setCity] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [address1, setAddress1] = useState('')
  const [companyName, setCompanyName] = useState(defaults.company_name)
  const [contactName, setContactName] = useState(defaults.contact_name)
  const [contactPhone, setContactPhone] = useState(defaults.contact_phone)
  const [incoterms, setIncoterms] = useState('DDP')
  const [notes, setNotes] = useState('')
  const [files, setFiles] = useState<Attachment[]>([])
  const [fileError, setFileError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const prefilledFromCart = useRef(false)

  useEffect(() => {
    if (!fromCart || cartLoading || prefilledFromCart.current) return
    prefilledFromCart.current = true
    if (!cartItems.length) return
    const mapped: RfqLine[] = []
    for (const item of cartItems) {
      const option =
        products.find((p) => item.product_id && p.product_id === item.product_id) ??
        products.find((p) => p.handle === item.product_handle)
      if (!option) continue
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1))
      const existing = mapped.find((l) => l.product_id === option.product_id)
      if (existing) existing.quantity += qty
      else
        mapped.push({
          product_id: option.product_id,
          variant_id: item.variant_id ?? option.variant_id,
          title: option.title,
          quantity: qty,
          unit: option.unit,
        })
    }
    if (mapped.length) setLines(mapped)
  }, [fromCart, cartLoading, cartItems, products])

  const addLine = () => {
    const option = products.find((p) => p.product_id === addProductId)
    if (!option) return
    setLines((prev) => {
      if (prev.some((l) => l.product_id === option.product_id)) {
        return prev.map((l) =>
          l.product_id === option.product_id ? { ...l, quantity: l.quantity + 1 } : l
        )
      }
      return [
        ...prev,
        {
          product_id: option.product_id,
          variant_id: option.variant_id,
          title: option.title,
          quantity: 1,
          unit: option.unit,
        },
      ]
    })
    setAddProductId('')
  }

  const onFiles = async (list: FileList | null) => {
    setFileError(null)
    if (!list?.length) return
    const next = [...files]
    for (const file of Array.from(list)) {
      if (next.length >= MAX_FILES) {
        setFileError(`Attach at most ${MAX_FILES} files.`)
        break
      }
      if (!ALLOWED_MIME.has(file.type)) {
        setFileError(`${file.name}: PDF, image, text, Word or Excel files only.`)
        continue
      }
      if (file.size > MAX_BYTES) {
        setFileError(`${file.name} is larger than 5 MB.`)
        continue
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('Could not read file.'))
        reader.readAsDataURL(file)
      }).catch(() => '')
      if (!dataUrl) continue
      next.push({
        file_name: file.name,
        mime_type: file.type || 'application/octet-stream',
        content_base64: dataUrl.slice(dataUrl.indexOf(',') + 1),
      })
    }
    setFiles(next)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!lines.length) {
      setError('Add at least one product to the quotation request.')
      return
    }
    if (lines.some((l) => !Number.isInteger(l.quantity) || l.quantity < 1)) {
      setError('Every quantity must be a whole number of at least 1.')
      return
    }
    setPending(true)
    try {
      const res = await fetch('/api/rfqs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          items: lines.map((l) => ({
            product_id: l.product_id,
            variant_id: l.variant_id,
            quantity: l.quantity,
          })),
          destination_country: country,
          destination_city: city,
          destination_postal_code: postalCode,
          incoterms,
          company_name: companyName,
          contact_name: contactName,
          contact_phone: contactPhone,
          notes,
          source: fromCart ? 'cart' : 'pdp',
          shipping_address: {
            address_1: address1,
            city,
            postal_code: postalCode,
          },
          attachments: files,
        }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(String(body.message ?? 'The quotation request could not be sent.'))
        return
      }
      router.push(`/account/rfqs/${body.rfq.id}`)
    } catch {
      setError('The quotation request could not be sent. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold">Products &amp; quantities</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          We share these items with the seller(s) so they can send a firm quote.
        </p>

        {lines.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            No products added yet. Choose a product below or start from a product page.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {lines.map((line, index) => (
              <li
                key={line.product_id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{line.title}</p>
                  <p className="text-xs text-muted-foreground">Unit: {line.unit}</p>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  Qty
                  <input
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={line.quantity}
                    aria-label={`Quantity for ${line.title}`}
                    onChange={(e) => {
                      const qty = Number(e.target.value)
                      setLines((prev) =>
                        prev.map((l, i) => (i === index ? { ...l, quantity: qty } : l))
                      )
                    }}
                    className="h-9 w-24 rounded-lg border border-border bg-background px-2 text-sm text-foreground"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                  className="rounded-lg border border-border px-2 py-1 text-xs text-muted-foreground hover:text-red-500"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="min-w-[240px] flex-1 text-sm font-medium">
            Add a product
            <select
              value={addProductId}
              onChange={(e) => setAddProductId(e.target.value)}
              className={field}
            >
              <option value="">Select a product…</option>
              {products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.title} · {p.vendor}
                </option>
              ))}
            </select>
          </label>
          <Button type="button" variant="outline" onClick={addLine} disabled={!addProductId}>
            Add
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Need a product that isn&apos;t listed? Mention it in the notes below.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold">Delivery &amp; buyer details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rfq-country" className="text-sm font-medium">
              Destination country
            </label>
            <select
              id="rfq-country"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className={field}
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rfq-incoterms" className="text-sm font-medium">
              Preferred incoterm
            </label>
            <select
              id="rfq-incoterms"
              value={incoterms}
              onChange={(e) => setIncoterms(e.target.value)}
              className={field}
            >
              {INCOTERMS.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rfq-company" className="text-sm font-medium">
              Company name
            </label>
            <input
              id="rfq-company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Your business or shop"
              className={field}
            />
          </div>
          <div>
            <label htmlFor="rfq-contact" className="text-sm font-medium">
              Contact name <span className="text-red-500">*</span>
            </label>
            <input
              id="rfq-contact"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="rfq-phone" className="text-sm font-medium">
              Phone
            </label>
            <input
              id="rfq-phone"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="rfq-address" className="text-sm font-medium">
              Street address
            </label>
            <input
              id="rfq-address"
              value={address1}
              onChange={(e) => setAddress1(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="rfq-city" className="text-sm font-medium">
              City
            </label>
            <input
              id="rfq-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="rfq-postal" className="text-sm font-medium">
              Postal code
            </label>
            <input
              id="rfq-postal"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className={field}
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Quote replies are sent to {defaults.email}.
        </p>
        <div className="mt-4">
          <label htmlFor="rfq-notes" className="text-sm font-medium">
            Notes for the seller
          </label>
          <textarea
            id="rfq-notes"
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Target price, packaging, labels, private-label needs, delivery deadline…"
            className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold">Attachments (optional)</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Up to 3 files, 5 MB each (PDF, image, text, Word or Excel). Stored privately and shared only
          with the seller and Indikartz operators.
        </p>
        <input
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.xlsx,.docx"
          onChange={(e) => void onFiles(e.target.files)}
          className="mt-3 block text-sm text-muted-foreground"
          aria-label="Attach files to the quotation request"
        />
        {fileError && (
          <p className="mt-2 text-xs text-red-500" role="alert">
            {fileError}
          </p>
        )}
        {files.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {files.map((file, index) => (
              <li key={`${file.file_name}-${index}`} className="flex items-center justify-between gap-2">
                <span className="truncate">{file.file_name}</span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index))}
                  className="text-xs text-muted-foreground hover:text-red-500"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {error && (
        <p
          className="rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-sm text-red-500"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="gold" size="lg" disabled={pending} className="rounded-full">
          {pending ? 'Sending request…' : 'Send quotation request'}
        </Button>
        <Link href="/account/rfqs" className="text-sm text-muted-foreground hover:text-foreground">
          Cancel
        </Link>
      </div>
    </form>
  )
}
