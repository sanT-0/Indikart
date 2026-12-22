import { getT } from '@/lib/i18n/server'
import { getCatalog } from '@/lib/live-products'
import { pickFeaturedProducts } from '@/lib/not-found'
import {
  NotFoundExperience,
  type NotFoundLabels,
  type NotFoundRoute,
} from '@/components/not-found-experience'

export default async function NotFound() {
  const { t } = await getT()
  const products = await getCatalog()

  const labels: NotFoundLabels = {
    tag: t('notFound.tag'),
    title: t('notFound.title'),
    body: t('notFound.body'),
    searchPlaceholder: t('notFound.searchPlaceholder'),
    searchCta: t('notFound.searchCta'),
    tapHint: t('notFound.tapHint'),
    bubble1: t('notFound.bubble1'),
    bubble2: t('notFound.bubble2'),
    bubble3: t('notFound.bubble3'),
    birdAria: t('notFound.birdAria'),
    mushroomAria: t('notFound.mushroomAria'),
    critterAria: t('notFound.critterAria'),
    home: t('notFound.home'),
    hint: t('notFound.hint'),
    featuredTitle: t('notFound.featuredTitle'),
    featuredSub: t('notFound.featuredSub'),
    viewAll: t('notFound.viewAll'),
    noResults: t('notFound.noResults'),
  }

  const routes: NotFoundRoute[] = [
    { label: t('cats.Handicrafts'), href: '/products?category=Handicrafts' },
    { label: t('cats.Textiles'), href: '/products?category=Textiles' },
    { label: t('cats.Spices & Tea'), href: '/products?category=Spices%20%26%20Tea' },
  ]

  return (
    <NotFoundExperience
      labels={labels}
      featured={pickFeaturedProducts(products, 4)}
      suggestions={products.slice(0, 40)}
      routes={routes}
    />
  )
}
