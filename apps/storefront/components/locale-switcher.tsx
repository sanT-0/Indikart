'use client'

import { Globe } from 'lucide-react'
import { LOCALES } from '@/lib/i18n'
import { useStorefrontPreferences } from '@/components/storefront-preferences'

export function LocaleSwitcher() {
  const { locale, setLocale, t } = useStorefrontPreferences()

  return (
    <label className="relative inline-flex h-11 items-center gap-1.5 rounded-xl px-2 text-muted-foreground transition-colors hover:text-foreground">
      <Globe className="h-4 w-4" aria-hidden />
      <span className="sr-only">{t('common.language')}</span>
      <select
        value={locale}
        onChange={(e) => setLocale(e.target.value as (typeof LOCALES)[number]['code'])}
        className="cursor-pointer appearance-none bg-transparent pr-1 text-xs font-medium outline-none"
      >
        {LOCALES.map((l) => (
          <option key={l.code} value={l.code} className="bg-background text-foreground">
            {l.label}
          </option>
        ))}
      </select>
    </label>
  )
}
