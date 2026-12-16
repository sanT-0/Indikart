import { Button, Input, Label } from '@indikart/ui'

export const metadata = { title: 'Sign in' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-border bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Indikartz</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Admin sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Internal operations dashboard.
        </p>

        <form action="/api/login" method="post" className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="mt-1"
            />
          </div>

          {error && <p className="text-sm text-red-600">Invalid email or password.</p>}

          <Button type="submit" fullWidth size="lg">
            Sign in
          </Button>
        </form>

        {process.env.NODE_ENV !== 'production' && (
          <p className="mt-6 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            Use Medusa admin credentials. Default: <code>admin@indikart.test</code> / <code>supersecret</code> (if seeded).
          </p>
        )}
      </div>
    </div>
  )
}