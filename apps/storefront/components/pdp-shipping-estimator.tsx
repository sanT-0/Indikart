'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Globe, MapPin, Truck } from 'lucide-react'
import { formatInr, formatUsd } from '@/lib/products'
import { useStorefrontPreferences } from '@/components/storefront-preferences'

const FALLBACK_COUNTRIES = [
  { code: 'US', name: 'United States', min_days: 5, max_days: 7 },
  { code: 'GB', name: 'United Kingdom', min_days: 4, max_days: 6 },
  { code: 'CA', name: 'Canada', min_days: 5, max_days: 8 },
  { code: 'AE', name: 'United Arab Emirates', min_days: 3, max_days: 5 },
  { code: 'AU', name: 'Australia', min_days: 6, max_days: 9 },
]
const DESTINATION_COOKIE = 'indikartz_destination'

export function PdpShippingEstimator({
  priceInr,
  priceUsd,
  exportable,
  destinations = FALLBACK_COUNTRIES,
}: {
  priceInr: number
  priceUsd: number
  exportable: boolean
  destinations?: { code: string; name: string; min_days?: number | null; max_days?: number | null }[]
}) {
  const [mode, setMode] = useState<'india' | 'global'>('india')
  const [pincode, setPincode] = useState('')
  const [checkedPin, setCheckedPin] = useState<string | null>(null)
  const router = useRouter()
  const options = destinations.length ? destinations : FALLBACK_COUNTRIES
  const [countryCode, setCountryCode] = useState<string>(
    options.find((c) => c.code === 'US')?.code ?? options[0]?.code ?? 'US'
  )
  const { t } = useStorefrontPreferences()

  const selectedCountry = options.find((c) => c.code === countryCode) ?? options[0]
  const freeDomestic = priceInr >= 99900
  const days = (c: { min_days?: number | null; max_days?: number | null }) =>
    c.min_days && c.max_days ? `${c.min_days}–${c.max_days}` : '—'
  const countryName = (c: { code: string; name: string }) => {
    const translated = t(`estCountry.${c.code}`)
    return translated === `estCountry.${c.code}` ? c.name : translated
  }
  const chooseCountry = (code: string) => {
    setCountryCode(code)
    document.cookie = `${DESTINATION_COOKIE}=${code}; path=/; max-age=${180 * 24 * 3600}; samesite=lax`
    router.refresh()
  }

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
              onChange={(e) => chooseCountry(e.target.value)}
              className="h-10 w-full rounded-full border border-border bg-background px-4 text-sm text-foreground"
            >
              {options.map((c) => (
                <option key={c.code} value={c.code}>
                  {countryName(c)} — {days(c)} {t('pdp.estDays')}
                </option>
              ))}
            </select>
          </label>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Globe className="h-4 w-4 shrink-0 text-saffron-400" aria-hidden />
            <span>
              Delivered Duty Paid (DDP) to <strong className="text-foreground">{countryName(selectedCountry)}</strong>:{' '}
              {formatUsd(priceUsd)} incl. export handling, commercial invoice &amp; COO.
            </span>
          </p>
        </div>
      )}
    </div>
  )
}
