import type { Metadata } from 'next'
import { PageSections } from '@/components/page-content'
import { StaticPage } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getT()
  return { title: dict.pages.privacy.title }
}

export default async function PrivacyPage() {
  const { dict } = await getT()
  const page = dict.pages.privacy
  const intro = page.updated ? `${page.intro} ${page.updated}` : page.intro
  return (
    <StaticPage title={page.title} intro={intro}>
      <PageSections sections={page.sections} />
    </StaticPage>
  )
}
