import { exportPriceUsd, formatCurrency } from '@indikart/ui/utils'

// The rule lives in @indikart/ui so the vendor wizard's suggestion matches.
export { exportPriceUsd, INR_PER_USD, EXPORT_UPLIFT } from '@indikart/ui/utils'

export type Product = {
  handle: string
  title: string
  category: string
  vendor: string
  origin: string
  description: string
  story: string
  // Prices in minor units (paise / cents) — never floats for money.
  priceInr: number
  priceUsd: number
  hsCode: string
  exportable: boolean
  emoji: string
  gradient: string
  image?: string
  rating?: number
  reviewCount?: number
  // Only present when the product came from the live backend.
  id?: string
  variantId?: string
  unit?: string
  moq?: number
  rfqOnly?: boolean
  rfqRequiredAbove?: number | null
  tierPrices?: {
    min_qty: number
    max_qty: number | null
    unit_price: number
    currency_code: string
    buyer_type: string
    kind: string
  }[]
}

type BaseProduct = Omit<Product, 'priceUsd'>

export const categories = ['Handicrafts', 'Textiles', 'Spices & Tea', 'Ayurveda', 'Home'] as const

const baseProducts: BaseProduct[] = [
  {
    handle: 'hand-carved-wooden-elephant',
    title: 'Hand-Carved Wooden Elephant',
    category: 'Handicrafts',
    vendor: 'Ramesh Woodworks',
    origin: 'Rajasthan',
    description: 'Solid sheesham wood, hand-carved by third-generation artisans.',
    story:
      'Each elephant is carved from a single block of sustainably sourced sheesham and finished with natural oils — no synthetic lacquer.',
    priceInr: 249900,
    hsCode: '44201900',
    exportable: true,
    emoji: '🐘',
    gradient: 'from-amber-100 to-orange-200',
    image: '/images/products/wooden-elephant.jpg',
    rating: 4.9,
    reviewCount: 42,
  },
  {
    handle: 'jaipur-block-print-throw',
    title: 'Jaipur Block-Print Cotton Throw',
    category: 'Textiles',
    vendor: 'Jaipur Prints',
    origin: 'Rajasthan',
    description: 'Hand block-printed cotton throw in indigo and madder.',
    story:
      'Printed with carved teak blocks and natural dyes — the same method Jaipur families have used for four centuries.',
    priceInr: 189900,
    hsCode: '63041900',
    exportable: true,
    emoji: '🧵',
    gradient: 'from-indigo-100 to-blue-200',
    image: '/images/products/block-print-throw.jpg',
    rating: 4.8,
    reviewCount: 38,
  },
  {
    handle: 'darjeeling-first-flush-tea',
    title: 'Darjeeling First Flush Tea',
    category: 'Spices & Tea',
    vendor: 'Himalayan Leaf',
    origin: 'West Bengal',
    description: '100g of spring-picked muscatel black tea.',
    story: 'Plucked in the first two weeks of spring at 2,000 m — the most prized flush of the year.',
    priceInr: 89900,
    hsCode: '09023000',
    exportable: true,
    emoji: '🍃',
    gradient: 'from-emerald-100 to-teal-200',
    image: '/images/products/darjeeling-tea.jpg',
    rating: 4.9,
    reviewCount: 64,
  },
  {
    handle: 'brass-nataraja-statue',
    title: 'Brass Nataraja Statue',
    category: 'Handicrafts',
    vendor: 'Swamimalai Brass',
    origin: 'Tamil Nadu',
    description: 'Lost-wax cast brass Nataraja, 18 cm.',
    story: 'Made by sthapathy sculptors in Swamimalai using the ancient lost-wax casting method.',
    priceInr: 549900,
    hsCode: '83062900',
    exportable: true,
    emoji: '🪔',
    gradient: 'from-yellow-100 to-amber-200',
    image: '/images/products/brass-nataraja.jpg',
    rating: 5.0,
    reviewCount: 29,
  },
  {
    handle: 'ayurvedic-neem-face-wash',
    title: 'Ayurvedic Neem Face Wash',
    category: 'Ayurveda',
    vendor: 'Kaya Herbs',
    origin: 'Kerala',
    description: '100ml gentle neem and tulsi cleanser.',
    story: 'Cold-processed with neem, tulsi and aloe — no sulphates, no synthetic fragrance.',
    priceInr: 44900,
    hsCode: '33049900',
    exportable: true,
    emoji: '🌿',
    gradient: 'from-lime-100 to-emerald-200',
    image: '/images/products/neem-face-wash.jpg',
    rating: 4.7,
    reviewCount: 51,
  },
  {
    handle: 'kanjivaram-silk-saree',
    title: 'Kanjivaram Silk Saree',
    category: 'Textiles',
    vendor: 'Kanchi Weaves',
    origin: 'Tamil Nadu',
    description: 'Pure mulberry silk with a zari border.',
    story: 'Woven on a pit loom over three weeks — each saree carries the weaver’s motif signature.',
    priceInr: 1299900,
    hsCode: '50072000',
    exportable: true,
    emoji: '🥻',
    gradient: 'from-rose-100 to-pink-200',
    image: '/images/products/kanjivaram-saree.jpg',
    rating: 5.0,
    reviewCount: 19,
  },
  {
    handle: 'kashmiri-saffron',
    title: 'Kashmiri Saffron (1g)',
    category: 'Spices & Tea',
    vendor: 'Pampore Groves',
    origin: 'Jammu & Kashmir',
    description: 'Grade A Mongra saffron threads.',
    story: 'Hand-picked at dawn in Pampore, the saffron capital of India.',
    priceInr: 99900,
    hsCode: '09102000',
    exportable: true,
    emoji: '🌺',
    gradient: 'from-red-100 to-rose-200',
    image: '/images/products/kashmiri-saffron.jpg',
    rating: 4.9,
    reviewCount: 83,
  },
  {
    handle: 'terracotta-dinner-set',
    title: 'Terracotta Dinner Set',
    category: 'Home',
    vendor: 'Kumbhar Pottery',
    origin: 'Gujarat',
    description: 'Six-piece hand-thrown terracotta set.',
    story: 'Thrown on a kick-wheel and pit-fired — every piece is slightly, beautifully different.',
    priceInr: 219900,
    hsCode: '69120000',
    exportable: true,
    emoji: '🍽️',
    gradient: 'from-orange-100 to-amber-200',
    image: '/images/products/terracotta-set.jpg',
    rating: 4.8,
    reviewCount: 24,
  },
  {
    handle: 'rosewood-chess-set',
    title: 'Rosewood Chess Set',
    category: 'Handicrafts',
    vendor: 'Mysore Crafts',
    origin: 'Karnataka',
    description: 'Hand-turned rosewood and boxwood pieces.',
    story: 'Turned and polished by hand in Mysore’s woodcraft quarter.',
    priceInr: 379900,
    hsCode: '95049000',
    exportable: true,
    emoji: '♟️',
    gradient: 'from-stone-100 to-amber-200',
    image: '/images/products/rosewood-chess.jpg',
    rating: 4.9,
    reviewCount: 31,
  },
  {
    handle: 'organic-assam-black-tea',
    title: 'Organic Assam Black Tea',
    category: 'Spices & Tea',
    vendor: 'Brahmaputra Tea',
    origin: 'Assam',
    description: '250g of malty, full-bodied CTC tea.',
    story: 'From the flood plains of the Brahmaputra — strong, bright and built for chai.',
    priceInr: 64900,
    hsCode: '09024000',
    exportable: true,
    emoji: '🫖',
    gradient: 'from-amber-100 to-yellow-200',
    image: '/images/products/assam-tea.jpg',
    rating: 4.8,
    reviewCount: 57,
  },
]

export const products: Product[] = baseProducts.map((p) => ({
  ...p,
  priceUsd: exportPriceUsd(p.priceInr),
}))

export function getProduct(handle: string): Product | undefined {
  return products.find((p) => p.handle === handle)
}

export function filterProducts(
  list: Product[],
  { category, q }: { category?: string; q?: string }
): Product[] {
  const needle = q?.trim().toLowerCase()
  return list.filter(
    (p) =>
      (!category || p.category === category) &&
      (!needle || `${p.title} ${p.vendor} ${p.description}`.toLowerCase().includes(needle))
  )
}

const WHOLE_UNITS = { minimumFractionDigits: 0, maximumFractionDigits: 0 }

export function formatInr(paise: number): string {
  return formatCurrency(paise / 100, 'INR', 'en-IN', WHOLE_UNITS)
}

export function formatUsd(cents: number): string {
  return formatCurrency(cents / 100, 'USD', 'en-US', WHOLE_UNITS)
}
