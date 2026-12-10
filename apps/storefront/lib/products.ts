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
}

export const categories = ['Handicrafts', 'Textiles', 'Spices & Tea', 'Ayurveda', 'Home'] as const

export const products: Product[] = [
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
    priceUsd: 5900,
    hsCode: '44201900',
    exportable: true,
    emoji: '🐘',
    gradient: 'from-amber-100 to-orange-200',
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
    priceUsd: 4500,
    hsCode: '63041900',
    exportable: true,
    emoji: '🧵',
    gradient: 'from-indigo-100 to-blue-200',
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
    priceUsd: 2400,
    hsCode: '09023000',
    exportable: true,
    emoji: '🍃',
    gradient: 'from-emerald-100 to-teal-200',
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
    priceUsd: 12900,
    hsCode: '83062900',
    exportable: true,
    emoji: '🪔',
    gradient: 'from-yellow-100 to-amber-200',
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
    priceUsd: 1200,
    hsCode: '33049900',
    exportable: true,
    emoji: '🌿',
    gradient: 'from-lime-100 to-emerald-200',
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
    priceUsd: 29900,
    hsCode: '50072000',
    exportable: true,
    emoji: '🥻',
    gradient: 'from-rose-100 to-pink-200',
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
    priceUsd: 2800,
    hsCode: '09102000',
    exportable: true,
    emoji: '🌺',
    gradient: 'from-red-100 to-rose-200',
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
    priceUsd: 5200,
    hsCode: '69120000',
    exportable: true,
    emoji: '🍽️',
    gradient: 'from-orange-100 to-amber-200',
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
    priceUsd: 8900,
    hsCode: '95049000',
    exportable: true,
    emoji: '♟️',
    gradient: 'from-stone-100 to-amber-200',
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
    priceUsd: 1800,
    hsCode: '09024000',
    exportable: true,
    emoji: '🫖',
    gradient: 'from-amber-100 to-yellow-200',
  },
]

export function getProduct(handle: string): Product | undefined {
  return products.find((p) => p.handle === handle)
}

export function formatInr(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100)
}

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}
