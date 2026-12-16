import { Badge } from '@indikart/ui'
import { getAdminAudit } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { date } from '@/lib/format'

export const metadata = { title: 'Audit log' }

export default async function AuditPage() {
  await requireArea('audit')
  const token = await requireToken()
  const data = await getAdminAudit(token)
  const logs = data?.logs ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit log</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every moderation and payout action, newest first. Rows are append-only.
        </p>
      </div>

      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load the audit log.
        </p>
      )}

      {data && logs.length === 0 && (
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
          No operator actions recorded yet.
        </div>
      )}

      {logs.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">When</th>
                <th className="p-4 font-medium">Actor</th>
                <th className="p-4 font-medium">Role</th>
                <th className="p-4 font-medium">Action</th>
                <th className="p-4 font-medium">Entity</th>
                <th className="p-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="p-4 text-muted-foreground">{date(log.created_at)}</td>
                  <td className="p-4">{log.actor_email}</td>
                  <td className="p-4">
                    <Badge>{log.role}</Badge>
                  </td>
                  <td className="p-4 font-mono text-xs">{log.action}</td>
                  <td className="p-4">
                    <span className="font-mono text-xs">{log.entity}</span>
                    {log.entity_id && (
                      <span className="block font-mono text-[11px] text-muted-foreground">{log.entity_id}</span>
                    )}
                  </td>
                  <td className="max-w-xs p-4">
                    <pre className="whitespace-pre-wrap break-all text-[11px] text-muted-foreground">
                      {log.details ? JSON.stringify(log.details, null, 2) : '—'}
                    </pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
