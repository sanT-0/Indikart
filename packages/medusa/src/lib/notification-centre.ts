// Shared reader for the buyer / vendor / supplier notification centres.
// Outbox rows use recipient_type buyer | vendor | supplier | admin; callers
// pass every type + id/email that identifies their actor so rows match both
// customer-id-linked and guest/order-email-only messages.

export type NotificationCentreRow = {
  id: string
  template: string
  subject: string
  status: string
  sent_at: string | null
  error: string | null
  created_at: string
  entity_type: string | null
  entity_id: string | null
}

export function toNotificationCentreRows(rows: any[]): NotificationCentreRow[] {
  const seen = new Map<string, NotificationCentreRow>()
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row?.id || seen.has(row.id)) continue
    seen.set(row.id, {
      id: String(row.id),
      template: String(row.template ?? ""),
      subject: String(row.subject ?? ""),
      status: String(row.status ?? "queued"),
      sent_at: row.sent_at ?? null,
      error: row.error ?? null,
      created_at: row.created_at,
      entity_type: row.entity_type ?? null,
      entity_id: row.entity_id ?? null,
    })
  }
  return [...seen.values()].sort(
    (a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()
  )
}

export function buildNotificationCentreFilter(
  recipientType: string,
  recipientIds: string[],
  emails: string[]
): Record<string, unknown> | null {
  const or: Record<string, unknown>[] = []
  if (recipientIds.length) or.push({ recipient_id: { $in: recipientIds } })
  if (emails.length) or.push({ recipient_email: { $in: emails } })
  if (!or.length) return null
  return { recipient_type: recipientType, ...(or.length === 1 ? or[0] : { $or: or }) }
}

export async function listNotificationCentre(
  scope: any,
  input: {
    recipientTypes: string[]
    recipientIds?: (string | null | undefined)[]
    emails?: (string | null | undefined)[]
    limit?: number
  }
): Promise<NotificationCentreRow[]> {
  const rfqService = scope.resolve("rfq") as any
  const types = [...new Set(input.recipientTypes.map((t) => String(t).trim()).filter(Boolean))]
  const ids = [...new Set((input.recipientIds ?? []).map((v) => String(v ?? "").trim()).filter(Boolean))]
  const emails = [
    ...new Set(
      (input.emails ?? [])
        .map((v) => String(v ?? "").trim().toLowerCase())
        .filter((v) => v.includes("@"))
    ),
  ]
  const limit = Math.max(1, Math.min(Math.round(Number(input.limit ?? 200)) || 200, 500))
  const rows: any[] = []
  for (const recipient_type of types) {
    const filter = buildNotificationCentreFilter(recipient_type, ids, emails)
    if (!filter) continue
    rows.push(
      ...((await rfqService.listNotificationOutboxes(filter, {
        order: { created_at: "DESC" },
        take: limit,
      })) as any[])
    )
  }
  return toNotificationCentreRows(rows).slice(0, limit)
}
