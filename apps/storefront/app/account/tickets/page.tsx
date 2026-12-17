import Link from 'next/link'
import { getAccount, getBuyerToken, storeFetch } from '@/lib/auth'

export const metadata = { title: 'Support' }

type TicketRow = {
  id: string
  number: string
  subject: string
  status: string
  order_id: string | null
  last_message_at: string | null
  created_at: string
}

export default async function AccountTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; error?: string }>
}) {
  const account = await getAccount()
  if (!account) return null
  const token = await getBuyerToken()
  const { created, error } = await searchParams

  const tickets: TicketRow[] = token
    ? ((await storeFetch('/store/tickets', {}, token)).body?.tickets ?? [])
    : []

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Support tickets</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Questions about an order, invoice or account? Open a ticket — the Indikartz team replies
          here and by email.
        </p>
      </div>

      {created ? (
        <p className="rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-4 text-sm" role="status">
          Ticket {created} created — we will reply soon.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-2xl border border-red-300/40 bg-red-500/10 p-4 text-sm text-red-200" role="alert">
          {error}
        </p>
      ) : null}

      {tickets.length > 0 && (
        <ul className="space-y-2">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link
                href={`/account/tickets/${ticket.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-4 hover:border-saffron-400/50"
              >
                <span>
                  <span className="font-mono text-xs text-muted-foreground">{ticket.number}</span>{' '}
                  <span className="text-sm font-medium">{ticket.subject}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {ticket.status} ·{' '}
                  {new Date(ticket.last_message_at ?? ticket.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <form action="/api/tickets" method="post" className="space-y-3 rounded-2xl border border-border bg-card p-6">
        <h3 className="text-sm font-semibold">Open a new ticket</h3>
        <label className="block text-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Subject</span>
          <input name="subject" required minLength={3} maxLength={200} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="e.g. Question about order #12" />
        </label>
        <label className="block text-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Order reference (optional)</span>
          <input name="order_id" maxLength={80} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="Paste your order id if it is about an order" />
        </label>
        <label className="block text-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">How can we help?</span>
          <textarea name="body" required minLength={5} maxLength={5000} rows={4} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="Describe your question or issue…" />
        </label>
        <button className="rounded-lg bg-saffron-500 px-4 py-2 text-sm font-semibold text-obsidian-950 hover:bg-saffron-400">
          Open ticket
        </button>
      </form>
    </section>
  )
}
