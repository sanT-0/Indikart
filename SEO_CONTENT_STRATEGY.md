# SEO & Content Strategy

> **Goal:** Organic traffic as primary acquisition channel. Target: 50k organic sessions/month by Month 12.

---

## SEO Architecture (Next.js 14)

### Technical SEO Foundation
| Feature | Implementation |
|---------|----------------|
| **Rendering** | ISR (Products: 1hr, Categories: 6hr, Static: Build) |
| **Sitemap** | Auto-generated (`next-sitemap`), includes: products, categories, vendors, blog, static pages |
| **Robots.txt** | Dynamic: Disallow `/admin`, `/vendor`, `/checkout`, `/account`, `/api`, `/cart` |
| **Schema.org** | Product, Offer, AggregateRating, BreadcrumbList, Organization, WebSite, ItemList |
| **Hreflang** | Per page: `<link rel="alternate" hreflang="x-default" href="...">` + all locales |
| **Canonical** | Self-referencing, handles parameter sorting (color, size, page) |
| **Core Web Vitals** | Next/Image (AVIF/WebP), Font Optimization (next/font), Script Loading Strategy |
| **Mobile-First** | Responsive, Touch targets 48dp, No interstitial popups |

### URL Structure
```
bharatbazaar.com                          → Home
bharatbazaar.com/handicrafts              → Category (PLP)
bharatbazaar.com/handicrafts/wooden-toys  → Subcategory
bharatbazaar.com/p/hand-carved-elephant   → Product (PDP)
bharatbazaar.com/artisan/ramesh-woodworks → Vendor Profile
bharatbazaar.com/blog/how-to-import       → Blog Post
bharatbazaar.com/guides/india-usa-shipping → Country Guide
bharatbazaar.com/festivals/diwali-gifts   → Seasonal Landing
```

### Schema.org Examples

**Product Page:**
```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "sku": "HC-ELE-001",
  "name": "Hand-Carved Wooden Elephant",
  "description": "Exquisitely carved from sustainable rosewood...",
  "brand": { "@type": "Brand", "name": "Ramesh Woodworks" },
  "manufacturer": { "@type": "Organization", "name": "Ramesh Woodworks" },
  "image": [
    "https://assets.bharatbazaar.com/products/HC-ELE-001/1200x1200.webp",
    "https://assets.bharatbazaar.com/products/HC-ELE-001/800x800.webp"
  ],
  "offers": {
    "@type": "Offer",
    "url": "https://bharatbazaar.com/p/hand-carved-elephant",
    "priceCurrency": "USD",
    "price": "45.00",
    "availability": "https://schema.org/InStock",
    "priceValidUntil": "2026-12-31",
    "shippingDetails": {
      "@type": "OfferShippingDetails",
      "shippingRate": { "@type": "MonetaryAmount", "value": "12.00", "currency": "USD" },
      "shippingDestination": { "@type": "DefinedRegion", "addressCountry": "US" },
      "deliveryTime": { "@type": "ShippingDeliveryTime", "businessDays": { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday"] }, "cutOffTime": "14:00", "handlingTime": "1", "transitTime": "3" }
    },
    "seller": { "@type": "Organization", "name": "BharatBazaar" }
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.7",
    "reviewCount": "23",
    "bestRating": "5",
    "worstRating": "1"
  },
  "category": "Home & Garden > Decor > Figurines"
}
```

**Breadcrumb:**
```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://bharatbazaar.com" },
    { "@type": "ListItem", "position": 2, "name": "Handicrafts", "item": "https://bharatbazaar.com/handicrafts" },
    { "@type": "ListItem", "position": 3, "name": "Wooden Toys", "item": "https://bharatbazaar.com/handicrafts/wooden-toys" },
    { "@type": "ListItem", "position": 4, "name": "Hand-Carved Wooden Elephant", "item": "https://bharatbazaar.com/p/hand-carved-elephant" }
  ]
}
```

---

## Keyword Strategy

