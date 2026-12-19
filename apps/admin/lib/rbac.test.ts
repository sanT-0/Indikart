import test from 'node:test'
import assert from 'node:assert/strict'
import { ADMIN_ROLES, ROLE_AREAS, can, type AdminArea } from './rbac.ts'

test('admin can reach every area', () => {
  for (const area of Object.values(ROLE_AREAS).flat() as AdminArea[]) {
    assert.equal(can('admin', area), true, `admin should reach ${area}`)
  }
})

test('ops can run operations but not finance, settings or audit', () => {
  assert.equal(can('ops', 'orders'), true)
  assert.equal(can('ops', 'export-ops'), true)
  assert.equal(can('ops', 'products'), true)
  assert.equal(can('ops', 'notifications'), true)
  assert.equal(can('ops', 'payouts'), false)
  assert.equal(can('ops', 'payments'), false)
  assert.equal(can('ops', 'reports'), false)
  assert.equal(can('ops', 'settings'), false)
  assert.equal(can('ops', 'audit'), false)
})

test('finance can see money areas but not catalogue, compliance or settings', () => {
  assert.equal(can('finance', 'payouts'), true)
  assert.equal(can('finance', 'payments'), true)
  assert.equal(can('finance', 'reports'), true)
  assert.equal(can('finance', 'orders'), true)
  assert.equal(can('finance', 'products'), false)
  assert.equal(can('finance', 'catalogue'), false)
  assert.equal(can('finance', 'compliance'), false)
  assert.equal(can('finance', 'notifications'), false)
  assert.equal(can('finance', 'settings'), false)
  assert.equal(can('finance', 'audit'), false)
})

test('support can serve buyers, vendors and tickets but nothing financial', () => {
  assert.equal(can('support', 'buyers'), true)
  assert.equal(can('support', 'vendors'), true)
  assert.equal(can('support', 'suppliers'), true)
  assert.equal(can('support', 'tickets'), true)
  assert.equal(can('support', 'notifications'), true)
  assert.equal(can('support', 'payouts'), false)
  assert.equal(can('support', 'payments'), false)
  assert.equal(can('support', 'reports'), false)
  assert.equal(can('support', 'pricing'), false)
  assert.equal(can('support', 'settings'), false)
  assert.equal(can('support', 'audit'), false)
})

test('settings and audit stay admin-only across every role', () => {
  for (const role of ADMIN_ROLES) {
    const expected = role === 'admin'
    assert.equal(can(role, 'settings'), expected, `settings for ${role}`)
    assert.equal(can(role, 'audit'), expected, `audit for ${role}`)
  }
})
