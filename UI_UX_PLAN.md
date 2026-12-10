# UI/UX Design Plan

> **Brand:** Indikart (Indi + Kart — "Indian products in your cart, India or anywhere")  
> **Design Tool:** Figma (design system + prototypes)  
> **Handoff:** Figma → Storybook (React components) → Next.js App Router

---

## 1. Design System Foundation

### 1.1 Brand Identity (Update After Name Selection)

| Element | Specification |
|---------|---------------|
| **Primary Color** | Deep Indigo `#2D1B6B` (trust, heritage, premium) |
| **Secondary Color** | Warm Saffron `#E8A838` (India, energy, optimism) |
| **Accent Color** | Emerald Green `#00A86B` (growth, success, "go") |
| **Error** | Deep Red `#C41E3A` |
| **Warning** | Amber `#F59E0B` |
| **Success** | Green `#059669` |
| **Neutral Scale** | 50-950 (Tailwind slate/stone) |
| **Dark Mode** | Full support — brand colors adapted for contrast |

### 1.2 Typography

| Role | Font | Fallback | Scale |
|------|------|----------|-------|
| **Display** | "Inter Tight" / "Plus Jakarta Sans" | system-ui | 4xl-7xl |
| **Heading** | "Inter" / "Plus Jakarta Sans" | system-ui | xl-3xl |
| **Body** | "Inter" / "DM Sans" | system-ui | base-lg |
| **Caption** | "Inter" / "DM Sans" | system-ui | xs-sm |
| **Code/Mono** | "JetBrains Mono" / "Fira Code" | monospace | sm-base |
| **Regional** | Noto Sans (Devanagari, Tamil, Telugu, etc.) | — | matched |

**Scale:** Fluid type using `clamp()` — mobile 16px base → desktop 18px base

### 1.3 Spacing & Layout

| Token | Value | Usage |
|-------|-------|-------|
| **Space Unit** | 4px (0.25rem) | Base unit |
| **Container Max** | 1280px (xl) / 1440px (2xl) | Page content |
| **Gutter** | 24px (mobile) / 32px (desktop) | Grid columns |
| **Radius** | 4px (sm) / 8px (md) / 12px (lg) / 9999px (full) | Buttons, cards, inputs |
| **Shadow** | 3 levels (sm, md, lg) + brand glow | Elevation |
| **Border** | 1px neutral-200 / neutral-700 (dark) | Cards, inputs |

### 1.4 Iconography

- **Library:** Lucide React (consistent, tree-shakable)
- **Size Scale:** 16, 20, 24, 28, 32px
- **Stroke:** 2px (consistent weight)
- **Custom Icons:** India-specific (rupee, map, spice, textile, handicraft) — custom SVG set

---

## 2. User Flows (Critical Paths)

### 2.1 Global Buyer Journey (Export)

```
Landing → Category/Search → PDP → Cart → Checkout (Address/Shipping/Payment) → Order Confirmation → Tracking → Delivery → Review
```

**Key Screens:** Home, PLP, PDP, Cart Drawer, Checkout (4-step), Confirmation, Account/Orders, Tracking

### 2.2 India Buyer Journey (Domestic)

```
Landing (INR) → Category/Search → PDP (COD badge) → Cart → Checkout (UPI/COD/NetBanking) → Order Confirmation → Tracking → Delivery (COD collect) → Review
```

**Differences:** COD flow, UPI QR, Pincode check, GST invoice download, Hindi/regional language toggle

### 2.3 Vendor Journey

```
Register → Email/Phone Verify → Business Details → KYC Upload → Bank Verify → Commission Agreement → Dashboard → Add Product (7-step) → Receive Order → Print Label → Mark Shipped → Payout
```

**Key Screens:** Onboarding (6 steps), Dashboard, Product List, Product Creator, Order Management, Payouts, Analytics, Settings

### 2.4 Admin Journey

```
Login → Dashboard → Orders (filter/action) → Vendors (KYC review) → Payouts (run/retry) → Content CMS → Reports → Settings
```

---

## 3. Page Layouts & Components