### Tier 1: High-Intent Commercial (Bottom of Funnel)
| Keyword Cluster | Target Pages | Monthly Volume (Global) | Difficulty |
|-----------------|--------------|-------------------------|------------|
| **"buy [product] online india export"** | PDP | 500-5k per product | Medium |
| **"indian [category] wholesale"** | Category | 1k-10k | Medium-High |
| **"authentic indian [product]"** | PDP/Category | 500-3k | Low-Medium |
| **"[product] export from india"** | Category/Guide | 200-2k | Medium |
| **"indian handicrafts online international shipping"** | Category/Landing | 1k-5k | Medium |

### Tier 2: Category & Informational (Middle of Funnel)
| Keyword Cluster | Target Pages | Monthly Volume | Difficulty |
|-----------------|--------------|----------------|------------|
| **"indian spices online usa"** | Category + Country Guide | 10k-50k | High |
| **"ayurvedic products online europe"** | Category + Country Guide | 5k-20k | High |
| **"handloom sarees wholesale"** | Category | 5k-15k | Medium |
| **"organic indian tea buy online"** | Category | 3k-10k | Medium |
| **"indian home decor wholesale"** | Category | 2k-8k | Medium |

### Tier 3: Top of Funnel (Content/Guides)
| Keyword Cluster | Target Pages | Monthly Volume | Difficulty |
|-----------------|--------------|----------------|------------|
| **"how to import from india to usa"** | Guide | 2k-5k | Low |
| **"indian customs duty calculator"** | Tool/Guide | 1k-3k | Low |
| **"best indian gifts for foreigners"** | Seasonal/Blog | 5k-20k (seasonal) | Low |
| **"indian festival gifts international shipping"** | Seasonal | 10k-50k (seasonal) | Medium |

### Tier 4: Long-Tail / Vendor-Specific
| Keyword Pattern | Example |
|-----------------|---------|
| **"[artisan name] [product]"** | "Ramesh Woodworks wooden elephant" |
| **"[cluster name] [product]"** | "Channapatna toys wooden" |
| **"[GI tag] products"** | "Kashmir pashmina shawls", "Mysore silk sarees" |

---

## Content Architecture

### 1. Product Pages (Money Pages)
**Target:** 2,000+ SKUs by Month 12
**Content per PDP:**
- Unique description (300+ words): Story, craftsmanship, materials, usage, care
- Specifications table (Dimensions, Weight, Materials, Origin, HS Code)
- Artisan/Vendor story (150 words + photo)
- Reviews + AggregateRating schema
- FAQ (5-10 Q&As: Shipping, Customs, Care, Returns)
- Related products (Cross-sell)
- Trust badges: "Authentic Indian Craft", "Direct from Artisan", "Export Quality"

### 2. Category Pages (PLP)
**Target:** 50+ Categories/Subcategories
**Content per PLP:**
- Category intro (200 words): History, clusters, uniqueness
- Buying guide (What to look for, Quality markers, Price ranges)
- Top artisans in category (3-5 vendor cards)
- FAQ (Category-specific: "How to identify authentic Channapatna toys?")
- Schema: ItemList + Breadcrumb

### 3. Vendor/Artisan Pages
**Target:** 200+ Vendors by Month 12
**Content per Vendor Page:**
- Artisan story (500 words): Heritage, techniques, awards, family
- Video embed (YouTube/Instagram Reel)
- Product gallery (Top 12 products)
- Certifications (GI Tag, National Award, Organic, etc.)
- Reviews aggregate
- Schema: Person + Organization

### 4. Country Shipping Guides (High-Value SEO Assets)
**Target:** 20+ Countries (Top destinations)
**Content per Guide:**
```
URL: /guides/india-to-usa-shipping
Content:
- H1: "Shipping from India to USA: Complete Guide 2026"
- H2: Customs Duties & Taxes (Table by category)
- H2: Prohibited/Restricted Items
- H2: Shipping Options & Timelines (Courier comparison)
- H2: Required Documents (Commercial Invoice, Packing List, etc.)
- H2: Cost Calculator (Embedded tool)
- H2: Tips for Smooth Customs Clearance
- H2: FAQ (15+ questions)
- Schema: HowTo + FAQPage
```

