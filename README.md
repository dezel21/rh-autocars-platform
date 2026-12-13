# RH Autocars Solo — Digital Showroom, Financing Estimator & Sales Attribution Platform

A full-stack automotive dealership web platform built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS v4**, **Prisma ORM**, and **Supabase (PostgreSQL + Storage)**. Designed around real-world used car showroom workflows in Solo / Karanganyar, Indonesia — unifying a public ready-stock vehicle catalog, transparent condition verification, interactive Konvensional vs. Syariah credit simulation, deterministic sales referral attribution (`?ref=`), lead pipeline tracking, and a field sales promotion toolkit.

---

## Business Problems Solved

Used car dealerships marketing primarily through Facebook Marketplace, TikTok, Instagram, and WhatsApp typically encounter four operational bottlenecks:

1. **Inventory Status Desynchronization:** Manual stock updates in group chats cause promoters to advertise units that are already booked or sold.
2. **Lost Sales & Promoter Attribution:** Traffic driven by freelance promoters or sales staff from social media loses attribution when buyers click a generic WhatsApp number.
3. **Repetitive Credit Inquiries:** Prospective buyers repeatedly ask for Down Payment (DP) and 1–5 year monthly installment estimates before deciding to visit the showroom.
4. **Manual Content & Photo Preparation:** Promoters spend repetitive effort formatting vehicle specs into platform captions and stamping showroom logos onto raw car photos.

---

## Key Features

### Public Digital Showroom (`/`, `/cars/[slug]`)
- **Ready-Stock Multi-Criteria Catalog (`/`):** Server-rendered inventory strictly displaying `AVAILABLE` units with shareable URL filters (`q`, `brand`, `transmission`, `fuelType`, manual `minPrice` / `maxPrice` inputs + quick price presets, and sorting by newest, price, or mileage).
- **Delivery Proof Log (`/#arsip-terjual`):** Dedicated section showcasing `SOLD` handover records with clickable links to each archived unit specification page.
- **Showroom Profile & Embedded Map (`/#lokasi`):** Operational details for Solo / Colomadu showroom paired with an embedded Google Maps view and direct navigation button.
- **Vehicle Detail & Qualitative Condition Card (`/cars/[slug]`):** Interactive multi-photo gallery, 9-point specification grid (`tabular-nums`), dynamic OpenGraph `generateMetadata` for rich WhatsApp/Facebook previews, and a buyer-friendly **Kelayakan & Kondisi Unit** verification card (Engine & Transmission, Undercarriage, Accident-Free Structure, Flood-Free Interior, Document Completeness, and Condition Notes).
- **Interactive Credit & Financing Estimator:** Flat-rate ADDM calculator supporting **Konvensional** vs. **Syariah** schemes, `15%–50%` DP slider + presets, `12–60` month tenors, contextual financing guidance, and live summary sync to WhatsApp inquiries.
- **Last-Touch Referral Attribution & WhatsApp Lead Capture:** Next.js Middleware captures `?ref=<CODE>` into a 7-day `rh_ref_code` cookie (supporting `?ref=DIRECT` / `?ref=CLEAR` reset), records inquiries via `POST /api/leads` with automatic fallback to `DIRECT`, and opens a pre-formatted `https://wa.me/...` message containing vehicle details, active credit simulation, and `[Ref: <CODE>]`.
- **Zero-Shift Dark & Light Themes:** Obsidian Carbon + Amber Gold (Dark Mode default) and Monochrome White/Gray + Amber Gold (Light Mode) with a fixed-dimension logo emblem pill and full-page blurred logo backdrop.

