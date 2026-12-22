import test from 'node:test'
import assert from 'node:assert/strict'
import { filterProductSuggestions, pickFeaturedProducts, registerPoke } from './not-found.ts'
import type { Product } from './products.ts'

const product = (handle: string, title: string, category: string, vendor = 'Maker', origin = 'India'): Product => ({
  handle,
  title,
  category,
  vendor,
  origin,
  description: '',
  story: '',
  priceInr: 10000,
  priceUsd: 1200,
  hsCode: '',
  exportable: true,
  emoji: '📦',
  gradient: '',
})

const catalog: Product[] = [
  product('a', 'Brass Statue', 'Handicrafts'),
  product('b', 'Silk Saree', 'Textiles'),
  product('c', 'Brass Lamp', 'Handicrafts'),
  product('d', 'Darjeeling Tea', 'Spices & Tea'),
  product('e', 'Neem Wash', 'Ayurveda', 'Kaya Herbs', 'Kerala'),
  product('f', 'Terracotta Set', 'Home'),
]

test('featured products prefer one item per category and fill the limit', () => {
  const picked = pickFeaturedProducts(catalog, 4)
  assert.deepEqual(
    picked.map((p) => p.handle),
    ['a', 'b', 'd', 'e']
  )
})

test('featured products fill from remaining items when categories run out', () => {
  const picked = pickFeaturedProducts(catalog, 6)
  assert.equal(picked.length, 6)
  assert.deepEqual(
    picked.slice(0, 5).map((p) => p.handle),
    ['a', 'b', 'd', 'e', 'f']
  )
  assert.deepEqual(picked.slice(5).map((p) => p.handle), ['c'])
})

test('suggestions only run for a non-empty query and match multiple fields', () => {
  assert.deepEqual(filterProductSuggestions(catalog, '   '), [])
  assert.deepEqual(filterProductSuggestions(catalog, 'brass').map((p) => p.handle), ['a', 'c'])
  assert.deepEqual(filterProductSuggestions(catalog, 'textiles').map((p) => p.handle), ['b'])
  assert.deepEqual(filterProductSuggestions(catalog, 'kerala').map((p) => p.handle), ['e'])
})

test('suggestions respect the limit and return nothing on a miss', () => {
  assert.deepEqual(filterProductSuggestions(catalog, 'brass', 1).map((p) => p.handle), ['a'])
  assert.deepEqual(filterProductSuggestions(catalog, 'zzz'), [])
})

test('rapid pokes make the troll dizzy on the fourth and reset the streak', () => {
  let state = { reaction: 'wow' as 'wow' | 'dizzy', recent: [] as number[] }
  for (const now of [0, 400, 800, 1200]) {
    state = registerPoke(state.recent, now)
    assert.equal(state.reaction, now === 1200 ? 'dizzy' : 'wow')
  }
  assert.deepEqual(state.recent, [])
})

test('slow pokes stay friendly and stale pokes fall out of the window', () => {
  let state = registerPoke([], 0)
  state = registerPoke(state.recent, 3000)
  assert.equal(state.reaction, 'wow')
  assert.deepEqual(state.recent, [3000])
  state = registerPoke(state.recent, 3500)
  state = registerPoke(state.recent, 4000)
  assert.equal(state.reaction, 'wow')
  assert.equal(state.recent.length, 3)
})
