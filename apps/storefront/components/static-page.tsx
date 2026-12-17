import type { ReactNode } from 'react'

// Shared shell for the static content pages (About, FAQ, legal, …). Body
// copy is English-first at launch; page titles come from the i18n dictionary.
export function StaticPage({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
      {intro ? <p className="mt-3 text-sm leading-6 text-muted-foreground">{intro}</p> : null}
      <div className="prose-static mt-8 space-y-6 text-sm leading-7 text-foreground/90 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-6 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground [&_a]:text-brand-700 [&_a]:underline [&_a]:underline-offset-2 [&_li]:ml-5 [&_li]:list-disc [&_ol]:list-decimal [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:space-y-1.5 [&_ol]:mt-3 [&_ol]:space-y-1.5">
        {children}
      </div>
    </div>
  )
}

export function PageSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}
