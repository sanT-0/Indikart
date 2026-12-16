import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAccount } from '@/lib/auth'

export const metadata = { title: 'Create account' }

const field =
  'mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground'

const ERRORS: Record<string, string> = {
  invalid: 'Enter a valid email and a password of at least 8 characters.',
  taken: 'An account with this email already exists. Try signing in.',
  backend: 'Cannot reach the store backend. Please try again.',
  '1': 'Could not create your account. Please try again.',
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  if (await getAccount()) redirect('/account')

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-border bg-card p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">Indikartz</p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">Create a buyer account</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Shop as an individual buyer, or add a company profile for wholesale pricing.
        </p>

        <form action="/api/auth/register" method="post" className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="first_name" className="text-sm font-medium">
                First name
              </label>
              <input id="first_name" name="first_name" autoComplete="given-name" className={field} />
            </div>
            <div>
              <label htmlFor="last_name" className="text-sm font-medium">
                Last name
              </label>
              <input id="last_name" name="last_name" autoComplete="family-name" className={field} />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input id="email" name="email" type="email" required autoComplete="email" className={field} />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className={field}
            />
            <p className="mt-1 text-xs text-muted-foreground">At least 8 characters.</p>
          </div>

          {error ? (
            <p className="text-sm text-red-500" role="alert">
              {ERRORS[error] ?? ERRORS['1']}
            </p>
          ) : null}

          <button
            type="submit"
            className="h-11 w-full rounded-full bg-saffron-400 px-5 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-saffron-300"
          >
            Create account
          </button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-saffron-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
