// The 404 page renders `notFound.*` from every locale. English defines the
// shape; each translation must carry the same non-empty keys.
import test from 'node:test'
import assert from 'node:assert/strict'
import { en } from './i18n/en.ts'
import { hi } from './i18n/hi.ts'
import { ta } from './i18n/ta.ts'
import { ar } from './i18n/ar.ts'
import { fr } from './i18n/fr.ts'
import { de } from './i18n/de.ts'
import { es } from './i18n/es.ts'

const OTHERS = { hi, ta, ar, fr, de, es }
const KEYS = Object.keys(en.notFound).sort()

test('every locale has the same non-empty notFound keys as English', () => {
  for (const [locale, dict] of Object.entries(OTHERS)) {
    assert.deepEqual(Object.keys(dict.notFound).sort(), KEYS, `${locale} notFound keys`)
    for (const key of KEYS) {
      const value = (dict.notFound as Record<string, string>)[key]
      assert.ok(value.trim().length > 0, `${locale}.notFound.${key} is empty`)
    }
  }
})
