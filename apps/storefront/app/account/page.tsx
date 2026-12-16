import { getAccount } from '@/lib/auth'

const field =
  'mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground'

const COUNTRIES = [
  { code: 'IN', label: 'India (domestic)' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'US', label: 'United States' },
  { code: 'CA', label: 'Canada' },
  { code: 'AE', label: 'United Arab Emirates' },
  { code: 'AU', label: 'Australia' },
]
const CURRENCIES = ['INR', 'GBP', 'USD', 'CAD', 'AED', 'AUD']

export default async function AccountProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const { saved, error } = await searchParams
  const account = await getAccount()
  if (!account) return null
  const { customer, profile } = account

  return (
    <section className="max-w-2xl rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">Profile</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Your name, contact number and shopping preferences.
      </p>

      {saved === 'profile' ? (
        <p className="mt-4 rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-3 text-sm" role="status">
          Profile saved.
        </p>
      ) : null}
      {error ? (
        <p className="mt-4 rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-sm" role="alert">
          {error === 'preferences'
            ? 'Check your country and currency selections.'
            : 'Could not save your profile. Please try again.'}
        </p>
      ) : null}

      <form action="/api/account/profile" method="post" className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <input id="email" type="email" value={customer.email} disabled className={`${field} opacity-60`} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="first_name" className="text-sm font-medium">
              First name
            </label>
            <input
              id="first_name"
              name="first_name"
              defaultValue={customer.first_name ?? ''}
              autoComplete="given-name"
              className={field}
            />
          </div>
          <div>
            <label htmlFor="last_name" className="text-sm font-medium">
              Last name
            </label>
            <input
              id="last_name"
              name="last_name"
              defaultValue={customer.last_name ?? ''}
              autoComplete="family-name"
              className={field}
            />
          </div>
        </div>
        <div>
          <label htmlFor="phone" className="text-sm font-medium">
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            defaultValue={profile.phone ?? customer.phone ?? ''}
            autoComplete="tel"
            className={field}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="preferred_country" className="text-sm font-medium">
              Preferred delivery country
            </label>
            <select
              id="preferred_country"
              name="preferred_country"
              defaultValue={profile.preferred_country ?? 'IN'}
              className={field}
            >
              <option value="">Not set</option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="preferred_currency" className="text-sm font-medium">
              Preferred currency
            </label>
            <select
              id="preferred_currency"
              name="preferred_currency"
              defaultValue={profile.preferred_currency ?? 'INR'}
              className={field}
            >
              <option value="">Not set</option>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="h-11 rounded-full bg-saffron-400 px-6 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-saffron-300"
        >
          Save profile
        </button>
      </form>
    </section>
  )
}
