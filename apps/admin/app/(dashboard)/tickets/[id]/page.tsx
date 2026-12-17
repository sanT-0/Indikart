import { Badge } from '@indikart/ui'
import { getAdminTicket } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'
import { dateTime } from '@/lib/format'
import Link from 'next/link'

export const metadata = { title: 'Ticket' }

const SENDER_LABEL: Record<string, string> = {
  customer: 'Buyer',
  vendor: 'Vendor',
  supplier: 'Supplier',
  user: 'Indikartz support',
}

export default async function TicketDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ error?: string; done?: string }>
}) {
  await requireArea('tickets')
  const token = await requireToken()
  const { id } = await params
  const { error, done } = await searchParams
  const data = await getAdminTicket(token, id)

  if (!data) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Ticket</h1>
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Ticket not found.
        </p>
        <Link href="/tickets" className="text-sm text-brand-700 hover:underline">
          ← Back to tickets
        </Link>
      </div>
    )
  }

  const { ticket, messages } = data
  const isClosed = ticket.status === 'closed'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/tickets" className="text-xs text-brand-700 hover:underline">
            ← Tickets
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{ticket.subject}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="font-mono text-xs">{ticket.number}</span> · {ticket.requester_type}{' '}
            ({ticket.requester_email}) · opened {dateTime(ticket.created_at)}
            {ticket.order_id ? (
              <>
                {' · '}
                <Link href={`/orders/${ticket.order_id}`} className="text-brand-700 hover:underline">
                  order {ticket.order_id.slice(-6)}
                </Link>
              </>
            ) : null}
            {ticket.assigned_to ? ` · assigned to ${ticket.assigned_to}` : ''}
          </p>
        </div>
        <Badge variant={ticket.status === 'open' ? 'warning' : ticket.status === 'answered' ? 'secondary' : 'success'}>
          {ticket.status}
        </Badge>
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {done ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          {done}
        </p>
      ) : null}

      <div className="space-y-3">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`rounded-2xl border p-4 ${
              message.sender_type === 'user'
                ? 'border-brand-200 bg-brand-50/60'
                : 'border-border bg-white'
            }`}
          >
            <p className="text-xs font-medium text-muted-foreground">
              {SENDER_LABEL[message.sender_type] ?? message.sender_type} · {message.sender_email} ·{' '}
              {dateTime(message.created_at)}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">{message.body}</p>
          </div>
        ))}
      </div>

      {!isClosed && (
        <form action="/api/tickets/reply" method="post" className="space-y-2 rounded-2xl border border-border bg-white p-5">
          <input type="hidden" name="id" value={ticket.id} />
          <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Reply as Indikartz support
          </label>
          <textarea
            name="body"
            required
            minLength={1}
            maxLength={5000}
            rows={4}
            placeholder="Write your reply…"
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">
            Send reply
          </button>
        </form>
      )}

      <form action="/api/tickets/status" method="post" className="flex items-center gap-2">
        <input type="hidden" name="id" value={ticket.id} />
        <input type="hidden" name="status" value={isClosed ? 'open' : 'closed'} />
        <button className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium hover:border-brand-400">
          {isClosed ? 'Reopen ticket' : 'Close ticket'}
        </button>
      </form>
    </div>
  )
}
