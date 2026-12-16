'use client'

import { Heart } from 'lucide-react'
import { formatInr, formatUsd } from '@/lib/products'
import { useStorefrontPreferences } from '@/components/storefront-preferences'

export function PdpPriceAndSave({
  handle,
  title,
  priceInr,
  priceUsd,
}: {
  handle: string
  title: string
  priceInr: number
  priceUsd: number
}) {
  const { currency, isWishlisted, toggleWishlist, t } = useStorefrontPreferences()
  const saved = isWishlisted(handle)

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4">
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-3xl font-extrabold tracking-tight text-foreground">
            {currency === 'INR' ? formatInr(priceInr) : formatUsd(priceUsd)}
          </span>
          <span className="text-base font-medium text-muted-foreground">
            {currency === 'INR' ? `≈ ${formatUsd(priceUsd)} export` : `${formatInr(priceInr)} India`}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Inclusive of GST in India · Export duties &amp; customs paperwork calculated at checkout
        </p>
      </div>

      <button
        type="button"
        onClick={() => toggleWishlist(handle)}
        aria-label={saved ? `Remove ${title} from saved items` : `Save ${title} to wishlist`}
        aria-pressed={saved}
        className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors ${
          saved
            ? 'border-saffron-400 bg-saffron-400 text-obsidian-950'
            : 'border-border bg-muted/50 text-foreground hover:border-saffron-400/60 hover:text-saffron-400'
        }`}
      >
        <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden />
        <span>{saved ? t('wish.saved') : t('wish.save')}</span>
      </button>
    </div>
  )
}
