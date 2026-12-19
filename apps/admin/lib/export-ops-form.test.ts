import test from 'node:test'
import assert from 'node:assert/strict'
import { parseExportOpsForm } from './export-ops-form.ts'

function form(entries: Record<string, string>): FormData {
  const data = new FormData()
  for (const [key, value] of Object.entries(entries)) data.set(key, value)
  return data
}

test('export ops form maps checklist checkboxes into explicit booleans', () => {
  const parsed = parseExportOpsForm(
    form({
      order_id: 'order_1',
      action: 'checklist',
      commercial_invoice: 'on',
      kyc_verified: 'on',
    })
  )
  assert.deepEqual(parsed, {
    ok: true,
    orderId: 'order_1',
    payload: {
      action: 'checklist',
      checklist: {
        commercial_invoice: true,
        packing_list: false,
        certificate_of_origin: false,
        kyc_verified: true,
      },
    },
    success: 'Document checklist saved.',
  })
})

test('export ops form maps status, exception and details actions', () => {
  const status = parseExportOpsForm(
    form({ order_id: 'order_1', action: 'status', status: 'dispatched' })
  )
  assert.equal(status.ok, true)
  if (status.ok) assert.deepEqual(status.payload, { action: 'status', status: 'dispatched' })

  const opened = parseExportOpsForm(
    form({
      order_id: 'order_1',
      action: 'exception-open',
      kind: 'delayed',
      note: '  Customs queue ',
      shipment_id: 'ship_1',
    })
  )
  assert.equal(opened.ok, true)
  if (opened.ok) {
    assert.deepEqual(opened.payload, {
      action: 'exception-open',
      kind: 'delayed',
      note: 'Customs queue',
      shipment_id: 'ship_1',
    })
  }

  const details = parseExportOpsForm(
    form({
      order_id: 'order_1',
      action: 'details',
      customs_status: 'held',
      shipping_instructions: 'Hold at port',
    })
  )
  assert.equal(details.ok, true)
  if (details.ok) {
    assert.deepEqual(details.payload, {
      action: 'details',
      customs_status: 'held',
      shipping_instructions: 'Hold at port',
    })
  }

  assert.equal(parseExportOpsForm(form({ action: 'status' })).ok, false)
  assert.equal(parseExportOpsForm(form({ order_id: 'order_1', action: 'nope' })).ok, false)
})