### 3.1 Global Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│  HEADER (sticky)                                            │
│  [Logo] [Search] [Categories] [Cart] [Account] [Lang/Curr] │
├─────────────────────────────────────────────────────────────┤
│  NAV BAR (sticky on scroll)                                 │
│  [Home] [Categories] [Brands] [Gifts] [Guides] [Sell]       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  MAIN CONTENT (varies by page)                              │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  FOOTER                                                     │
│  [Links] [Social] [Newsletter] [App Badges] [Trust Badges] │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Homepage (Above Fold Priority)

| Section | Component | Priority |
|---------|-----------|----------|
| **Hero** | Full-width banner + CTA + Trust bar | 1 |
| **Categories** | Horizontal scroll cards (8-10) | 2 |
| **Featured Collections** | Curated grids (Festival, Artisan, Bestseller) | 3 |
| **Artisan Stories** | Carousel (photo + quote + shop link) | 4 |
| **Trust Signals** | Stats bar (Artisans, Countries, Orders, Rating) | 5 |
| **Footer CTA** | Newsletter + Vendor signup | 6 |

### 3.3 Product Listing Page (PLP)

```
┌─────────────────────────────────────────────────────────────┐
│  BREADCRUMB + PAGE TITLE + RESULT COUNT + SORT              │
├──────────────┬──────────────────────────────────────────────┤
│  FILTERS     │  PRODUCT GRID                                 │
│  (Drawer on  │  [Card] [Card] [Card] [Card]                  │
│   mobile)    │  [Card] [Card] [Card] [Card]                  │
│              │  [Card] [Card] [Card] [Card]                  │
│  - Category  │                                               │
│  - Price     │  PAGINATION / INFINITE SCROLL                 │
│  - Ships To  │                                               │
│  - Artisan   │  EMPTY STATE: "No products match"             │
│  - COD       │                                               │
│  - Rating    │                                               │
│  - Tags      │                                               │
└──────────────┴──────────────────────────────────────────────┘
```

**Product Card Component:**
```
┌─────────────────────────────────────┐
│  [Image 1:1]                        │
│  [Badge: Export/India/Bestseller]   │
│  ─────────────────────────────────  │
│  Artisan Name (small)               │
│  Product Title (2 lines max)        │
│  ★ Rating (count)                   │
│  Price (INR / USD) + Strikethrough  │
│  [Quick Add] [Wishlist]             │
└─────────────────────────────────────┘
```

### 3.4 Product Detail Page (PDP)

```
┌─────────────────────────────────────────────────────────────────────┐
│  BREADCRUMB                                                         │
├──────────────────────────────┬──────────────────────────────────────┤
│  IMAGE GALLERY               │  PRODUCT INFO                        │
│  [Main]                      │  Artisan Avatar + Name + "Verified"  │
│  [Thumbs]                    │  Title                               │
│  [360° View]                 │  ★ Rating + Reviews Link             │
│                              │  Price (Dynamic: Currency + Tax)     │
│                              │  Variant Selector (Size/Color/Material)│
│                              │  Quantity + [Add to Cart] [Buy Now]  │
│                              │  Shipping Estimator (Pincode/Zip)    │
│                              │  Trust Badges (Authentic, Export, etc)│
│                              │  Artisan Story (expandable)          │
│                              │  Specs Table                         │
│                              │  FAQ Accordion                       │
├──────────────────────────────┼──────────────────────────────────────┤
│  RELATED PRODUCTS (Carousel)  │  RECENTLY VIEWED                     │
└──────────────────────────────┴──────────────────────────────────────┘
```

**Export-Specific PDP Elements:**
- Landed Cost Calculator (Duties + Taxes + Shipping)
- "Ships from India" + Estimated Delivery
- HS Code display (for B2B buyers)
- Commercial Invoice preview link

### 3.5 Cart (Drawer + Page)

**Drawer (Mobile/Desktop):**
```
┌────────────────────────────────────────┐
│  CART (3 items)              [× Close] │
├────────────────────────────────────────┤
│  [Img] Product Title                   │
│       Variant: Red / Medium            │
│       Qty: [-] 2 [+]    ₹1,299         │
├────────────────────────────────────────┤
│  Subtotal:          ₹2,598             │
│  Shipping:          Calculated at 🔒   │
│  Estimated Tax:     ₹0 (Export)        │
│  ────────────────────────────────────  │
│  Est. Total:        ₹2,598             │
│  [Proceed to Checkout]                 │
│  [Continue Shopping]                   │
└────────────────────────────────────────┘
```

