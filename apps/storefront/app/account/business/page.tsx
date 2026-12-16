import { getAccount } from '@/lib/auth'

const field =
  'mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground'

const BUSINESS_TYPES = [
  ['retailer', 'Retailer'],
  ['wholesaler', 'Wholesaler'],
  ['distributor', 'Distributor'],
  ['importer', 'Importer'],
  ['other', 'Other'],
]

export default async function BusinessProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const { saved, error } = await searchParams
  const account = await getAccount()
  if (!account) return null
  const { business, profile } = account

  return (
    <section className="max-w-2xl rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Business profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your company details to request wholesale pricing and quotations.
          </p>
        </div>
        {business ? (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              business.verified
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'bg-amber-500/15 text-amber-500'
            }`}
          >
            {business.verified ? 'Verified business' : 'Pending verification'}
          </span>
        ) : null}
      </div>

      {profile.buyer_type === 'business' ? (
        <p className="mt-4 rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-3 text-sm">
          Your business account is verified. Wholesale and bulk tools are unlocked.
        </p>
      ) : business ? (
        <p className="mt-4 rounded-xl border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
          Our team reviews new and updated company details before verifying a business account.
        </p>
      ) : null}

      {saved ? (
        <p className="mt-4 rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-3 text-sm" role="status">
          Business profile submitted for verification.
        </p>
      ) : null}
      {error ? (
        <p className="mt-4 rounded-xl border border-red-300/40 bg-red-500/10 p-3 text-sm" role="alert">
          {error === 'company'
            ? 'Company name is required.'
            : error === 'invalid'
              ? 'Check the country code and website URL (must start with http:// or https://).'
              : 'Could not save the business profile. Please try again.'}
        </p>
      ) : null}

      <form action="/api/account/business" method="post" className="mt-6 space-y-4">
        <div>
          <label htmlFor="company_name" className="text-sm font-medium">
            Company name
          </label>
          <input
            id="company_name"
            name="company_name"
            required
            defaultValue={business?.company_name ?? ''}
            className={field}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="business_type" className="text-sm font-medium">
              Business type
            </label>
            <select
              id="business_type"
              name="business_type"
              defaultValue={business?.business_type ?? ''}
              className={field}
            >
              <option value="">Select…</option>
              {BUSINESS_TYPES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="country_code" className="text-sm font-medium">
              Country
            </label>
            <input
              id="country_code"
              name="country_code"
              maxLength={2}
              placeholder="GB"
              defaultValue={business?.country_code ?? profile.preferred_country ?? ''}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="registration_number" className="text-sm font-medium">
              Company registration number
            </label>
            <input
              id="registration_number"
              name="registration_number"
              defaultValue={business?.registration_number ?? ''}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="tax_id" className="text-sm font-medium">
              Tax ID / VAT / EIN / GST / TRN
            </label>
            <input id="tax_id" name="tax_id" defaultValue={business?.tax_id ?? ''} className={field} />
          </div>
        </div>
        <div>
          <label htmlFor="website" className="text-sm font-medium">
            Website
          </label>
          <input
            id="website"
            name="website"
            placeholder="https://"
            defaultValue={business?.website ?? ''}
            className={field}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact_name" className="text-sm font-medium">
              Contact name
            </label>
            <input
              id="contact_name"
              name="contact_name"
              defaultValue={business?.contact_name ?? ''}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="contact_phone" className="text-sm font-medium">
              Contact phone
            </label>
            <input
              id="contact_phone"
              name="contact_phone"
              defaultValue={business?.contact_phone ?? ''}
              className={field}
            />
          </div>
        </div>

        <button
          type="submit"
          className="h-11 rounded-full bg-saffron-400 px-6 text-sm font-semibold text-obsidian-950 hover:bg-saffron-300"
        >
          {business ? 'Save and resubmit for verification' : 'Submit for verification'}
        </button>
      </form>
    </section>
  )
}
