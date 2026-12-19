// Static-page copy lives in lib/i18n/pages/<locale>.ts. English is the source
// of truth; every other locale must ship the same structure so no page renders
// half-translated or loses a section.
import test from "node:test"
import assert from "node:assert/strict"
import { enPages } from "./i18n/pages/en.ts"
import { hiPages } from "./i18n/pages/hi.ts"
import { taPages } from "./i18n/pages/ta.ts"
import { arPages } from "./i18n/pages/ar.ts"
import { frPages } from "./i18n/pages/fr.ts"
import { dePages } from "./i18n/pages/de.ts"
import { esPages } from "./i18n/pages/es.ts"

const LOCALES = { hi: hiPages, ta: taPages, ar: arPages, fr: frPages, de: dePages, es: esPages }

type Section = {
  title: string
  paragraphs?: string[]
  items?: { label?: string; text: string }[]
  ordered?: boolean
  qa?: { q: string; a: string }[]
}

const shape = (sections: Section[]) =>
  sections.map((section) => ({
    title: true,
    paragraphs: section.paragraphs?.length ?? 0,
    items: section.items?.length ?? 0,
    labelledItems: section.items?.filter((item) => item.label).length ?? 0,
    ordered: section.ordered === true,
    qa: section.qa?.length ?? 0,
  }))

const enShape = Object.entries(enPages).map(([page, doc]) => [page, shape(doc.sections)])

test("every locale ships the same pages, sections and block counts as English", () => {
  for (const [locale, pages] of Object.entries(LOCALES)) {
    assert.deepEqual(
      Object.entries(pages).map(([page, doc]) => [page, shape(doc.sections)]),
      enShape,
      `${locale} page structure differs from English`
    )
  }
})

test("every locale keeps the same optional blocks (paragraphs, items, qa)", () => {
  for (const [locale, pages] of Object.entries(LOCALES)) {
    for (const [page, doc] of Object.entries(pages)) {
      const en = enPages[page as keyof typeof enPages]
      assert.equal(!!doc.updated, !!en.updated, `${locale}.${page} updated block`)
      assert.equal(doc.sections.length, en.sections.length, `${locale}.${page} section count`)
      doc.sections.forEach((section, index) => {
        const source = en.sections[index]
        assert.equal(!!section.paragraphs, !!source.paragraphs, `${locale}.${page}[${index}] paragraphs`)
        assert.equal(!!section.items, !!source.items, `${locale}.${page}[${index}] items`)
        assert.equal(!!section.qa, !!source.qa, `${locale}.${page}[${index}] qa`)
        assert.equal(section.ordered === true, source.ordered === true, `${locale}.${page}[${index}] ordered`)
        section.items?.forEach((item, itemIndex) => {
          assert.equal(
            !!item.label,
            !!source.items?.[itemIndex]?.label,
            `${locale}.${page}[${index}].items[${itemIndex}] label`
          )
        })
      })
    }
  }
})

test("no translated string is empty and every link markup is well formed", () => {
  const strings: string[] = []
  const collect = (value: unknown) => {
    if (typeof value === "string") strings.push(value)
    else if (Array.isArray(value)) value.forEach(collect)
    else if (value && typeof value === "object") Object.values(value).forEach(collect)
  }
  for (const pages of [enPages, ...Object.values(LOCALES)]) collect(pages)

  for (const text of strings) {
    assert.ok(text.trim().length > 0, "empty string in page copy")
    const opens = (text.match(/\[\[/g) ?? []).length
    const closes = (text.match(/\]\]/g) ?? []).length
    assert.equal(opens, closes, `unbalanced link markup: ${text}`)
    for (const match of text.matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\]/g)) {
      assert.ok(match[2].startsWith("/") || match[2].startsWith("mailto:"), `bad href: ${match[2]}`)
    }
  }
})
