import type { Metadata } from 'next'
import { PageSections } from '@/components/page-content'
import { StaticPage } from '@/components/static-page'
import { getT } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getT()
  return { title: dict.pages.exportShipping.title }
}

export default async function ExportShippingPage() {
  const { dict } = await getT()
  const page = dict.pages.exportShipping
  return (
    <StaticPage title={page.title} intro={page.intro}>
      <PageSections sections={page.sections} />
    </StaticPage>
  )
}