### 5. Festival & Seasonal Landing Pages
**Target:** 10+ Major Festivals/Seasons
| Festival | Launch Timing | Target Keywords |
|----------|---------------|-----------------|
| **Diwali** | Oct 1 | "Diwali gifts international shipping", "Corporate Diwali gifts bulk" |
| **Christmas** | Nov 1 | "Indian Christmas gifts", "Handmade Christmas ornaments India" |
| **Wedding Season** | Jan 1 | "Indian wedding favors bulk", "Wedding return gifts export" |
| **Corporate Gifting** | Year-round | "Corporate gifts from India", "Bulk Indian handicrafts corporate" |
| **Valentine's** | Jan 15 | "Valentine gifts from India", "Handmade jewelry gifts international" |
| **Mother's Day** | Apr 1 | "Mothers Day gifts from India", "Ayurvedic gifts for mom" |

### 6. Blog / Educational Content
**Cadence:** 2 posts/week (100 posts by Month 12)
**Content Pillars:**
| Pillar | Topics | Example Titles |
|--------|--------|----------------|
| **Import/Export Education** | Customs, Duties, Documents, Compliance | "Complete Guide to Importing Indian Spices to EU" |
| **Artisan Stories** | Heritage, Techniques, Clusters | "The Last Master Weavers of Varanasi Silk" |
| **Product Guides** | How to choose, Quality markers, Care | "How to Identify Authentic Pashmina: Expert Guide" |
| **Cultural Context** | Festivals, Traditions, Symbolism | "Meaning of Elephant Motifs in Indian Craft" |
| **Business/Wholesale** | B2B buying, Trends, Sourcing | "Top 10 Indian Home Decor Trends for 2026 Retailers" |

---

## International SEO (Multi-Country)

### Hreflang Implementation
```html
<!-- On every page -->
<link rel="alternate" hreflang="x-default" href="https://bharatbazaar.com/p/hand-carved-elephant" />
<link rel="alternate" hreflang="en-US" href="https://bharatbazaar.com/p/hand-carved-elephant" />
<link rel="alternate" hreflang="en-GB" href="https://bharatbazaar.com/p/hand-carved-elephant" />
<link rel="alternate" hreflang="en-IN" href="https://bharatbazaar.com/p/hand-carved-elephant" />
<link rel="alternate" hreflang="hi-IN" href="https://bharatbazaar.com/hi/p/hand-carved-elephant" />
<link rel="alternate" hreflang="de-DE" href="https://bharatbazaar.com/de/p/hand-carved-elephant" />
<link rel="alternate" hreflang="fr-FR" href="https://bharatbazaar.com/fr/p/hand-carved-elephant" />
<link rel="alternate" hreflang="es-ES" href="https://bharatbazaar.com/es/p/hand-carved-elephant" />
<link rel="alternate" hreflang="ar-AE" href="https://bharatbazaar.com/ar/p/hand-carved-elephant" />
```

### Country-Specific Content
| Country | Subdirectory | Currency | Language | Unique Content |
|---------|--------------|----------|----------|----------------|
| **USA** | /en-US/ | USD | English | FDA guides, Section 321, State tax notes |
| **UK** | /en-GB/ | GBP | English | VAT, IOSS, Brexit notes |
| **EU** | /de-DE/, /fr-FR/, /es-ES/ | EUR | DE/FR/ES | IOSS, CBAM, EUDR, VAT per country |
| **UAE/GCC** | /ar-AE/ | AED | Arabic | Halal, SASO, COO requirements |
| **Australia** | /en-AU/ | AUD | English | Biosecurity, GST threshold |
| **India** | /en-IN/, /hi-IN/ | INR | EN/HI | COD, GST, Domestic shipping |

---

