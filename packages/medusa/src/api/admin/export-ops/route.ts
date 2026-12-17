import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { requireAdminRole } from "../../../lib/admin"
import {
  EXPORT_OPERATION_STATUSES,
  exportOperationView,
  shipmentExceptionView,
} from "../../../lib/export-operations"

// Export operations queue: all recent orders with their checklist, customs and
// shipment exception state. Orders without an export_operation row read as awaiting.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireAdminRole(req, res, ["admin", "ops"]))) return

  const statusFilter = String(req.query.status ?? "").trim()
  if (
    statusFilter &&
    statusFilter !== "all" &&
    !(EXPORT_OPERATION_STATUSES as readonly string[]).includes(statusFilter)
  ) {
    res.status(400).json({
      message: "status must be awaiting, docs_approved, dispatched, delivered or all.",
    })
    return
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const ext = req.scope.resolve("order_extension") as any
  const vendorService = req.scope.resolve("vendor") as any

  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "created_at",
      "email",
      "currency_code",
      "total",
      "shipping_address.city",
      "shipping_address.country_code",
    ],
    filters: {},
  })
  const orders = (data as any[])
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 200)
  const orderIds = orders.map((order) => order.id)

  const [operations, exceptions, shipments, models] = orderIds.length
    ? await Promise.all([
        ext.listExportOperations({ order_id: { $in: orderIds } }),
        ext.listShipmentExceptions({ order_id: { $in: orderIds } }),
        vendorService.listVendorShipments({ order_id: { $in: orderIds } }, { take: 1000 }),
        ext.listOrderBusinessModels({ order_id: { $in: orderIds } }),
      ])
    : [[], [], [], []]

  const operationByOrder = new Map<string, any>(
    (operations as any[]).map((row) => [row.order_id, row])
  )
  const modelByOrder = new Map<string, any>(
    (models as any[]).map((row) => [row.order_id, row])
  )
  const exceptionsByOrder = new Map<string, any[]>()
  for (const row of exceptions as any[]) {
    const list = exceptionsByOrder.get(row.order_id) ?? []
    list.push(row)
    exceptionsByOrder.set(row.order_id, list)
  }
  const shipmentsByOrder = new Map<string, any[]>()
  for (const row of shipments as any[]) {
    const list = shipmentsByOrder.get(row.order_id) ?? []
    list.push(row)
    shipmentsByOrder.set(row.order_id, list)
  }

  const rows = orders.map((order) => {
    const operation = exportOperationView(operationByOrder.get(order.id), order.id)
    const orderExceptions = (exceptionsByOrder.get(order.id) ?? [])
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map(shipmentExceptionView)
    return {
      order_id: order.id,
      display_id: order.display_id,
      order_status: order.status,
      created_at: order.created_at,
      email: order.email,
      currency_code: order.currency_code,
      total: Number(order.total ?? 0),
      destination_city: order.shipping_address?.city ?? null,
      destination_country: order.shipping_address?.country_code ?? null,
      business_model: modelByOrder.get(order.id)?.model ?? "marketplace",
      operation,
      shipments: (shipmentsByOrder.get(order.id) ?? []).map((s) => ({
        id: s.id,
        carrier: s.carrier,
        tracking_number: s.tracking_number,
        status: s.status,
      })),
      exceptions: orderExceptions,
    }
  })

  const countFor = (status: string) =>
    rows.filter((row) => row.operation.status === status).length
  const counts = {
    total: rows.length,
    awaiting: countFor("awaiting"),
    docs_approved: countFor("docs_approved"),
    dispatched: countFor("dispatched"),
    delivered: countFor("delivered"),
    open_exceptions: rows.reduce(
      (sum, row) => sum + row.exceptions.filter((e) => e.status === "open").length,
      0
    ),
  }
  const filtered =
    statusFilter && statusFilter !== "all"
      ? rows.filter((row) => row.operation.status === statusFilter)
      : rows

  res.json({ orders: filtered, count: filtered.length, counts })
}
