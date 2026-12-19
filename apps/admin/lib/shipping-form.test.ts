import test from 'node:test'
import assert from 'node:assert/strict'
import { parseShippingForm } from './shipping-form.ts'

function form(entries: Record<string, string>): FormData {
  const data = new FormData()
  for (const [key, value] of Object.entries(entries)) data.set(key, value)
  return data
}

test('shipping form converts rupees to paise and keeps checkbox/day fields', () => {
  const parsed = parseShippingForm(
    form({
      country_code: 'us',
      is_allowed: 'on',
      shipping_fee: '1200.50',
      handling_fee: '75.25',
      duty_pct: '7.5',
      tax_pct: '2.5',
      min_days: '3',
      max_days: '5',
      blocked_reason: '  Test hold  ',
    })
  )
  assert.deepEqual(parsed, {
    ok: true,
    payload: {
      country_code: 'US',
      is_allowed: true,
      shipping_fee: 120050,
      handling_fee: 7525,
      duty_pct: 7.5,
      tax_pct: 2.5,
      min_days: 3,
      max_days: 5,
      blocked_reason: 'Test hold',
    },
  })
})

test('shipping form allows clearing delivery days and unchecked allowed', () => {
  const parsed = parseShippingForm(
    form({
      country_code: 'ae',
      shipping_fee: '',
      handling_fee: '0',
      duty_pct: '5',
      tax_pct: '0',
      min_days: '',
      max_days: '',
    })
  )
  assert.deepEqual(parsed, {
    ok: true,
    payload: {
      country_code: 'AE',
      is_allowed: false,
      shipping_fee: 0,
      handling_fee: 0,
      duty_pct: 5,
      tax_pct: 0,
      min_days: '',
      max_days: '',
      blocked_reason: '',
    },
  })
})

test('shipping form rejects invalid country, fees, percentages and day ranges', () => {
  const base = {
    country_code: 'US',
    shipping_fee: '0',
    handling_fee: '0',
    duty_pct: '5',
    tax_pct: '0',
  }
  assert.equal(parseShippingForm(form({ ...base, country_code: 'usa' })).ok, false)
  assert.equal(parseShippingForm(form({ ...base, shipping_fee: '-1' })).ok, false)
  assert.equal(parseShippingForm(form({ ...base, handling_fee: 'abc' })).ok, false)
  assert.equal(parseShippingForm(form({ ...base, duty_pct: '101' })).ok, false)
  assert.equal(parseShippingForm(form({ ...base, tax_pct: '-0.1' })).ok, false)
  assert.equal(parseShippingForm(form({ ...base, min_days: '5', max_days: '3' })).ok, false)
  assert.equal(parseShippingForm(form({ ...base, min_days: '1.5', max_days: '3' })).ok, false)
})
