import { Badge } from '@indikart/ui'
import { getAdminNotifications } from '@/lib/api'
import { requireArea, requireToken, canAct } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Notifications' }

const STATUS_VARIANT: Record<string, 'success' | 'error' | 'secondary' | 'warning'> = {
  sent: 'success',
  failed: 'error',
  queued: 'secondary',
  skipped: 'secondary',
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; dispatched?: string; retry_error?: string }>
}) {
  await requireArea('notifications')
  const token = await requireToken()
  const { status, dispatched, retry_error } = await searchParams
  const data = await getAdminNotifications(token, status)
  const rows = data?.notifications ?? []
  const counts = data?.counts ?? {}
  const canDispatch = await canAct('notifications')

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Transactional email outbox. Queued rows are drained by the dispatch sweep (also runs hourly);
            failures can be retried. In dev the mailer logs instead of sending.
          </p>
        </div>
        {canDispatch && (
          <form action="/api/notifications/dispatch" method="post">
            <button className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700">
              Dispatch queued now
            </button>
          </form>
        )}
      </div>

      {dispatched ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Dispatched {dispatched}.
        </p>
      ) : null}
      {retry_error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {retry_error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {['', 'queued', 'sent', 'failed', 'skipped'].map((value) => (
          <a
            key={value || 'all'}
            href={value ? `/notifications?status=${value}` : '/notifications'}
            className={`rounded-full border px-3 py-1 text-xs ${
              (status ?? '') === value
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-border bg-white text-muted-foreground hover:border-brand-300'
            }`}
          >
            {value || 'All'} {counts[value || ''] !== undefined ? `(${counts[value || '']})` : ''}
          </a>
        ))}
      </div>

      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load notifications.
        </p>
      )}

      {data && rows.length === 0 && (
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
          No notifications{status ? ` with status "${status}"` : ''} yet.
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">When</th>
                <th className="p-4 font-medium">Template</th>
                <th className="p-4 font-medium">Recipient</th>
                <th className="p-4 font-medium">Subject</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Detail</th>
                {canDispatch && <th className="p-4 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="p-4 whitespace-nowrap text-xs text-muted-foreground">{date(row.created_at)}</td>
                  <td className="p-4 font-mono text-xs">{row.template}</td>
                  <td className="p-4">
                    <div className="text-xs">{row.recipient_email}</div>
                    <div className="text-[11px] text-muted-foreground">{row.recipient_type}</div>
                  </td>
                  <td className="p-4 max-w-[280px] truncate" title={row.subject}>{row.subject}</td>
                  <td className="p-4">
                    <Badge variant={STATUS_VARIANT[row.status] ?? 'secondary'}>{row.status}</Badge>
                  </td>
                  <td className="p-4 max-w-[240px]">
                    {row.status === 'failed' && row.error ? (
                      <span className="text-xs text-red-600" title={row.error}>{row.error.slice(0, 120)}</span>
                    ) : row.sent_at ? (
                      <span className="text-xs text-muted-foreground">sent {date(row.sent_at)}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  {canDispatch && (
                    <td className="p-4">
                      {['failed', 'queued'].includes(row.status) && (
                        <form action="/api/notifications/retry" method="post">
                          <input type="hidden" name="id" value={row.id} />
                          <button className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:border-brand-400">
                            {row.status === 'failed' ? 'Retry' : 'Send'}
                          </button>
                        </form>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
