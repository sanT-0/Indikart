import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { getAccount, getBuyerToken, storeFetch } from '@/lib/auth'
import { formatDate } from '@indikart/ui/utils'

export const metadata = { title: 'Notifications' }

type NotificationRow = {
  id: string
  template: string
  subject: string
  status: string
  sent_at: string | null
  error: string | null
  created_at: string
}

const STATUS_VARIANT: Record<string, 'success' | 'error' | 'secondary'> = {
  sent: 'success',
  failed: 'error',
  queued: 'secondary',
  skipped: 'secondary',
}

export default async function AccountNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>
}) {
  const account = await getAccount()
  if (!account) return null
  const token = await getBuyerToken()
  const { created } = await searchParams

  const result = token
    ? await storeFetch('/store/account/notifications', {}, token)
    : { ok: false, body: null }
  const notifications: NotificationRow[] = result.ok && result.body
    ? (result.body.notifications ?? [])
    : []

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Notifications</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Transactional emails Indikartz has sent you — order confirmations, dispatch and
          delivery updates, refund notices and RFQ messages.
        </p>
      </div>

      {created ? (
        <p className="rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-4 text-sm" role="status">
          Notification sent.
        </p>
      ) : null}

      {!result.ok && (
        <p className="rounded-2xl border border-red-300/40 bg-red-500/10 p-4 text-sm text-red-200" role="alert">
          Could not load notifications.
        </p>
      )}

      {notifications.length === 0 && (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No notifications yet. They appear here when you place an order or raise a support ticket.
        </p>
      )}

      {notifications.length > 0 && (
        <ul className="space-y-2">
          {notifications.map((row) => (
            <li key={row.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{row.template}</p>
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap">{row.subject}</p>
                </div>
                <div className="flex items-end gap-2">
                  <Badge variant={STATUS_VARIANT[row.status] ?? 'secondary'}>{row.status}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {row.sent_at ? formatDate(row.sent_at) : formatDate(row.created_at)}
                  </span>
                </div>
              </div>
              {row.error ? (
                <p className="mt-2 text-xs text-red-600">{row.error}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Delivery emails use{' '}
        <a href="mailto:indikartzsupport@gmail.com" className="text-saffron-400 underline">
          indikartzsupport@gmail.com
        </a>
        . Allow a few minutes for delivery; in development emails are logged server-side instead.
      </p>
    </section>
  )
}