## Marketplace SEO (Vendor Products)

### Challenges & Solutions
| Challenge | Solution |
|-----------|----------|
| **Duplicate Content** (Same product from multiple vendors) | Single PDP per SKU; Vendor info in structured data; No vendor subdomains |
| **Thin Content** (Vendor provides minimal description) | Platform-enforced minimums (300 words); AI-assisted expansion; Platform adds specs/story |
| **Cannibalization** (Category vs Product vs Vendor pages) | Clear hierarchy: Home → Category → Subcategory → Product; Vendor pages = Brand authority |
| **Index Bloat** (Out of stock, low quality) | Auto-noindex: OOS > 30 days, < 50 words, no images |

### Vendor SEO Checklist (Enforced at Product Approval)
- [ ] Unique title (includes artisan name + product type + material)
- [ ] Description ≥ 300 words (story + specs + care)
- [ ] 5+ Images (lifestyle + detail + scale)
- [ ] Alt text for all images (descriptive, includes keywords)
- [ ] Specifications table complete
- [ ] Artisan story section populated
- [ ] FAQ section (min 3 Q&As)
- [ ] Schema.org markup validated

---

## Technical SEO Checklist (Launch)

### Pre-Launch (Must Have)
- [ ] XML Sitemap submitted to GSC + Bing
- [ ] Robots.txt tested (no critical pages blocked)
- [ ] All canonicals self-referencing
- [ ] Hreflang validated (no return tag errors)
- [ ] Schema.org validated (Rich Results Test)
- [ ] Core Web Vitals: LCP < 2.5s, INP < 200ms, CLS < 0.1
- [ ] Mobile Usability: 0 errors in GSC
- [ ] Page Speed: > 90 Mobile / > 95 Desktop (PageSpeed Insights)
- [ ] HTTPS everywhere, HSTS, Secure cookies
- [ ] 404 Page helpful (search + popular categories)
- [ ] Redirect map for any legacy URLs

### Post-Launch (Month 1-3)
- [ ] GSC: Monitor Index Coverage, Fix errors daily
- [ ] GSC: Submit new product URLs via API (daily)
- [ ] Ahrefs/Semrush: Track keyword positions (Tier 1 + Tier 2)
- [ ] Log File Analysis: Bot crawl budget optimization
- [ ] Internal Link Audit: Orphan pages, Link equity flow
- [ ] Image SEO: Alt text audit, WebP/AVIF serving

---

## Content Production Workflow

### Team Structure (Month 1-6)
| Role | Responsibility | Capacity |
|------|----------------|----------|
| **Content Lead** | Strategy, Calendar, Quality | 1 (You/Founder) |
| **SEO Writer** | Blog posts, Guides, Category intros | 1 (Contractor) |
| **Product Copywriter** | PDP descriptions, Specs, FAQs | 1 (Contractor) |
| **Translator** | HI, TA, TE, DE, FR, ES, AR | Agency (Crowdin) |
| **Photographer/Videographer** | Artisan stories, Product lifestyle | 1 (Part-time) |
| **Designer** | Infographics, Landing pages, Social | 1 (Part-time) |

### Content Calendar (First 90 Days)
| Week | Focus | Deliverables |
|------|-------|--------------|
| 1-2 | **Foundation** | 50 PDPs, 10 Category Pages, 5 Vendor Pages, Homepage |
| 3-4 | **Guides** | 5 Country Guides (USA, UK, UAE, Germany, Australia) |
| 5-6 | **Festival** | Diwali Landing Page + 10 Gift Guides |
| 7-8 | **Blog Launch** | 8 Posts (Import guides + Artisan stories) |
| 9-10 | **Scale** | 100 PDPs, 20 Vendor Pages, 5 Category Guides |
| 11-12 | **Optimize** | Refresh based on GSC data, Fix thin content |

