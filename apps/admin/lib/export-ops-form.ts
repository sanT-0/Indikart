export type ExportOpsFormResult =
  | { ok: true; orderId: string; payload: Record<string, unknown>; success: string }
  | { ok: false; error: string; orderId: string }

const CHECKLIST_KEYS = [
  'commercial_invoice',
  'packing_list',
  'certificate_of_origin',
  'kyc_verified',
] as const

export function parseExportOpsForm(form: FormData): ExportOpsFormResult {
  const orderId = String(form.get('order_id') ?? '').trim()
  const action = String(form.get('action') ?? '').trim()
  if (!orderId) return { ok: false, error: 'Order is required.', orderId }

  if (action === 'checklist') {
    const checklist: Record<string, boolean> = {}
    for (const key of CHECKLIST_KEYS) checklist[key] = form.has(key)
    return {
      ok: true,
      orderId,
      payload: { action, checklist },
      success: 'Document checklist saved.',
    }
  }
  if (action === 'details') {
    return {
      ok: true,
      orderId,
      payload: {
        action,
        customs_status: String(form.get('customs_status') ?? '').trim(),
        shipping_instructions: String(form.get('shipping_instructions') ?? '').trim(),
      },
      success: 'Export details saved.',
    }
  }
  if (action === 'status') {
    return {
      ok: true,
      orderId,
      payload: { action, status: String(form.get('status') ?? '').trim() },
      success: 'Export stage updated.',
    }
  }
  if (action === 'exception-open') {
    const shipmentId = String(form.get('shipment_id') ?? '').trim()
    return {
      ok: true,
      orderId,
      payload: {
        action,
        kind: String(form.get('kind') ?? '').trim(),
        note: String(form.get('note') ?? '').trim(),
        ...(shipmentId ? { shipment_id: shipmentId } : {}),
      },
      success: 'Exception logged.',
    }
  }
  if (action === 'exception-resolve') {
    return {
      ok: true,
      orderId,
      payload: {
        action,
        exception_id: String(form.get('exception_id') ?? '').trim(),
        resolution: String(form.get('resolution') ?? '').trim(),
      },
      success: 'Exception resolved.',
    }
  }
  return { ok: false, error: 'Unknown export operation action.', orderId }
}
