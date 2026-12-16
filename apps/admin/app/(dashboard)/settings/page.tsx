import { requireArea } from '@/lib/session'

export const metadata = { title: 'Settings' }

export default async function SettingsPage() {
  await requireArea('settings')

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
        <h2 className="font-semibold mb-4">Commission defaults</h2>
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-3 font-medium">Category</th>
              <th className="p-3 text-right font-medium">Default commission</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {[
              ['Handicrafts', '15%'],
              ['Textiles', '18%'],
              ['Spices & Tea', '12%'],
              ['Ayurveda', '20%'],
              ['Home', '18%'],
            ].map(([cat, rate]) => (
              <tr key={cat}>
                <td className="p-3">{cat}</td>
                <td className="p-3 text-right font-medium">{rate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold mb-4">Integrations (configure via env)</h2>
        <ul className="space-y-2 text-sm">
          {[
            'Stripe (global payments)',
            'Razorpay / RazorpayX (India payments & payouts)',
            'Shiprocket (shipping labels & tracking)',
            'ClickPost (backup shipping)',
            'Meilisearch (search)',
            'Cloudflare R2 (assets)',
            'Resend (emails)',
            'Sentry (monitoring)',
          ].map((item) => (
            <li key={item} className="flex items-center justify-between">
              <span>{item}</span>
              <span className="text-xs text-muted-foreground">Env config</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}