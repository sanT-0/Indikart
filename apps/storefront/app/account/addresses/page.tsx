import { getAccount, type BuyerAddress } from '@/lib/auth'

const field =
  'mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground'

const COUNTRIES = [
  { code: 'in', label: 'India' },
  { code: 'gb', label: 'United Kingdom' },
  { code: 'us', label: 'United States' },
  { code: 'ca', label: 'Canada' },
  { code: 'ae', label: 'United Arab Emirates' },
  { code: 'au', label: 'Australia' },
]

function AddressFields({ address }: { address?: BuyerAddress }) {
  const country = (address?.country_code ?? 'in').toLowerCase()
  const countries = COUNTRIES.some((c) => c.code === country)
    ? COUNTRIES
    : [...COUNTRIES, { code: country, label: country.toUpperCase() }]
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="text-sm font-medium">Label</label>
        <input
          name="address_name"
          defaultValue={address?.address_name ?? ''}
          placeholder="Home, Office, Warehouse"
          className={field}
        />
      </div>
      <div>
        <label className="text-sm font-medium">First name</label>
        <input name="first_name" defaultValue={address?.first_name ?? ''} className={field} />
      </div>
      <div>
        <label className="text-sm font-medium">Last name</label>
        <input name="last_name" defaultValue={address?.last_name ?? ''} className={field} />
      </div>
      <div className="sm:col-span-2">
        <label className="text-sm font-medium">Company</label>
        <input name="company" defaultValue={address?.company ?? ''} className={field} />
      </div>
      <div className="sm:col-span-2">
        <label className="text-sm font-medium">Address line 1</label>
        <input name="address_1" required defaultValue={address?.address_1 ?? ''} className={field} />
      </div>
      <div className="sm:col-span-2">
        <label className="text-sm font-medium">Address line 2</label>
        <input name="address_2" defaultValue={address?.address_2 ?? ''} className={field} />
      </div>
      <div>
        <label className="text-sm font-medium">City</label>
        <input name="city" required defaultValue={address?.city ?? ''} className={field} />
      </div>
      <div>
        <label className="text-sm font-medium">State / Province</label>
        <input name="province" defaultValue={address?.province ?? ''} className={field} />
      </div>
      <div>
        <label className="text-sm font-medium">Postal code</label>
        <input name="postal_code" defaultValue={address?.postal_code ?? ''} className={field} />
      </div>
      <div>
        <label className="text-sm font-medium">Country</label>
        <select name="country_code" defaultValue={country} className={field}>
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-sm font-medium">Phone</label>
        <input name="phone" defaultValue={address?.phone ?? ''} className={field} />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_default_shipping" defaultChecked={address?.is_default_shipping ?? false} />
          Default shipping
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_default_billing" defaultChecked={address?.is_default_billing ?? false} />
          Default billing
        </label>
      </div>
    </div>
  )
}

export default async function AddressesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>
}) {
  const { saved, deleted, error } = await searchParams
  const account = await getAccount()
  if (!account) return null
  const addresses = account.customer.addresses

  return (
    <div className="space-y-6">
      {saved ? (
        <p className="rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-3 text-sm" role="status">
          Address saved.
        </p>
      ) : null}
      {deleted ? (
        <p className="rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-3 text-sm" role="status">
          Address removed.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-sm" role="alert">
          {error === 'invalid'
            ? 'Enter at least address line 1, city and a valid country.'
            : 'Could not update the address book. Please try again.'}
        </p>
      ) : null}

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Saved addresses</h2>
        {addresses.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No addresses saved yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {addresses.map((address) => (
              <li key={address.id} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="text-sm">
                    <p className="font-semibold">
                      {address.address_name || 'Address'}
                      {address.is_default_shipping ? (
                        <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          Default shipping
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {[
                        [address.first_name, address.last_name].filter(Boolean).join(' '),
                        address.company,
                        address.address_1,
                        address.address_2,
                        [address.city, address.province, address.postal_code].filter(Boolean).join(', '),
                        (address.country_code ?? '').toUpperCase(),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <form action={`/api/account/addresses/${address.id}`} method="post">
                    <input type="hidden" name="intent" value="delete" />
                    <button
                      type="submit"
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
                    >
                      Remove
                    </button>
                  </form>
                </div>

                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-medium text-saffron-400">Edit</summary>
                  <form action={`/api/account/addresses/${address.id}`} method="post" className="mt-4 space-y-4">
                    <input type="hidden" name="intent" value="update" />
                    <AddressFields address={address} />
                    <button
                      type="submit"
                      className="h-10 rounded-full bg-saffron-400 px-5 text-sm font-semibold text-obsidian-950 hover:bg-saffron-300"
                    >
                      Save address
                    </button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Add an address</h2>
        <form action="/api/account/addresses" method="post" className="mt-4 space-y-4">
          <AddressFields />
          <button
            type="submit"
            className="h-11 rounded-full bg-saffron-400 px-6 text-sm font-semibold text-obsidian-950 hover:bg-saffron-300"
          >
            Add address
          </button>
        </form>
      </section>
    </div>
  )
}
