import { Badge } from '@indikart/ui'
import { getAdminIntegrations } from '@/lib/api'
import { requireArea, requireToken } from '@/lib/session'

export const metadata = { title: 'Settings' }

const statusBadge = (configured: boolean) => (
  <Badge variant={configured ? 'success' : 'secondary'}>{configured ? 'Configured' : 'Not configured'}</Badge>
)

export default async function SettingsPage() {
  await requireArea('settings')
  const token = await requireToken()
  const integrations = await getAdminIntegrations(token)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Marketplace configuration and integrations.</p>
      </div>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold mb-4">General</h2>
        <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Store name</dt>
            <dd className="mt-1 text-sm font-medium">Indikartz</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Default currency</dt>
            <dd className="mt-1 text-sm font-medium">INR</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Supported currencies</dt>
            <dd className="mt-1 text-sm font-medium">INR, USD, EUR, GBP, AED, SGD</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Timezone</dt>
            <dd className="mt-1 text-sm font-medium">Asia/Kolkata</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold mb-1">Integrations (configure via env)</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          Live status from the backend environment. Secret values are never sent to this page.
        </p>
        {!integrations ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
            Could not load integration status.
          </p>
        ) : (
          <div className="space-y-6">
            <div>
              <h3 className="mb-2 text-sm font-medium">Payments</h3>
              <table className="w-full text-sm">
                <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="p-3 font-medium">Provider</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Webhook endpoint</th>
                    <th className="p-3 font-medium">Webhook secret</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {integrations.payments.providers.map((provider) => {
                    const webhook = integrations.payments.webhooks.find((w) => w.provider === provider.name)
                    return (
                      <tr key={provider.name}>
                        <td className="p-3 font-medium capitalize">{provider.name}</td>
                        <td className="p-3">{statusBadge(provider.configured)}</td>
                        <td className="p-3 font-mono text-xs text-muted-foreground">
                          {webhook?.path ?? '—'}
                        </td>
                        <td className="p-3">
                          {webhook ? statusBadge(webhook.secret_configured) : <span className="text-xs text-muted-foreground">—</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-medium">Shipping carriers</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {integrations.shipping.providers.map((provider) => (
                  <li key={provider.name} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                    <span className="font-medium capitalize">{provider.name}</span>
                    {statusBadge(provider.configured)}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-medium">Email</h3>
              <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Driver</dt>
                  <dd className="mt-1">{statusBadge(integrations.email.driver === 'resend')}<span className="ml-2 font-mono text-xs">{integrations.email.driver}</span></dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Resend key</dt>
                  <dd className="mt-1">{statusBadge(integrations.email.resend_configured)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">Support email</dt>
                  <dd className="mt-1 font-medium">{integrations.email.support_email}</dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-medium">Other services</h3>
              <ul className="grid gap-2 text-sm sm:grid-cols-3">
                {[
                  ['Meilisearch (search)', integrations.services.meilisearch.configured],
                  ['Cloudflare R2 (assets)', integrations.services.r2.configured],
                  ['Sentry (monitoring)', integrations.services.sentry.configured],
                ].map(([label, configured]) => (
                  <li key={String(label)} className="flex items-center justify-between rounded-xl border border-border p-3">
                    <span>{label}</span>
                    {statusBadge(Boolean(configured))}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                File provider: {integrations.services.r2.provider === 's3' ? 'Cloudflare R2' : 'local (not durable across deploys)'}
                {integrations.services.r2.missing?.length
                  ? ` — missing ${integrations.services.r2.missing.join(', ')}`
                  : ''}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}