### Quality Standards
| Content Type | Min Words | Required Elements |
|--------------|-----------|-------------------|
| **PDP** | 300 | Story, Specs, Care, Artisan, FAQ (3+), Schema |
| **Category** | 500 | Intro, Buying Guide, Top Artisans, FAQ (5+), Schema |
| **Vendor** | 800 | Story, Video, Certifications, Gallery, Schema |
| **Country Guide** | 2000 | Duties Table, Prohibited Items, Docs, Calculator, FAQ (15+), HowTo Schema |
| **Blog Post** | 1500 | Data-driven, Expert quotes, Internal links (5+), FAQ Schema |
| **Festival Page** | 1000 | Curated Collections, Gift Guide, Shipping Deadlines, Schema |

---

## Link Building Strategy (Month 6+)

### Target Sources
| Source Type | Examples | Approach |
|-------------|----------|----------|
| **Government/Trade** | DGFT, EPCH, Spices Board, APEDA, Ministry of Textiles | Resource page submissions, Data partnerships |
| **Industry Associations** | FICCI, CII, ASSOCHAM, FIEO | Member directories, Event sponsorships |
| **Media/PR** | Economic Times, Business Standard, Craft magazines | Artisan stories, Export trend data |
| **Educational** | NID, NIFT, IIT Design blogs | Case studies, Student projects |
| **Influencer/Blog** | Home decor, Sustainable living, Ethical fashion | Product seeding, Affiliate |
| **Marketplace** | Amazon Global Selling, Etsy, NotOnTheHighStreet | Cross-reference, "Also available at" |

### Linkable Assets to Create
1. **Import Duty Calculator** (Interactive tool, embeddable)
2. **Annual "State of Indian Exports" Report** (Data + PDF)
3. **Artisan Cluster Map** (Interactive, filterable by craft)
4. **GI Tag Registry** (Searchable database of 400+ Indian GIs)
5. **Festival Shipping Calendar** (Annual, downloadable)

---

## Analytics & Reporting

### SEO KPIs (Monthly Dashboard)
| Metric | Target (Month 6) | Target (Month 12) |
|--------|------------------|-------------------|
| **Organic Sessions** | 10,000 | 50,000 |
| **Organic Revenue** | $15,000 | $100,000 |
| **Keyword Rankings (Top 10)** | 50 | 300 |
| **Indexed Pages** | 5,000 | 25,000 |
| **Core Web Vitals Pass** | 90% | 95% |
| **Click-Through Rate (Avg)** | 3% | 4% |
| **Conversion Rate (Organic)** | 1.5% | 2.5% |

### Tools Stack
| Tool | Purpose | Cost |
|------|---------|------|
| **Google Search Console** | Indexing, Performance, Errors | Free |
| **Google Analytics 4** | Traffic, Conversions, Attribution | Free |
| **Ahrefs/Semrush** | Keywords, Backlinks, Site Audit | $200/mo |
| **Screaming Frog** | Technical Crawl (Quarterly) | £149/yr |
| **PageSpeed Insights API** | Core Web Vitals Monitoring | Free |
| **Schema Markup Validator** | Structured Data Testing | Free |

---

## Content Governance

### Review Cycle
| Content Type | Review Frequency | Owner |
|--------------|------------------|-------|
| **PDP** | Quarterly (or on product update) | Product Copywriter |
| **Category/Guide** | Bi-annually | SEO Writer |
| **Blog** | Annually (update stats/links) | SEO Writer |
| **Vendor Pages** | On vendor update / New certification | Vendor Success |
| **Country Guides** | Quarterly (regulation changes) | Compliance + SEO |

### Style Guide (Excerpts)
- **Tone:** Authentic, Respectful, Expert, Welcoming
- **Terminology:** "Artisan" not "Seller"; "Craft" not "Product" (where appropriate); "Export" not "International Shipping" (in B2B context)
- **Measurements:** Metric + Imperial (e.g., "20 cm / 7.9 in")
- **Currency:** Show in user's currency + INR reference
- **Cultural Sensitivity:** No sacred symbols as decor; Accurate regional attribution; GI tags respected