**Cart Page (Full):** Same + Promo code + Gift note + Save for later + Cross-sell

### 3.6 Checkout (4-Step Wizard)

```
PROGRESS: [Address] → [Shipping] → [Payment] → [Review]

STEP 1: ADDRESS
┌────────────────────────────────────────┐
│  📦 Ship To                            │
│  [Name] [Phone] [Email]                │
│  [Address Line 1] [Address Line 2]     │
│  [Country] [State] [City] [Pincode]    │
│  [☐ Same as billing] [Continue]        │
└────────────────────────────────────────┘

STEP 2: SHIPPING (Dynamic per address)
┌────────────────────────────────────────┐
│  🚚 Shipping Method                    │
│  ○ Express (2-3 days)    ₹299          │
│  ○ Standard (5-7 days)   ₹99  ← SELECTED│
│  ○ Free > ₹999           Not eligible  │
│  [Continue]                            │
└────────────────────────────────────────┘

STEP 3: PAYMENT (Dynamic per region)
┌────────────────────────────────────────┐
│  💳 Payment                            │
│  [Stripe Elements / Razorpay Checkout] │
│  [Saved Cards] [UPI] [NetBanking]      │
│  [COD Available] → Show COD badge      │
│  [Continue]                            │
└────────────────────────────────────────┘

STEP 4: REVIEW
┌────────────────────────────────────────┐
│  ✅ Order Summary                      │
│  Items, Shipping, Tax, Total           │
│  [Place Order] → Loading → Confirm     │
└────────────────────────────────────────┘
```

### 3.7 Vendor Dashboard Layout

```
┌─────────────────────────────────────────────────────────────┐
│  SIDEBAR NAV                   │   MAIN CONTENT             │
│  ┌──────────────────────────┐  │  ┌──────────────────────┐  │
│  │ [Logo]  Vendor Name      │  │  │  PAGE TITLE          │  │
│  ├──────────────────────────┤  │  │  [Actions]           │  │
│  │ 📊 Dashboard             │  │  ├──────────────────────┤  │
│  │ 📦 Products              │  │  │  CONTENT AREA        │  │
│  │ 📋 Orders                │  │  │  (Tables, Forms,     │  │
│  │ 💰 Payouts               │  │  │   Charts, Cards)     │  │
│  │ 📈 Analytics             │  │  │                      │  │
│  │ ⚙️ Settings              │  │  │                      │  │
│  └──────────────────────────┘  │  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

**Vendor Product Creator (7-Step Wizard):**
```
Progress: [Category] → [Basics] → [Variants] → [Images] → [Pricing] → [Compliance] → [Review]
```

### 3.8 Admin Dashboard Layout

```
┌─────────────────────────────────────────────────────────────┐
│  TOP BAR: [Logo] [Search] [Notifications] [Profile]         │
├──────────────┬──────────────────────────────────────────────┤
│  SIDE NAV    │  CONTENT                                     │
│  📊 Overview │  KPI Cards (Revenue, Orders, Vendors, AOV)   │
│  📦 Orders   │  Charts (Revenue trend, Geo map, Funnel)     │
│  👥 Vendors  │  Recent Activity Feed                        │
│  💰 Payouts  │                                              │
│  📄 Content  │  TABLE VIEWS: Sortable, Filterable,          │
│  📈 Reports  │  Bulk Actions, Export CSV                    │
│  ⚙️ Settings │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

---

## 4. Component Library (Storybook)

### 4.1 Core Components (Phase 1)

