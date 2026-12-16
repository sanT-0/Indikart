import { en, type Dict } from './en'
import { hi } from './hi'
import { ta } from './ta'
import { ar } from './ar'
import { fr } from './fr'
import { de } from './de'
import { es } from './es'

export type Locale = 'en' | 'hi' | 'ta' | 'ar' | 'fr' | 'de' | 'es'

export const LOCALE_COOKIE = 'indikart-locale'
export const DEFAULT_LOCALE: Locale = 'en'

export const LOCALES: { code: Locale; label: string; rtl?: boolean }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
]

const dictionaries: Record<Locale, Dict> = { en, hi, ta, ar, fr, de, es }

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && value in dictionaries
}

export function isRtl(locale: Locale): boolean {
  return LOCALES.find((l) => l.code === locale)?.rtl === true
}

export function getDict(locale: Locale): Dict {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE]
}

export type { Dict }
export type Translator = (key: string, params?: Record<string, string | number>) => string

/** Resolve "drawer.title" against a dict, with {placeholder} substitution. */
export function translate(dict: Dict, key: string, params?: Record<string, string | number>): string {
  let text: unknown = dict
  for (const part of key.split('.')) {
    text = (text as Record<string, unknown>)?.[part]
  }
  let out = typeof text === 'string' ? text : key
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      out = out.replaceAll(`{${name}}`, String(value))
    }
  }
  return out
}
