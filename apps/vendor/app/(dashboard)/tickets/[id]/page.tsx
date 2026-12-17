import Link from 'next/link'
import { Badge } from '@indikart/ui'
import { getVendorToken, requireDashboard } from '@/lib/session'
import { dateTime } from '@/lib/format'
import { fetchVendorTicket, replyVendorTicket } from '@/lib/api'

const SENDER_LABEL: Record<string, string> = {
  vendor: 'You',
  user: 'Indikartz support',
}

export const metadata = { title: 'Ticket' }

export default async function TicketDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ done?: string; error?: string }>
}) {
  const { vendor } = await requireDashboard()
  const token = await getVendorToken()
  const { id } = await params
  const { done, error } = await searchParams

  const result = token ? await fetchVendorTicket(token, id) : { error: 'Not signed in.' }
  if ('error' in result || !result.ticket) {
    return (
      <div className="space-y-4">
        <Link href="/tickets" className="text-sm text-brand-600 hover:underline">
          ← Tickets
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Ticket</h1>
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          Ticket not found.
        </p>
      </div>
    )
  }

  const { ticket, messages } = result
  const isClosed = ticket.status === 'closed'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Link href="/tickets" className="text-xs text-brand-600 hover:underline">
          ← Tickets
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{ticket.subject}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="font-mono text-xs">{ticket.number}</span> · {ticket.status} · opened{' '}
          {dateTime(ticket.created_at)}{ticket.order_id ? (
            <> · order {ticket.order_id.slice(-6)}</>
          ) : null}
        </p>
        <Badge variant={ticket.status === 'open' ? 'warning' : 'success'}>{ticket.status}</Badge>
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
              message.sender_type === 'vendor'
                ? 'border-brand-200 bg-brand-50/60'
                : 'border-border bg-white'
            }`}
          >
            <p className="text-xs font-medium text-muted-foreground">
              {SENDER_LABEL[message.sender_type] ?? message.sender_type} ·{' '}
              {dateTime(message.created_at)}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{message.body}</p>
          </div>
        ))}
      </div>

      {!isClosed && (
        <form action="/api/tickets/reply" method="post" className="space-y-3 rounded-2xl border border-border bg-white p-5">
          <input type="hidden" name="id" value={ticket.id} />
          <label className="block text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Reply as {vendor.company_name}
            </span>
            <textarea
              name="body"
              required
              minLength={1}
              maxLength={5000}
              rows={4}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Write your reply…"
            />
          </label>
          <button className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">
            Send reply
          </button>
        </form>
      )}
    </div>
  )
}