| Component | Variants | States | Notes |
|-----------|----------|--------|-------|
| **Button** | Primary, Secondary, Outline, Ghost, Danger | Default, Hover, Active, Disabled, Loading | Full width option |
| **Input** | Text, Email, Tel, Number, Password, Search | Default, Focus, Error, Disabled, Success | Label, Helper, Icon |
| **Select** | Single, Multi, Searchable | Default, Open, Focus, Error | Virtualized options |
| **Checkbox/Radio** | Single, Group | Default, Checked, Indeterminate, Disabled | Custom styled |
| **Toggle/Switch** | Boolean | On, Off, Disabled | — |
| **Card** | Product, Content, Stats, Artisan | Default, Hover, Loading | Consistent radius |
| **Modal** | Small, Medium, Large, Full | Open, Closing | Portal, trap focus |
| **Drawer** | Left, Right, Bottom | Open, Closing | Mobile-first |
| **Toast** | Success, Error, Warning, Info | Enter, Exit | Stack, auto-dismiss |
| **Tooltip** | Top, Bottom, Left, Right | Hover, Focus | Delay |
| **Avatar** | Image, Initials, Fallback | Sizes: xs-2xl | Group overlap |
| **Badge** | Default, Success, Warning, Error, Info | — | Dot, text, count |
| **Tag** | Removable, Clickable, Link | — | Category, filter |
| **Table** | Sortable, Selectable, Expandable | Loading, Empty, Error | Virtualized rows |
| **Pagination** | Numbers, Prev/Next, Page Size | — | ARIA labeled |
| **Tabs** | Horizontal, Vertical | Active, Disabled | Keyboard nav |
| **Accordion** | Single, Multiple | Open, Closed | Animated |
| **Breadcrumb** | Separators, Current | — | Truncate middle |
| **Progress** | Linear, Circular, Steps | Indeterminate | Accessible |
| **Skeleton** | Text, Card, Table, Image | Pulse, Wave | Match final layout |

### 4.2 Composite Components

| Component | Composition |
|-----------|-------------|
| **ProductCard** | Image, Badge, Artisan, Title, Rating, Price, Actions |
| **ProductGrid** | Responsive grid + empty state |
| **ShippingEstimator** | Pincode input → Rate cards → Select |
| **VariantSelector** | Swatches (color), Chips (size), Radio (material) |
| **OrderTimeline** | Steps: Placed → Confirmed → Shipped → Delivered |
| **PayoutCard** | Period, Amount, Status, Date, Download |
| **KYCUpload** | Drag-drop, Preview, Validate, Progress |
| **CurrencySwitcher** | Flag, Code, Symbol, Rate (auto-detect) |
| **LanguageSwitcher** | Flag, Native name, English name, RTL flag |
| **TrustBadges** | Row of: Authentic, Export Ready, Secure, Support |
| **ArtisanProfile** | Avatar, Name, Location, Craft, Stats, Shop Link |
| **ReviewCard** | Avatar, Name, Rating, Date, Text, Images, Verified |

---

## 5. Responsive Breakpoints

| Breakpoint | Width | Target | Layout Changes |
|------------|-------|--------|----------------|
| **Mobile** | 320-639px | Phone | Single column, drawer nav, stacked cards |
| **Tablet** | 640-1023px | Tablet | 2-col grid, sidebar collapsible |
| **Desktop** | 1024-1279px | Laptop | 3-4 col grid, sidebar always visible |
| **Wide** | 1280-1535px | Monitor | 4-5 col grid, max container 1280px |
| **Ultra** | 1536px+ | 4K | Max container 1440px, centered |

**Container Queries:** Used for component-level responsiveness (e.g., ProductCard in sidebar vs main)

---

## 6. Internationalization (i18n) UI

### 6.1 Language Support

| Language | Code | Direction | Font | Special |
|----------|------|-----------|------|---------|
| English | en | LTR | Inter | Default |
| Hindi | hi | LTR | Noto Sans Devanagari | Numbers: १२३ |
| Tamil | ta | LTR | Noto Sans Tamil | — |
| Telugu | te | LTR | Noto Sans Telugu | — |
| Kannada | kn | LTR | Noto Sans Kannada | — |
| Malayalam | ml | LTR | Noto Sans Malayalam | — |
| Bengali | bn | LTR | Noto Sans Bengali | — |
| Gujarati | gu | LTR | Noto Sans Gujarati | — |
| Marathi | mr | LTR | Noto Sans Devanagari | — |
| Punjabi | pa | LTR | Noto Sans Gurmukhi | — |
| German | de | LTR | Inter | — |
| French | fr | LTR | Inter | — |
| Spanish | es | LTR | Inter | — |
| Arabic | ar | **RTL** | Noto Sans Arabic | Mirror layout |
| Hebrew | he | **RTL** | Noto Sans Hebrew | Mirror layout |

