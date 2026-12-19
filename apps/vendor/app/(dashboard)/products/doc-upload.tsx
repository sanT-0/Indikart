'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

const KINDS = [
  ['other', 'Other'],
  ['certificate_of_origin', 'Certificate of origin'],
  ['test_report', 'Test report'],
  ['license', 'License'],
  ['label_artwork', 'Label artwork'],
  ['insurance', 'Insurance'],
]

// Uploads one private compliance document (file → base64 → vendor proxy).
export function DocUpload({ productId, productTitle }: { productId: string; productTitle: string }) {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [kind, setKind] = useState('other')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function upload() {
    if (!file) {
      setError('Choose a PDF, JPEG, PNG or WebP file first.')
      return
    }
    setError(null)
    setBusy(true)
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('read failed'))
        reader.readAsDataURL(file)
      })
      const base64 = dataUrl.split(',')[1] ?? ''
      const res = await fetch('/api/products/documents', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          product: productId,
          file_name: file.name,
          mime_type: file.type,
          content_base64: base64,
          kind,
        }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(body.message ?? 'Could not upload the document.')
        return
      }
      setFile(null)
      router.refresh()
    } catch {
      setError('Could not upload the document.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          aria-label={`Compliance document file for ${productTitle}`}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="w-44 text-xs"
        />
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          aria-label={`Document kind for ${productTitle}`}
          className="h-7 rounded-lg border border-border bg-white px-1.5 text-xs"
        >
          {KINDS.map(([value, labelText]) => (
            <option key={value} value={value}>
              {labelText}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={upload}
          disabled={busy}
          className="rounded-lg bg-brand-600 px-2 py-1 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? 'Uploading…' : 'Upload'}
        </button>
      </div>
      {error && (
        <p className="text-xs text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}