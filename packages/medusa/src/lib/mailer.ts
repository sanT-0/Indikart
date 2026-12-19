// Transactional email adapters (Phase 7). Pure module; no framework imports.
// `log` is the dev default (prints the message); `resend` activates when
// RESEND_API_KEY is set. Both satisfy the same tiny interface so the
// notification dispatcher never cares which one it got.

export interface MailMessage {
  to: string
  subject: string
  html: string
  text: string
  replyTo?: string | null
}

export interface Mailer {
  name: string
  send(message: MailMessage): Promise<{ id: string }>
}

export class LogMailer implements Mailer {
  name = "log"
  async send(message: MailMessage): Promise<{ id: string }> {
    // Dev driver: the message IS the log line. Kept one-line-ish for easy grep.
    console.log(
      `[mailer:log] to=${message.to} subject=${JSON.stringify(message.subject)}${message.replyTo ? ` replyTo=${message.replyTo}` : ""}`
    )
    return { id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }
  }
}

export class ResendMailer implements Mailer {
  name = "resend"
  constructor(private apiKey: string, private from: string) {}
  async send(message: MailMessage): Promise<{ id: string }> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
    })
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string }
    if (!res.ok) {
      throw new Error(body.message || body.name || `Resend failed with status ${res.status}`)
    }
    return { id: body.id ?? `resend-${Date.now()}` }
  }
}

// Factory: Resend when the owner has supplied a key, log driver otherwise.
export function getMailer(env: Record<string, string | undefined> = process.env): Mailer {
  const apiKey = String(env.RESEND_API_KEY ?? "").trim()
  if (!apiKey) return new LogMailer()
  const from =
    String(env.EMAIL_FROM ?? "").trim() ||
    `Indikartz <no-reply@${String(env.EMAIL_SENDER_DOMAIN ?? "indikartz.com").trim()}>`
  return new ResendMailer(apiKey, from)
}
