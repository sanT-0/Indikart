import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  adminAssignOrderModel,
  adminCreatePurchaseOrder,
  adminCreateRefund,
  adminLockOrderModel,
  adminReceivePurchaseOrder,
  adminRecordExpense,
  adminUpdatePurchaseOrder,
  adminUpdateRefund,
  adminUpdateShipment,
  adminUploadPoDocument,
} from '@/lib/api'
import { SESSION_COOKIE } from '@/lib/session'

const toPaise = (value: unknown): number | null => {
  const raw = String(value ?? '').trim()
  if (!raw) return 0
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100)
}

function redirectTo(req: Request, path: string, key: string, value: string) {
  const url = new URL(path, req.url)
  url.searchParams.set(key, value)
  return NextResponse.redirect(url, 303)
}

// Admin order-detail form-post handler: business model, supplier POs, expenses, refunds.
export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url), 303)

  const form = await req.formData()
  const action = String(form.get('action') ?? '').trim()
  const orderId = String(form.get('order_id') ?? '').trim()
  const back = orderId ? `/orders/${encodeURIComponent(orderId)}` : '/orders'

  try {
    if (action === 'model') {
      const result = await adminAssignOrderModel(
        token,
        orderId,
        String(form.get('model') ?? '').trim(),
        String(form.get('reason') ?? '').trim() || undefined
      )
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Business model updated.')
    }

    if (action === 'lock') {
      const result = await adminLockOrderModel(token, orderId)
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Business model locked.')
    }

    if (action === 'expense') {
      const amount = toPaise(form.get('amount'))
      if (amount == null || amount <= 0) return redirectTo(req, back, 'error', 'Enter a valid expense amount.')
      const result = await adminRecordExpense(token, orderId, {
        kind: String(form.get('kind') ?? '').trim(),
        amount,
        description: String(form.get('description') ?? '').trim(),
      })
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Expense recorded.')
    }

    if (action === 'po-create') {
      const descriptions = form.getAll('item_description')
      const quantities = form.getAll('item_quantity')
      const unitCosts = form.getAll('item_unit_cost')
      const items: Record<string, unknown>[] = []
      for (let i = 0; i < descriptions.length; i += 1) {
        const description = String(descriptions[i] ?? '').trim()
        if (!description) continue
        const unitCost = toPaise(unitCosts[i])
        if (unitCost == null) return redirectTo(req, back, 'error', 'Unit cost must be a number.')
        items.push({
          description,
          quantity: Number(quantities[i] ?? 0),
          unit_cost: unitCost,
        })
      }
      const shipping = toPaise(form.get('shipping_cost'))
      const tax = toPaise(form.get('tax_total'))
      if (shipping == null || tax == null) return redirectTo(req, back, 'error', 'Shipping and tax must be numbers.')
      const result = await adminCreatePurchaseOrder(token, orderId, {
        supplier_id: String(form.get('supplier_id') ?? '').trim(),
        items,
        shipping_cost: shipping,
        tax_total: tax,
        expected_delivery_date: String(form.get('expected_delivery_date') ?? '').trim() || null,
        payment_terms: String(form.get('payment_terms') ?? '').trim() || null,
        notes: String(form.get('notes') ?? '').trim() || null,
      })
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Draft purchase order created.')
    }

    if (action === 'po-status') {
      const result = await adminUpdatePurchaseOrder(
        token,
        String(form.get('po_id') ?? '').trim(),
        String(form.get('status') ?? '').trim()
      )
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Purchase order updated.')
    }

    if (action === 'po-receive') {
      const itemIds = form.getAll('item_id')
      const received = form.getAll('received_qty')
      const items = itemIds
        .map((itemId, index) => ({
          item_id: String(itemId ?? ''),
          received_qty: Number(received[index] ?? 0),
        }))
        .filter((item) => item.item_id)
      const result = await adminReceivePurchaseOrder(token, String(form.get('po_id') ?? '').trim(), {
        items,
        quality_status: String(form.get('quality_status') ?? 'passed').trim(),
        notes: String(form.get('notes') ?? '').trim(),
      })
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Goods receipt recorded.')
    }

    if (action === 'po-doc') {
      const file = form.get('file')
      if (!(file instanceof File) || !file.size) return redirectTo(req, back, 'error', 'Choose a document to upload.')
      const buffer = Buffer.from(await file.arrayBuffer())
      const result = await adminUploadPoDocument(token, String(form.get('po_id') ?? '').trim(), {
        kind: String(form.get('kind') ?? 'other').trim(),
        original_name: file.name,
        mime_type: file.type || 'application/octet-stream',
        content_base64: buffer.toString('base64'),
      })
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Document uploaded.')
    }

    if (action === 'refund-create') {
      const amount = toPaise(form.get('amount'))
      if (amount == null || amount <= 0) return redirectTo(req, back, 'error', 'Enter a valid refund amount.')
      const result = await adminCreateRefund(token, {
        order_id: orderId,
        amount,
        reason: String(form.get('reason') ?? '').trim(),
        restock: form.get('restock') === '1',
        notes: String(form.get('notes') ?? '').trim() || undefined,
      })
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Refund request recorded.')
    }

    if (action === 'refund-status') {
      const result = await adminUpdateRefund(token, String(form.get('refund_id') ?? '').trim(), {
        status: String(form.get('status') ?? '').trim(),
        notes: String(form.get('notes') ?? '').trim() || undefined,
      })
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Refund updated.')
    }

    if (action === 'shipment-update') {
      const shipmentId = String(form.get('shipment_id') ?? '').trim()
      if (!shipmentId) return redirectTo(req, back, 'error', 'Shipment is required.')
      const input: Record<string, unknown> = {}
      const responsibility = String(form.get('responsibility') ?? '').trim()
      if (responsibility) input.responsibility = responsibility
      const eventStatus = String(form.get('event_status') ?? '').trim()
      if (eventStatus) {
        input.event = {
          status: eventStatus,
          location: String(form.get('event_location') ?? '').trim() || undefined,
          note: String(form.get('event_note') ?? '').trim() || undefined,
        }
      }
      if (!input.responsibility && !input.event) {
        return redirectTo(req, back, 'error', 'Choose a responsibility or tracking status.')
      }
      const result = await adminUpdateShipment(token, orderId, shipmentId, input)
      if ('error' in result) return redirectTo(req, back, 'error', result.error)
      return redirectTo(req, back, 'msg', 'Shipment updated.')
    }

    return redirectTo(req, back, 'error', 'Unknown action.')
  } catch {
    return redirectTo(req, back, 'error', 'Backend unavailable. Try again.')
  }
}
