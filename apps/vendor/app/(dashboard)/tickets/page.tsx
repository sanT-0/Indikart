import { Button } from '@indikart/ui'
import Link from 'next/link'
import { getVendorToken, requireDashboard } from '@/lib/session'
import { dateTime } from '@/lib/format'
import { fetchVendorTickets, createVendorTicket } from '@/lib/api'

const STATUS_VARIANT: Record<string, 'success' | 'error' | 'secondary' | 'warning'> = {
  open: 'warning',
  answered: 'secondary',
  closed: 'success',
}

export const metadata = { title: 'Support tickets' }

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; error?: string }>
}) {
  const { vendor } = await requireDashboard()
  const token = await getVendorToken()
  const { created, error } = await searchParams
  const result = token ? await fetchVendorTickets(token) : { error: 'Not signed in.' }
  const tickets = 'tickets' in result ? result.tickets : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Support tickets</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your support requests to Indikartz. New tickets are answered by our operations team.
        </p>
      </div>

      {created ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          Ticket {created} created — we will reply soon.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tickets.length > 0 ? (
          tickets.map((ticket) => (
            <div key={ticket.id} className="rounded-2xl border border-border bg-white p-5">
              <p className="font-mono text-xs text-muted-foreground">{ticket.number}</p>
              <h3 className="mt-1 font-medium">{ticket.subject}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {ticket.status} ·{' '}
                {new Date(ticket.last_message_at ?? ticket.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                })}
              </p>
              <Link
                href={`/tickets/${ticket.id}`}
                className="mt-3 inline-block rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-brand-400"
              >
                Open
              </Link>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
            No tickets yet.
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-white p-6">
        <h2 className="text-lg font-semibold">Open a new ticket</h2>
        <form action="/api/tickets" method="post" className="mt-4 space-y-3">
          <input type="hidden" name="subject" value="" />
          <label className="block text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Subject
            </span>
            <input
              name="subject"
              required
              minLength={3}
              maxLength={200}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="e.g. Question about a payout"
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Order reference (optional)
            </span>
            <input
              name="order_id"
              maxLength={80}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Paste your order id if it is about an order"
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              How can we help?
            </span>
            <textarea
              name="body"
              required
              minLength={5}
              maxLength={5000}
              rows={4}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Describe your question or issue…"
            />
          </label>
          <Button type="submit">Open ticket</Button>
        </form>
      </div>
    </div>
  )
}
