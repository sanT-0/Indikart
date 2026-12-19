import { Badge } from '@indikart/ui'
import { getAdminTickets } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { dateTime } from '@/lib/format'

export const metadata = { title: 'Support tickets' }

const STATUS_VARIANT: Record<string, 'success' | 'error' | 'secondary' | 'warning'> = {
  open: 'warning',
  answered: 'secondary',
  closed: 'success',
}

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  await requireArea('tickets')
  const token = await requireToken()
  const { status } = await searchParams
  const data = await getAdminTickets(token, status)
  const rows = data?.tickets ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Support tickets</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Buyer, vendor and supplier tickets. Reply to answer (the ticket moves to answered);
          close when resolved.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['', 'open', 'answered', 'closed'].map((value) => (
          <a
            key={value || 'all'}
            href={value ? `/tickets?status=${value}` : '/tickets'}
            className={`rounded-full border px-3 py-1 text-xs ${
              (status ?? '') === value
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-border bg-white text-muted-foreground hover:border-brand-300'
            }`}
          >
            {value || 'All'}
          </a>
        ))}
      </div>

      {!data && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Could not load tickets.
        </p>
      )}

      {data && rows.length === 0 && (
        <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
          No tickets{status ? ` with status "${status}"` : ''}.
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">Number</th>
                <th className="p-4 font-medium">Subject</th>
                <th className="p-4 font-medium">Requester</th>
                <th className="p-4 font-medium">Order</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Last activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-muted/40">
                  <td className="p-4 font-mono text-xs">{ticket.number}</td>
                  <td className="p-4">
                    <a href={`/tickets/${ticket.id}`} className="font-medium text-brand-700 hover:underline">
                      {ticket.subject}
                    </a>
                  </td>
                  <td className="p-4">
                    <div className="text-xs">{ticket.requester_email}</div>
                    <div className="text-[11px] text-muted-foreground">{ticket.requester_type}</div>
                  </td>
                  <td className="p-4 font-mono text-xs">
                    {ticket.order_id ? (
                      <a href={`/orders/${ticket.order_id}`} className="text-brand-700 hover:underline">
                        {ticket.order_id.slice(-6)}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="p-4">
                    <Badge variant={STATUS_VARIANT[ticket.status] ?? 'secondary'}>{ticket.status}</Badge>
                  </td>
                  <td className="p-4 whitespace-nowrap text-xs text-muted-foreground">
                    {ticket.last_message_at ? dateTime(ticket.last_message_at) : dateTime(ticket.created_at)}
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
