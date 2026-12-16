import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAccount } from '@/lib/auth'

export const metadata = { title: 'Sign in' }

const field =
  'mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; created?: string }>
}) {
  const { error, next, created } = await searchParams
  if (await getAccount()) redirect('/account')

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-border bg-card p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-saffron-400">Indikartz</p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">Buyer sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage your profile, addresses and business account.
        </p>

        {created ? (
          <p className="mt-4 rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-3 text-sm" role="status">
            Account created. Please sign in.
          </p>
        ) : null}

        <form action="/api/auth/login" method="post" className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next ?? ''} />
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
              autoComplete="current-password"
              className={field}
            />
          </div>

          {error === 'backend' ? (
            <p className="text-sm text-red-500" role="alert">
              Cannot reach the store backend. Please try again.
            </p>
          ) : error ? (
            <p className="text-sm text-red-500" role="alert">
              Invalid email or password.
            </p>
          ) : null}

          <button
            type="submit"
            className="h-11 w-full rounded-full bg-saffron-400 px-5 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-saffron-300"
          >
            Sign in
          </button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          New to Indikartz?{' '}
          <Link href="/register" className="font-medium text-saffron-400 hover:underline">
            Create a buyer account
          </Link>
        </p>

        {process.env.NODE_ENV !== 'production' && (
          <p className="mt-6 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
            Seeded demo: <code>buyer1@indikart.test</code> / <code>Buyer@123</code> or{' '}
            <code>business1@indikart.test</code> / <code>Buyer@123</code>
          </p>
        )}
      </div>
    </div>
  )
}
