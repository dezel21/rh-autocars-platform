# System Architecture Document
## `rh-autocars-platform`

## 1. High-Level Architecture
`rh-autocars-platform` is built as a full-stack monolith using **Next.js App Router** deployed on **Vercel**, backed by **Supabase** for relational data (PostgreSQL via Prisma) and object storage (Supabase Storage).

```text
+-------------------------------------------------------------------+
|                        CLIENT (Mobile / Desktop)                  |
|  - Public Catalog & Detail UI (SSR + Client Interactive Sliders)  |
|  - Referral Cookie Handler (?ref= -> rh_ref_code, 7-day TTL)      |
|  - HTML5 Canvas Auto-Watermark Studio (Zero-server image stamp)   |
+---------------------------------+---------------------------------+
                                  | HTTPS (Server Actions / REST)
                                  v
+-------------------------------------------------------------------+
|                   NEXT.JS APP ROUTER (Vercel)                     |
|  +---------------------------+  +------------------------------+  |
|  |   Middleware Layer        |  |   Server Actions & API       |  |
|  | - Capture ?ref= param     |  | - POST /api/leads            |  |
|  | - Verify JWT session on   |  | - /api/auth/login & logout   |  |
|  |   /dashboard/* routes     |  | - Car CRUD & Lead mutations  |  |
|  +---------------------------+  +------------------------------+  |
+-----------------+-------------------------------+-----------------+
                  | Prisma ORM                    | Supabase JS SDK
                  v                               v
+---------------------------------+ +-------------------------------+
|     SUPABASE POSTGRESQL         | |      SUPABASE STORAGE         |
|  - users (ADMIN / SALES)        | |  - Public bucket: car-images  |
|  - cars & car_images            | |  - Organized by /cars/<slug>/ |
|  - inspection_reports           | +-------------------------------+
|  - leads & financing_configs    |
+---------------------------------+
```

## 2. Directory Structure

```text
rh-autocars-platform/
├── AGENTS.md                     # AI coding rules, UI tokens & manual git push rule
├── .env.example                  # Template for environment variables
├── next.config.ts                # Remote image patterns for Supabase Storage
├── prisma/
│   ├── schema.prisma             # Database models & enums
│   └── seed.ts                   # Synthetic Solo dealership dataset (8 cars, 4 users)
├── public/
│   └── images/
│       └── logo-rh-autocars.webp # Official Amber/Black/White RH Autocars logo
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   └── TASKS.md
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── layout.tsx        # Public navbar (with Light/Dark toggle) & footer
│   │   │   ├── page.tsx          # Hero + Filterable Car Catalog
│   │   │   └── cars/
│   │   │       └── [slug]/
│   │   │           └── page.tsx  # Car Detail, Inspection Card, Credit Calc & WA CTA
│   │   ├── login/
│   │   │   └── page.tsx          # Admin & Sales login form
│   │   ├── dashboard/
│   │   │   ├── layout.tsx        # Sidebar navigation & role badge
│   │   │   ├── page.tsx          # KPI cards & Sales Referral Leaderboard
│   │   │   ├── cars/
│   │   │   │   ├── page.tsx      # Inventory management table + quick status toggle
│   │   │   │   ├── new/page.tsx  # Create car + upload photos + inspection form
│   │   │   │   └── [id]/edit/page.tsx
│   │   │   ├── leads/
│   │   │   │   └── page.tsx      # Lead pipeline & status progression updater
│   │   │   └── toolkit/
│   │   │       └── page.tsx      # Ref Link Gen, Caption Gen, Watermark & Playbook
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── login/route.ts
│   │       │   └── logout/route.ts
│   │       ├── leads/route.ts    # Public endpoint to record WA referral inquiry
│   │       └── upload/route.ts   # Authenticated Supabase Storage image uploader
│   ├── components/
│   │   ├── ui/                   # shadcn/ui primitives
│   │   ├── theme-provider.tsx    # next-themes wrapper (defaultTheme="dark")
│   │   ├── navbar.tsx            # Responsive header with logo contrast badge
│   │   ├── car-card.tsx          # Catalog grid card with status & DP preview
│   │   ├── car-filters.tsx       # URL-synced search & filter controls
│   │   ├── inspection-card.tsx   # 6-sector SOP inspection visualizer
│   │   ├── credit-calculator.tsx # Interactive DP & Tenor estimator
│   │   ├── whatsapp-cta-modal.tsx# Logs lead via /api/leads then opens wa.me
│   │   └── watermark-studio.tsx  # Client-side HTML5 Canvas logo stamper
│   ├── lib/
│   │   ├── prisma.ts             # Singleton PrismaClient
│   │   ├── supabase.ts           # Supabase client for Storage operations
│   │   ├── auth.ts               # JWT sign/verify & session helpers
│   │   ├── credit.ts             # Pure functions for installment math
│   │   ├── referral.ts           # Cookie parsing & sales code validation
│   │   ├── captions.ts           # FB Marketplace & TikTok caption builders
│   │   └── utils.ts              # IDR currency formatter & slug generator
│   └── middleware.ts             # Captures ?ref= cookie + protects /dashboard/*
└── tests/
    ├── credit.test.ts            # Unit tests for installment calculations
    └── referral.test.ts          # Unit tests for attribution & WA URL builder
```

