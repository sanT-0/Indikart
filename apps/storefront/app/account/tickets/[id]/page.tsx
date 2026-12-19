import Link from 'next/link'
import { getAccount, getBuyerToken, storeFetch } from '@/lib/auth'

export const metadata = { title: 'Ticket' }

type TicketMessage = {
  id: string
  sender_type: string
  sender_email: string
  body: string
  created_at: string
}

const SENDER_LABEL: Record<string, string> = {
  customer: 'You',
  vendor: 'Vendor',
  supplier: 'Supplier',
  user: 'Indikartz support',
}

export default async function AccountTicketDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ replied?: string; error?: string }>
}) {
  const account = await getAccount()
  if (!account) return null
  const token = await getBuyerToken()
  const { id } = await params
  const { replied, error } = await searchParams

  const data = token ? await storeFetch(`/store/tickets/${encodeURIComponent(id)}`, {}, token) : { ok: false, body: null }
  const ticket = data.body?.ticket
  const messages: TicketMessage[] = data.body?.messages ?? []

  if (!data.ok || !ticket) {
    return (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Ticket</h2>
        <p className="rounded-2xl border border-red-300/40 bg-red-500/10 p-4 text-sm text-red-200" role="alert">
          Ticket not found.
        </p>
        <Link href="/account/tickets" className="text-sm text-saffron-400 underline">
          ← Back to support
        </Link>
      </section>
    )
  }

  const isClosed = ticket.status === 'closed'

  return (
    <section className="space-y-4">
      <div>
        <Link href="/account/tickets" className="text-xs text-saffron-400 underline">
          ← Support
        </Link>
        <h2 className="mt-1 text-lg font-semibold">{ticket.subject}</h2>
        <p className="text-xs text-muted-foreground">
          <span className="font-mono">{ticket.number}</span> · {ticket.status}
          {ticket.order_id ? ` · order ${String(ticket.order_id).slice(-6)}` : ''}
        </p>
      </div>

      {replied ? (
        <p className="rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-4 text-sm" role="status">
          Reply sent.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-2xl border border-red-300/40 bg-red-500/10 p-4 text-sm text-red-200" role="alert">
          {error}
        </p>
      ) : null}

      <div className="space-y-3">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`rounded-2xl border p-4 ${
              message.sender_type === 'user'
                ? 'border-saffron-400/30 bg-saffron-400/5'
                : 'border-border bg-card'
            }`}
          >
            <p className="text-xs font-medium text-muted-foreground">
              {SENDER_LABEL[message.sender_type] ?? message.sender_type} ·{' '}
              {new Date(message.created_at).toLocaleString('en-IN', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{message.body}</p>
          </div>
        ))}
      </div>

      {!isClosed && (
        <form action="/api/tickets/reply" method="post" className="space-y-3 rounded-2xl border border-border bg-card p-5">
          <input type="hidden" name="ticket_id" value={ticket.id} />
          <label className="block text-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Reply</span>
            <textarea name="body" required minLength={1} maxLength={5000} rows={4} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="Write your reply…" />
          </label>
          <button className="rounded-lg bg-saffron-500 px-4 py-2 text-sm font-semibold text-obsidian-950 hover:bg-saffron-400">
            Send reply
          </button>
        </form>
      )}
    </section>
  )
}