### 6.2 RTL Implementation

- **CSS Logical Properties:** `margin-inline-start`, `padding-inline-end`, `border-inline-start`
- **Flex/Grid:** `direction: rtl` on `<html>` → auto-mirror
- **Icons:** Arrow icons flip (`chevron-right` → `chevron-left`)
- **Positioning:** `left`/`right` → `inset-inline-start`/`inset-inline-end`
- **Components:** All tested in RTL mode (Storybook RTL addon)

### 6.3 Currency Display

| Currency | Symbol | Position | Decimals | Example |
|----------|--------|----------|----------|---------|
| INR | ₹ | Prefix | 0 | ₹1,299 |
| USD | $ | Prefix | 2 | $45.00 |
| EUR | € | Prefix | 2 | €42,00 |
| GBP | £ | Prefix | 2 | £38.00 |
| AED | د.إ | Prefix | 2 | د.إ165.00 |
| JPY | ¥ | Prefix | 0 | ¥6,500 |

**Switcher:** Dropdown in header — flag + code + symbol + native name

---

## 7. Accessibility (WCAG 2.1 AA)

### 7.1 Checklist

| Requirement | Implementation |
|-------------|----------------|
| **Color Contrast** | 4.5:1 text, 3:1 UI elements (verified in Figma/Storybook) |
| **Focus Visible** | 3px outline + offset, brand color — never removed |
| **Keyboard Nav** | All interactive elements reachable, logical tab order |
| **Screen Readers** | Semantic HTML, ARIA labels, live regions for cart/toasts |
| **Alt Text** | All images — product: descriptive, decorative: empty |
| **Form Labels** | Explicit `<label for>`, error messages linked via `aria-describedby` |
| **Headings** | Single H1, logical hierarchy (H1→H2→H3) |
| **Landmarks** | `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>` |
| **Skip Links** | "Skip to main content" — first focusable element |
| **Motion** | `prefers-reduced-motion` respected — disable animations |
| **Touch Targets** | Minimum 44×44px (48×48px preferred) |
| **Text Scaling** | Works at 200% zoom, no horizontal scroll |

### 7.2 Testing

- **Automated:** axe-core in CI, Storybook a11y addon
- **Manual:** NVDA (Windows), VoiceOver (Mac/iOS), TalkBack (Android)
- **Zoom:** 200%, 400% browser zoom test

---

## 8. Mobile PWA Specifics

### 8.1 PWA Features

| Feature | Implementation |
|---------|----------------|
| **Manifest** | `manifest.json` — name, icons, theme_color, display: standalone |
| **Service Worker** | Workbox — precache static, runtime cache API/images, offline fallback |
| **Install Prompt** | Custom banner after 2+ visits, dismissible |
| **Offline Cart** | IndexedDB — sync on reconnect |
| **Push Notifications** | Order updates, shipping, payouts (opt-in) |
| **Background Sync** | Failed requests retry |
| **App Shortcuts** | "My Orders", "Cart", "Sell" in long-press menu |

### 8.2 Mobile-UX Patterns

| Pattern | Implementation |
|---------|----------------|
| **Bottom Nav** | 5 tabs: Home, Categories, Cart, Account, Sell (vendor) |
| **Pull to Refresh** | On PLP, Orders, Dashboard |
| **Swipe Actions** | Cart item: swipe left → delete, swipe right → save |
| **Bottom Sheets** | Filters, Sort, Share, Login modal |
| **Haptic Feedback** | Add to cart, payment success, pull-to-refresh |
| **Safe Areas** | `env(safe-area-inset-*)` for notches/home indicator |

---

## 9. Design Tokens (Figma → Code)

