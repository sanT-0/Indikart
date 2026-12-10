import Link from 'next/link'

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-muted/40">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-1.5 text-lg font-bold">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-saffron-500" aria-hidden />
            Indikart
          </div>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Authentic Indian products, shipped to India and the world. One catalog, two channels.
          </p>
        </div>

        <FooterCol
          title="Shop"
          links={[
            { label: 'All products', href: '/products' },
            { label: 'Handicrafts', href: '/products?category=Handicrafts' },
            { label: 'Textiles', href: '/products?category=Textiles' },
            { label: 'Spices & Tea', href: '/products?category=Spices%20%26%20Tea' },
          ]}
        />
        <FooterCol
          title="Company"
          links={[
            { label: 'About', href: '#' },
            { label: 'Sell on Indikart', href: '#' },
            { label: 'Shipping', href: '#' },
            { label: 'Contact', href: '#' },
          ]}
        />
        <FooterCol
          title="Legal"
          links={[
            { label: 'Privacy', href: '#' },
            { label: 'Terms', href: '#' },
            { label: 'Returns', href: '#' },
            { label: 'GST invoices', href: '#' },
          ]}
        />
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Indikart. Made in India, shipped worldwide.
      </div>
    </footer>
  )
}

function FooterCol({
  title,
  links,
}: {
  title: string
  links: { label: string; href: string }[]
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="transition-colors hover:text-foreground">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