### Role-Based Operations & Sales Portal (`/login`, `/dashboard`)
- **JWT HTTP-Only Session Auth & RBAC:** Custom `jose` HS256 JWT authentication stored in `rh_session` HTTP-only cookies with Middleware + server-side guards enforcing `ADMIN` vs. `SALES` permissions.
- **Dashboard KPI Overview & Sales Referral Leaderboard (`/dashboard`):** Role-scoped KPI cards, ranked active staff referral leaderboard with conversion percentages, and 5 most recently updated leads with `WIB` timestamps.
- **Admin Vehicle CRUD & 16:10 Image Cropper (`/dashboard/cars`):** `ADMIN`-only inventory table with **1-Click Status Switcher** (`AVAILABLE` / `BOOKED` / `SOLD`), multi-photo manager (up to 20 photos per unit), interactive **16:10 HTML5 Canvas Crop Modal** (drag-to-pan + zoom), optional **4-corner Auto-Watermark** before upload, direct **Supabase Storage (`car-images`)** upload (`POST /api/upload`), and qualitative condition editor.
- **Role-Scoped Lead Pipeline Board (`/dashboard/leads`):** Stage filter tabs (`NEW` → `CONTACTED` → `SURVEY` → `BOOKED` → `SOLD` / `LOST`), inline stage updater, follow-up notes modal, and strict ownership validation (`PATCH /api/leads/[id]`) preventing `SALES` users from modifying another salesperson's leads.
- **Sales & Promotor Toolkit (`/dashboard/toolkit`):**
  - Personal referral URL generator (`?ref=<USER_CODE>`) and dynamic caption builder (**Facebook Marketplace**, **TikTok**, and editable **Deskripsi Lengkap**) pulling live unit descriptions and condition notes.
  - **Client-Side Auto-Watermark Studio:** Zero-server HTML5 `<canvas>` processor supporting multi-file upload, live **4-corner** badge positioning (`Kanan Bawah`, `Kiri Bawah`, `Kanan Atas`, `Kiri Atas`), and export in **JPG (default)**, **PNG**, or **WEBP**.
  - **Field Sales Playbook:** 2-column reference with the **10-Angle Standard Photo Checklist** on the left and 1-click copyable **WhatsApp Reply Scripts** on the right.

---

## System Architecture & Tech Stack

```text
+-------------------------------------------------------------------+
|                        CLIENT (Mobile / Desktop)                  |
|  - Public Showroom, 16:10 Gallery & Interactive Credit Estimator  |
|  - Referral Cookie Attribution (?ref= -> rh_ref_code, 7-day TTL)  |
|  - Client-Side HTML5 Canvas 16:10 Cropper & Auto-Watermark Studio |
+---------------------------------+---------------------------------+
                                  | HTTPS (Server Actions / REST)
                                  v
+-------------------------------------------------------------------+
|                   NEXT.JS 15 APP ROUTER (Vercel)                  |
|  +---------------------------+  +------------------------------+  |
|  |   Edge Middleware         |  |   API Routes & Server Actions|  |
|  | - ?ref= cookie capture    |  | - /api/auth/login & logout   |  |
|  | - ?ref=DIRECT/CLEAR reset |  | - POST /api/leads            |  |
|  | - JWT guard /dashboard/*  |  | - PATCH /api/leads/[id]      |  |
|  +---------------------------+  | - POST /api/upload (ADMIN)   |  |
|                                 | - Admin Car CRUD Actions     |  |
|                                 +------------------------------+  |
+-----------------+-------------------------------+-----------------+
                  | Prisma ORM                    | Supabase JS SDK
                  v                               v
+---------------------------------+ +-------------------------------+
|     SUPABASE POSTGRESQL         | |      SUPABASE STORAGE         |
|  - User, Car, CarImage          | |  - Public bucket: car-images  |
|  - InspectionReport, Lead       | |  - Path: cars/<ts>-<name>     |
|  - FinancingConfig              | +-------------------------------+
+---------------------------------+
```

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 15 (App Router, React 19, TypeScript `strict: true`) |
| Styling & UI | Tailwind CSS v4, `shadcn/ui`, `lucide-react`, `next-themes`, `sonner` |
| Database & ORM | PostgreSQL (Supabase) + Prisma ORM v6 |
| Object Storage | Supabase Storage (`car-images` public bucket) |
| Validation & Auth | `zod`, `jose` (HS256 JWT in HTTP-only cookies), `bcryptjs` |
| Testing | Vitest (`tests/credit.test.ts`, `tests/referral.test.ts`) |

### Directory Structure

