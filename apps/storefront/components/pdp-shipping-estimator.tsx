'use client'

import { useState } from 'react'
import { Globe, MapPin, Truck } from 'lucide-react'
import { formatInr, formatUsd } from '@/lib/products'
import { useStorefrontPreferences } from '@/components/storefront-preferences'

const EXPORT_COUNTRIES = [
  { code: 'US', days: '5–7' },
  { code: 'GB', days: '4–6' },
  { code: 'AE', days: '3–5' },
  { code: 'DE', days: '5–8' },
  { code: 'SG', days: '3–5' },
] as const

export function PdpShippingEstimator({
  priceInr,
  priceUsd,
  exportable,
}: {
  priceInr: number
  priceUsd: number
  exportable: boolean
}) {
  const [mode, setMode] = useState<'india' | 'global'>('india')
  const [pincode, setPincode] = useState('')
  const [checkedPin, setCheckedPin] = useState<string | null>(null)
  const [countryCode, setCountryCode] = useState<string>('US')
  const { t } = useStorefrontPreferences()

  const selectedCountry =
    EXPORT_COUNTRIES.find((c) => c.code === countryCode) ?? EXPORT_COUNTRIES[0]
  const freeDomestic = priceInr >= 99900

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t('pdp.shipTitle')}
        </span>
        <div className="inline-flex rounded-full border border-border bg-muted p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('india')}
            className={`rounded-full px-3 py-1 font-medium transition-colors ${
              mode === 'india'
                ? 'bg-saffron-400 text-obsidian-950 font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            India (INR)
          </button>
          <button
            type="button"
            disabled={!exportable}
            onClick={() => setMode('global')}
            className={`rounded-full px-3 py-1 font-medium transition-colors disabled:opacity-40 ${
              mode === 'global'
                ? 'bg-saffron-400 text-obsidian-950 font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Global Export
          </button>
        </div>
      </div>

      {mode === 'india' ? (
        <div className="mt-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (/^\d{6}$/.test(pincode.trim())) {
                setCheckedPin(pincode.trim())
              }
            }}
            className="flex gap-2"
          >
            <label className="relative flex-1">
              <span className="sr-only">Enter 6-digit Indian PIN code</span>
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-saffron-400"
                aria-hidden
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                pattern="\d{6}"
                placeholder="Enter 6-digit PIN (e.g. 110001)"
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="h-10 w-full rounded-full border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground"
              />
            </label>
            <button
              type="submit"
              disabled={pincode.length !== 6}
              className="h-10 rounded-full border border-saffron-400/40 px-4 text-xs font-semibold text-saffron-400 transition-colors hover:bg-saffron-400 hover:text-obsidian-950 disabled:opacity-40"
            >
              Check
            </button>
          </form>
          <p className="mt-2.5 flex items-center gap-2 text-xs text-muted-foreground">
            <Truck className="h-4 w-4 shrink-0 text-saffron-400" aria-hidden />
            {checkedPin ? (
              <span>
                {t('pdp.deliveryTo', { pin: checkedPin })} ·{' '}
                {freeDomestic ? t('pdp.freeShipping') : t('pdp.standardShipping', { amount: formatInr(9900) })} · COD &amp; UPI
              </span>
            ) : (
              <span>
                {freeDomestic
                  ? `${t('pdp.qualifiesFree')} · ${t('pdp.gstIncluded')}`
                  : t('pdp.standardIn', { amount: formatInr(9900) })}
              </span>
            )}
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          <label className="block">
            <span className="sr-only">Select destination country</span>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="h-10 w-full rounded-full border border-border bg-background px-4 text-sm text-foreground"
            >
              {EXPORT_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {t(`estCountry.${c.code}`)} — {c.days} {t('pdp.estDays')}
                </option>
              ))}
            </select>
          </label>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Globe className="h-4 w-4 shrink-0 text-saffron-400" aria-hidden />
            <span>
              Delivered Duty Paid (DDP) to <strong className="text-foreground">{t(`estCountry.${selectedCountry.code}`)}</strong>:{' '}
              {formatUsd(priceUsd)} incl. export handling, commercial invoice &amp; COO.
            </span>
          </p>
        </div>
      )}
    </div>
  )
}
