import type { Metadata } from 'next'
import { PageSections } from '@/components/page-content'
import { StaticPage } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getT()
  return { title: dict.pages.terms.title }
}

export default async function TermsPage() {
  const { dict } = await getT()
  const page = dict.pages.terms
  const intro = page.updated ? `${page.intro} ${page.updated}` : page.intro
  return (
    <StaticPage title={page.title} intro={intro}>
      <PageSections sections={page.sections} />
    </StaticPage>
  )
}