```text
rh-autocars-platform/
├── prisma/
│   ├── schema.prisma             # PostgreSQL models & enums
│   ├── migrations/               # Prisma SQL migration history
│   └── seed.ts                   # Idempotent synthetic Solo dealership seed
├── public/
│   └── images/
│       ├── logo-rh-new.png       # Official transparent RH Autocars emblem
│       └── cars/                 # Local SVG vehicle placeholders for seed data
├── docs/
│   ├── PRD.md                    # Product Requirements Document
│   ├── ARCHITECTURE.md           # System Architecture Document
│   ├── DATABASE_SCHEMA.md        # Entity-Relationship & Prisma specification
│   └── TASKS.md                  # Atomic implementation checklist (T01–T12)
├── src/
│   ├── app/
│   │   ├── (public)/             # Public showroom layout, catalog (/), detail (/cars/[slug])
│   │   ├── login/                # Staff login portal with 1-click demo autofill
│   │   ├── dashboard/            # Role-based dashboard, cars CRUD, leads, toolkit
│   │   └── api/                  # auth/login, auth/logout, leads, leads/[id], upload
│   ├── components/               # Modular UI components, cropper, watermark studio
│   ├── lib/                      # auth, session, prisma, storage, credit, referral, captions, watermark
│   └── middleware.ts             # Referral ?ref= capture/reset + /dashboard/* JWT guard
└── tests/
    ├── credit.test.ts            # Unit tests for ADDM flat-rate credit formulas
    └── referral.test.ts          # Unit tests for attribution normalization & WA URL builder
```

---

## Local Development Setup

### Prerequisites
- Node.js `20+` (tested on `v22.19`) and `npm`
- A Supabase project with PostgreSQL enabled and a public Storage bucket named `car-images`

### Installation Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Supabase database URLs, Storage keys, and a random 32+ character `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```

3. **Run database migrations & seed synthetic demo data:**
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

5. **Run verification gates (lint, unit tests, production build):**
   ```bash
   npm run lint
   npm test
   npm run build
   ```

---

## Demo Portfolio Accounts

After running `npx prisma db seed`, you can explore both staff roles at `/login` (with 1-click autofill buttons provided on the login screen):

| Role | Email | Password | Referral Code | Access Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Admin Showroom** | `admin@rhautocars.demo` | `DemoRH2026!` | `DIRECT` | Full inventory CRUD, 1-click status toggle, Supabase uploads, all leads & leaderboard |
| **Sales / Promotor** | `masdul@rhautocars.demo` | `DemoRH2026!` | `MASDUL` | Personal referral links, caption & watermark toolkit, leads attributed to `MASDUL` |
| **Sales / Promotor** | `sales01@rhautocars.demo` | `DemoRH2026!` | `SALES01` | Personal toolkit & leads attributed to `SALES01` |
| **Sales / Promotor** | `sales02@rhautocars.demo` | `DemoRH2026!` | `SALES02` | Personal toolkit & leads attributed to `SALES02` |

**Quick Referral Attribution Test Tips:**
- Visit `/cars/toyota-innova-reborn-2-4-v-diesel-2022?ref=MASDUL` to set the 7-day `rh_ref_code=MASDUL` cookie.
- Visit `/?ref=DIRECT` or `/?ref=CLEAR` at any time to clear the referral cookie and return to `Showroom Direct`.

---

## Data Privacy & Synthetic Data Notice

This repository and its live deployment are public portfolio artifacts. **Zero real showroom operational records are stored or exposed in this codebase:**
- All seeded vehicles use synthetic license plates formatted `AD 1001 XX` through `AD 1010 XX` and market-average list prices.
- All WhatsApp inquiry redirects use the dummy placeholder number `6281200000000`.
- All seeded staff accounts and historical lead entries use fictional demo identities.

---

## Screenshots (Post-Deployment Placeholders)

> Screenshots will be added to `docs/screenshots/` after production deployment on Vercel.

| View | Preview Path |
| :--- | :--- |
| Public Ready-Stock Catalog (Dark & Light Mode) | `docs/screenshots/01-public-catalog.png` |
| Vehicle Detail, Condition Card & Credit Estimator | `docs/screenshots/02-car-detail-credit.png` |
| Dashboard KPI Overview & Referral Leaderboard | `docs/screenshots/03-dashboard-overview.png` |
| Admin Inventory CRUD & 16:10 Image Cropper | `docs/screenshots/04-admin-cars-cropper.png` |
| Role-Scoped Lead Pipeline Board | `docs/screenshots/05-leads-pipeline.png` |
| Sales Promotor Toolkit & Auto-Watermark Studio | `docs/screenshots/06-sales-toolkit-watermark.png` |

---

## Author

Built by **Dzulhas Syahara Muthahari (`dezel21`)** — Portfolio Project for **RH Autocars Solo**.
