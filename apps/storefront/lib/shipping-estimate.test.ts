import test from 'node:test'
import assert from 'node:assert/strict'
import { pdpEstimateBlockedMessage, pdpEstimateRequest } from './shipping-estimate.ts'

test('PDP estimate request needs a product and normalizes item fields', () => {
  assert.equal(pdpEstimateRequest({ productId: '', quantity: 1, countryCode: 'IN' }), null)
  assert.deepEqual(
    pdpEstimateRequest({
      productId: 'prod_1',
      variantId: 'var_1',
      quantity: 2.9,
      countryCode: 'us',
      postalCode: '10001',
    }),
    {
      items: [{ product_id: 'prod_1', variant_id: 'var_1', quantity: 2 }],
      country_code: 'US',
      postal_code: '10001',
    }
  )
  assert.deepEqual(
    pdpEstimateRequest({ productId: 'prod_1', variantId: null, quantity: 0, countryCode: '' }),
    { items: [{ product_id: 'prod_1', quantity: 1 }], country_code: 'IN' }
  )
})

test('blocked estimate message prefers resolved message then shipping reason then issue', () => {
  assert.equal(pdpEstimateBlockedMessage(null), null)
  assert.equal(pdpEstimateBlockedMessage({ blocked: false, shipping: { allowed: true } }), null)
  assert.equal(
    pdpEstimateBlockedMessage({
      blocked: true,
      message: 'Blocked destination',
      shipping: { allowed: false, blocked_reason: 'No service' },
    }),
    'Blocked destination'
  )
  assert.equal(
    pdpEstimateBlockedMessage({
      blocked: true,
      message: null,
      shipping: { allowed: false, blocked_reason: 'No service' },
    }),
    'No service'
  )
  assert.equal(
    pdpEstimateBlockedMessage({ blocked: true, issues: [{ reason: 'Minimum order 3 units.' }] }),
    'Minimum order 3 units.'
  )
  assert.equal(
    pdpEstimateBlockedMessage({ blocked: true }),
    'Delivery is unavailable for this destination.'
  )
})