```json
{
  "color": {
    "primary": { "50": "#F0EBFA", "100": "#E1D6F5", "500": "#6B46C1", "600": "#5536B3", "700": "#442D8A", "900": "#2D1B6B" },
    "secondary": { "500": "#E8A838", "600": "#D4962E" },
    "accent": { "500": "#00A86B" },
    "semantic": { "error": "#C41E3A", "warning": "#F59E0B", "success": "#059669" }
  },
  "spacing": { "0": "0", "1": "4px", "2": "8px", "3": "12px", "4": "16px", "5": "20px", "6": "24px", "8": "32px", "10": "40px", "12": "48px", "16": "64px" },
  "radius": { "sm": "4px", "md": "8px", "lg": "12px", "xl": "16px", "full": "9999px" },
  "shadow": { "sm": "0 1px 2px rgba(0,0,0,0.05)", "md": "0 4px 6px rgba(0,0,0,0.07)", "lg": "0 10px 15px rgba(0,0,0,0.1)", "brand": "0 0 0 3px rgba(107, 70, 193, 0.4)" },
  "typography": { "fontFamilies": { "display": "Plus Jakarta Sans", "body": "Inter", "mono": "JetBrains Mono" }, "fontSizes": { "xs": "12px", "sm": "14px", "base": "16px", "lg": "18px", "xl": "20px", "2xl": "24px", "3xl": "30px", "4xl": "36px", "5xl": "48px" }, "fontWeights": { "normal": 400, "medium": 500, "semibold": 600, "bold": 700 }, "lineHeights": { "tight": 1.1, "snug": 1.375, "normal": 1.5, "relaxed": 1.625 } },
  "breakpoints": { "sm": "640px", "md": "768px", "lg": "1024px", "xl": "1280px", "2xl": "1536px" },
  "zIndex": { "dropdown": 100, "sticky": 200, "modal": 300, "toast": 400, "tooltip": 500 }
}
```

---

## 10. Handoff Checklist (Design → Dev)

| Item | Format | Location |
|------|--------|----------|
| **Design System** | Figma Library + Tokens JSON | Figma / `design-tokens.json` |
| **Component Library** | Storybook (React + TypeScript) | `storybook/` |
| **Page Prototypes** | Figma Links (Desktop + Mobile + RTL) | Figma |
| **User Flows** | FigJam / Miro | Linked in README |
| **Icon Set** | SVG Sprite + React Components | `packages/ui/icons/` |
| **Illustrations** | SVG (empty states, onboarding) | `packages/ui/illustrations/` |
| **Motion Specs** | Framer Motion variants | `packages/ui/motion.ts` |
| **Accessibility Notes** | Per component in Storybook | Storybook `parameters.a11y` |
| **RTL Test Cases** | Screenshots per breakpoint | Figma RTL frames |

---

## 11. Phase 1 vs Phase 2 Scope

### Phase 1 (Launch - Weeks 1-16)
- [ ] Design System (Colors, Type, Spacing, Core Components)
- [ ] Homepage, PLP, PDP, Cart, Checkout (Global + India)
- [ ] Vendor Onboarding (6 steps), Dashboard, Product Creator
- [ ] Admin: Orders, Vendors, Payouts, Basic Reports
- [ ] Mobile PWA (Manifest, SW, Offline Cart)
- [ ] i18n: EN + HI + RTL (Arabic)
- [ ] Accessibility Audit (AA)

### Phase 2 (Months 5-6)
- [ ] Advanced Admin: Content CMS, Analytics Dashboards
- [ ] Vendor: Bulk Import, Advanced Analytics, Promotions
- [ ] Buyer: Wishlist, Compare, Gift Cards, Subscriptions
- [ ] Regional Languages (TA, TE, KA, ML, BN, GU, MR, PA)
- [ ] Advanced Search (Visual, Voice)
- [ ] Design System v2 (Dark mode refinement, new components)

---

## 12. Tools & Workflow

| Tool | Purpose |
|------|---------|
| **Figma** | Design, Prototyping, Design System, Handoff |
| **FigJam** | User Flows, Wireframes, Collaboration |
| **Storybook** | Component Development, Testing, Documentation |
| **Chromatic** | Visual Regression Testing |
| **axe-core** | Automated Accessibility Testing |
| **Lighthouse CI** | Performance Budgets |
| **Zeplin/Figma Dev Mode** | Spec Inspection (spacing, colors, fonts) |
| **Notion** | Design Decisions Log, Component Status Tracker |

---

**Next Step:** After brand name selection, I'll create:
1. Brand-specific color palette & logo concepts
2. Figma file structure template
3. Component priority backlog for Sprint 0