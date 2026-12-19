import { cookies } from 'next/headers'
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  getDict,
  isLocale,
  isRtl,
  translate,
  type Dict,
  type Locale,
  type Translator,
} from './index'

export { isLocale, isRtl }

// Server components read the same cookie the client switcher writes.
export async function getLocale(): Promise<Locale> {
  const locale = (await cookies()).get(LOCALE_COOKIE)?.value
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function getT(): Promise<{
  locale: Locale
  rtl: boolean
  t: Translator
  dict: Dict
}> {
  const locale = await getLocale()
  const dict = getDict(locale)
  return {
    locale,
    rtl: isRtl(locale),
    t: (key, params) => translate(dict, key, params),
    dict,
  }
}