## 3. Core Technical Flows

### 3.1 Referral Attribution & WhatsApp Redirect Flow
1. User clicks a shared link: `[https://rh-autocars.vercel.app/cars/toyota-innova-reborn-v-2022?ref=MASDUL](https://rh-autocars.vercel.app/cars/toyota-innova-reborn-v-2022?ref=MASDUL)`.
2. `src/middleware.ts` inspects `request.nextUrl.searchParams.get("ref")`. If present and alphanumeric, it sets cookie `rh_ref_code=MASDUL` (`maxAge: 60 * 60 * 24 * 7`, `path: "/"`).
3. On `/cars/[slug]`, the client reads `rh_ref_code` (or defaults to `DIRECT`).
4. When the buyer clicks **"Tanya Unit via WhatsApp"**, the UI sends `POST /api/leads` with `{ carId, salesCode, buyerName?, sourceChannel, simulationSummary? }`.
5. The API validates `salesCode` against active `User.referralCode` records (falling back to `DIRECT`), inserts a `Lead` row with stage `NEW`, and returns `{ leadId, whatsappUrl }`.
6. Browser redirects to `whatsappUrl` (`[https://wa.me/6281200000000?text=](https://wa.me/6281200000000?text=)...`) with a structured message containing the car name, plate code, optional credit simulation, and `[Ref: MASDUL]`.

### 3.2 Credit Estimation Math (`src/lib/credit.ts`)
- **Inputs:** `carPrice` (IDR), `dpPercent` (15–50), `tenorMonths` (12, 24, 36, 48, 60), `scheme` (`KONVENSIONAL` | `SYARIAH`).
- **Formula (Flat-Rate Estimation):**
  - `pureDp = Math.round(carPrice * (dpPercent / 100))`
  - `principal = carPrice - pureDp`
  - `annualRate = scheme === 'SYARIAH' ? 0.082 : 0.078` (configurable via `FinancingConfig`)
  - `totalInterest = Math.round(principal * annualRate * (tenorMonths / 12))`
  - `monthlyInstallment = Math.round((principal + totalInterest) / tenorMonths)`
  - `adminAndInsuranceBuffer = Math.round(carPrice * 0.035)`
  - `estimatedTotalDp = pureDp + adminAndInsuranceBuffer + monthlyInstallment` (ADDM — Angsuran Dibayar Di Muka).

### 3.3 Supabase Storage Image Pipeline
- Admin uploads image files (`image/jpeg`, `image/png`, `image/webp`, max 5 MB per file) through `/api/upload`.
- Server validates the JWT session (`role === 'ADMIN'`), generates a unique path `cars/<timestamp>-<sanitized-filename>`, uploads to the public `car-images` bucket via Supabase Service Role key, and returns the public CDN URL to be stored in `CarImage`.