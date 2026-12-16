import test from 'node:test'
import assert from 'node:assert/strict'
import {
  exportPriceUsd,
  filterProducts,
  formatInr,
  formatUsd,
  getProduct,
  products,
} from './products.ts'

test('exportPriceUsd returns integer cents and scales with INR', () => {
  for (const p of products) {
    assert.equal(p.priceUsd, exportPriceUsd(p.priceInr))
    assert.ok(Number.isInteger(p.priceUsd), `${p.handle} USD must be integer cents`)
    assert.ok(p.priceUsd > 0)
  }
  assert.ok(exportPriceUsd(200000) > exportPriceUsd(100000))
})

test('filterProducts by category', () => {
  const list = filterProducts(products, { category: 'Textiles' })
  assert.ok(list.length > 0)
  assert.ok(list.every((p) => p.category === 'Textiles'))
})

test('filterProducts by free text matches title and vendor', () => {
  assert.deepEqual(
    filterProducts(products, { q: 'saffron' }).map((p) => p.handle),
    ['kashmiri-saffron']
  )
  assert.ok(filterProducts(products, { q: 'KANCHI' }).length === 1)
})

test('filterProducts combines category and text, and handles no match', () => {
  assert.equal(filterProducts(products, { category: 'Textiles', q: 'saffron' }).length, 0)
  assert.equal(filterProducts(products, { q: 'zzz-no-such-thing' }).length, 0)
  assert.equal(filterProducts(products, {}).length, products.length)
})

test('getProduct and money formatting', () => {
  assert.equal(getProduct('kashmiri-saffron')?.title, 'Kashmiri Saffron (1g)')
  assert.equal(getProduct('nope'), undefined)
  assert.match(formatInr(249900), /2,499/)
  assert.match(formatUsd(4758), /\$48/)
})
