import { requireDashboard } from '@/lib/session'

export const metadata = { title: 'Content' }

export default async function ContentPage() {
  await requireDashboard()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Content Management</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage pages, banners, and static content.</p>
      </div>

      <div className="rounded-2xl border border-border bg-white p-8 text-center">
        <p className="text-muted-foreground">Coming soon: CMS for homepage sections, banners, categories, and static pages.</p>
      </div>
    </div>
  )
}