import { Badge } from '@indikart/ui'
import { requireDashboard } from '@/lib/session'

export const metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const { vendor } = await requireDashboard()
  const origin = vendor.shipping_origin ?? {}
  const address = vendor.address ?? {}

  const fields: [string, React.ReactNode][] = [
    ['Company name', vendor.company_name],
    ['Login email', vendor.login_email ?? '—'],
    [
      'KYC status',
      <Badge
        key="kyc"
        variant={
          vendor.kyc_status === 'verified'
            ? 'success'
            : vendor.kyc_status === 'rejected'
              ? 'error'
              : 'warning'
        }
      >
        {vendor.kyc_status}
      </Badge>,
    ],
    ['GSTIN', vendor.gstin],
    ['PAN', vendor.pan],
    ['IEC', vendor.iec || 'Not provided'],
    ['Commission rate', `${vendor.commission_rate}%`],
    ['Payout schedule', vendor.payout_schedule],
    ['Fulfillment', vendor.fulfillment_type.replace('_', ' ')],
    [
      'Shipping origin',
      [origin.city, origin.state, origin.country].filter(Boolean).join(', ') || '—',
    ],
    [
      'Registered address',
      [address.line1, address.city, address.state, address.country].filter(Boolean).join(', ') ||
        '—',
    ],
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Business and compliance details as registered with Indikartz.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-white p-6">
        <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {vendor.bank && (
        <section className="rounded-2xl border border-border bg-white p-6">
          <h2 className="font-semibold">Payout account</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {vendor.bank.bank_name} · account ending {vendor.bank.account_last4} · IFSC{' '}
            {vendor.bank.ifsc_code}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {vendor.bank.account_holder_name}
          </p>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-white p-6">
        <h2 className="font-semibold">Capabilities</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(vendor.capabilities ?? {}).map(([key, value]) => (
            <Badge key={key} variant={value ? 'success' : 'secondary'}>
              {key.replace(/_/g, ' ')}: {String(value)}
            </Badge>
          ))}
        </div>
      </section>
    </div>
  )
}
