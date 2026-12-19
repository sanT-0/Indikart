import { cookies } from 'next/headers'
import { Badge } from '@indikart/ui'
import { fetchSupplierNotifications } from '@/lib/api'
import { requireSupplier, SESSION_COOKIE } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Notifications' }

const STATUS_VARIANT: Record<string, 'success' | 'error' | 'secondary' | 'warning'> = {
  sent: 'success',
  failed: 'error',
  queued: 'secondary',
  skipped: 'secondary',
}

export default async function SupplierNotificationsPage() {
  await requireSupplier()
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const result = token
    ? await fetchSupplierNotifications(token)
    : { error: 'Not signed in.' }
  const notifications = 'notifications' in result ? result.notifications : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Emails Indikartz has sent you about purchase orders, dispatch updates and document
          requests.
        </p>
      </div>

      {'error' in result ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {result.error}
        </p>
      ) : null}

      {notifications.length === 0 ? (
        <p className="rounded-2xl border border-border bg-white p-6 text-sm text-muted-foreground">
          No notifications yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {notifications.map((row) => (
            <li key={row.id} className="rounded-xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-muted-foreground">{row.template}</p>
                  <p className="mt-0.5 text-sm font-medium">{row.subject}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={STATUS_VARIANT[row.status] ?? 'secondary'}>{row.status}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {date(row.sent_at ?? row.created_at)}
                  </span>
                </div>
              </div>
              {row.error ? <p className="mt-2 text-xs text-red-600">{row.error}</p> : null}
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted-foreground">
        Replies go to{' '}
        <a href="mailto:indikartzsupport@gmail.com" className="text-brand-600 underline">
          indikartzsupport@gmail.com
        </a>
        . In development emails are logged server-side instead of delivered.
      </p>
    </div>
  )
}
