// Notification outbox dispatcher (Phase 7). Drains `notification_outbox` rows
// with status `queued` through the configured mailer (log driver in dev,
// Resend when RESEND_API_KEY is set). Rows that fail stay `failed` with the
// error recorded and can be retried from the admin notifications page.

import { getMailer, type Mailer } from "./mailer"
import { renderTemplate } from "./email-templates"

export interface DispatchResult {
  dispatched: number
  sent: number
  failed: number
  mailer: string
  errors: { id: string; error: string }[]
}

export async function dispatchNotificationOutbox(
  scope: any,
  options: { limit?: number; mailer?: Mailer; onlyIds?: string[] } = {}
): Promise<DispatchResult> {
  const rfqService = scope.resolve("rfq") as any
  const mailer = options.mailer ?? getMailer()
  const limit = Math.max(1, Math.min(Number(options.limit ?? 50), 500))

  const filters: Record<string, unknown> = { status: "queued" }
  if (options.onlyIds?.length) filters.id = { $in: options.onlyIds }
  const rows = (await rfqService.listNotificationOutboxes(
    filters,
    { order: { created_at: "ASC" }, take: limit }
  )) as any[]

  const result: DispatchResult = { dispatched: rows.length, sent: 0, failed: 0, mailer: mailer.name, errors: [] }

  for (const row of rows) {
    const rendered = renderTemplate(
      String(row.template ?? ""),
      row.subject ? String(row.subject) : null,
      (row.payload ?? null) as Record<string, unknown> | null
    )
    try {
      await mailer.send({
        to: String(row.recipient_email),
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: process.env.SUPPORT_EMAIL || "indikartzsupport@gmail.com",
      })
      await rfqService.updateNotificationOutboxes({
        id: row.id,
        status: "sent",
        sent_at: new Date(),
        error: null,
      })
      result.sent += 1
    } catch (err: any) {
      const message = String(err?.message ?? err).slice(0, 500)
      await rfqService.updateNotificationOutboxes({
        id: row.id,
        status: "failed",
        error: message,
      })
      result.failed += 1
      result.errors.push({ id: row.id, error: message })
    }
  }

  return result
}
