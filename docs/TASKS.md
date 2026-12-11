# Atomic Implementation Checklist (`TASKS.md`)
## `rh-autocars-platform`

> **Agent Instruction:** Execute strictly **one ticket per turn**. After passing `npm run lint`, `npm test`, and `npm run build`, mark `[x]` on the completed task, STOP, and provide manual `git commit` & `git push` commands for the user.

---

### Phase 0 — Repository & Design System Foundation
- [x] **T01: Initialize Next.js App, Brand Palette & Theme Provider**
  - Configure Tailwind CSS with RH Autocars brand tokens (`#F59E0B` Amber Gold, `#09090B` Obsidian Black, `#FAFAFA` Light Mode) and `next-themes` (`defaultTheme="dark"`).
  - Install `shadcn/ui` base components (`button`, `card`, `badge`, `input`, `select`, `slider`, `dialog`, `tabs`, `table`, `toast`).
  - Place `public/images/logo-rh-autocars.webp` and build `<Navbar/>` with the dark contrast pill rule for Light Mode.
  - *Commit:* `feat(setup): configure nextjs app with rh autocars amber-obsidian theme`

### Phase 1 — Database Schema, Seeding & Public Car Catalog
- [x] **T02: Configure Prisma Schema, Supabase Connection & Seed Script**
  - Implement `prisma/schema.prisma` per `docs/DATABASE_SCHEMA.md` and run initial migration.
  - Create `prisma/seed.ts` with 4 sanitized demo users (`DIRECT`, `MASDUL`, `SALES01`, `SALES02`), 8 synthetic Solo premium cars (`AD 1001 XX`–`AD 1008 XX`), inspection reports, and 6 sample leads.
  - *Commit:* `feat(db): add prisma schema and synthetic solo dealership seed data`

- [x] **T03: Build Public Hero & Multi-Criteria Car Catalog (`/`)**
  - Create `/` Server Component fetching vehicles from PostgreSQL with URL query filtering (`q`, `brand`, `transmission`, `fuel`, `status`, `maxPrice`, `sort`).
  - Build `<CarCard/>` displaying cover image, `AVAILABLE`/`BOOKED`/`SOLD` status badge, year, mileage, transmission, cash price, and estimated starting monthly installment.
  - *Commit:* `feat(catalog): build public showroom homepage with multi-criteria filtering`

- [ ] **T04: Build Vehicle Detail Page & 6-Sector Inspection Card (`/cars/[slug]`)**
  - Create `/cars/[slug]` with interactive multi-photo gallery, complete specification grid, and `<InspectionCard/>` displaying the 6-sector SOP scores (`Mesin`, `Kaki-kaki`, `Eksterior`, `Interior`, `Bebas Banjir`, `Dokumen`) and `A+`/`A`/`B+` grade badge.
  - Implement dynamic `generateMetadata` for OpenGraph previews on WhatsApp and Facebook.
  - *Commit:* `feat(detail): add car detail page with 6-sector inspection card and og metadata`

### Phase 2 — Credit Simulator & Referral Attribution Engine
- [ ] **T05: Implement Credit & Financing Decision Helper (`src/lib/credit.ts`)**
  - Build pure calculation functions for DP (`15%–50%`), Tenor (`12–60` months), and `Konvensional` vs. `Syariah` flat-rate estimation.
  - Create `<CreditCalculator/>` interactive UI component on `/cars/[slug]` and write unit tests in `tests/credit.test.ts`.
  - *Commit:* `feat(credit): add interactive credit estimator component and unit tests`

- [ ] **T06: Build Referral Cookie Middleware & WhatsApp Lead Capture API**
  - Create `src/middleware.ts` to capture `?ref=<CODE>` into a 7-day `rh_ref_code` cookie.
  - Implement `POST /api/leads` to validate referral codes (falling back to `DIRECT`), persist buyer inquiry + simulation summary to PostgreSQL, and generate a formatted `[https://wa.me/](https://wa.me/)...` redirect URL.
  - Build `<WhatsappCtaModal/>` on `/cars/[slug]` and write unit tests in `tests/referral.test.ts`.
  - *Commit:* `feat(referral): implement ref cookie attribution and whatsapp lead logging`

### Phase 3 — Authentication, Admin Inventory & Sales Toolkit
- [ ] **T07: Implement JWT Cookie Auth & Role-Based Dashboard Layout (`/login`, `/dashboard`)**
  - Build `/login`, `POST /api/auth/login`, `POST /api/auth/logout`, and middleware protection for `/dashboard/*`.
  - Create `/dashboard/layout.tsx` responsive sidebar showing role-appropriate navigation (`ADMIN` vs. `SALES`).
  - *Commit:* `feat(auth): add role-based jwt session authentication and dashboard shell`

- [ ] **T08: Build Dashboard KPI Overview & Referral Leaderboard (`/dashboard`)**
  - Display real-time counts (`Available Cars`, `Booked Cars`, `Total Leads`, `Converted Sold`) and a ranked Sales Referral Leaderboard table.
  - *Commit:* `feat(dashboard): add showroom kpi metrics and sales referral leaderboard`

- [ ] **T09: Build Admin Vehicle CRUD, Inspection Editor & Supabase Storage Upload (`/dashboard/cars`)**
  - Implement `/api/upload` to upload vehicle photos to Supabase Storage (`car-images` bucket).
  - Build create/edit forms for vehicle specs, multi-photo manager, 6-sector inspection scores, and 1-click status switcher (`AVAILABLE` / `BOOKED` / `SOLD`) restricted to `ROLE: ADMIN`.
  - *Commit:* `feat(admin-cars): add vehicle crud, inspection form, and supabase storage upload`

- [ ] **T10: Build Lead Pipeline Management Board (`/dashboard/leads`)**
  - Display leads filtered by role (Admin sees all; Sales sees own `referralCode` leads).
  - Allow updating lead stage (`NEW` → `CONTACTED` → `SURVEY` → `BOOKED` → `SOLD` / `LOST`) and follow-up notes.
  - *Commit:* `feat(leads): add role-scoped lead pipeline management and stage updates`

- [ ] **T11: Build Sales & Promotor Toolkit (`/dashboard/toolkit`)**
  - Implement Personal Referral Link Generator (`?ref=<USER_CODE>`), 1-Click Facebook Marketplace & TikTok Caption Generator (`src/lib/captions.ts`), Client-Side HTML5 Canvas Auto-Watermark Studio (`<WatermarkStudio/>`), and Sales Playbook FAQ accordion.
  - *Commit:* `feat(toolkit): add referral link generator, social copy builder, and canvas watermark tool`

### Phase 4 — QA Verification, Polish & Portfolio Documentation
- [ ] **T12: Final End-to-End QA, Mobile Responsiveness Polish & `README.md`**
  - Verify Dark/Light mode contrast across all pages, confirm zero real showroom data exists in codebase, and write a comprehensive `README.md` with setup instructions, architecture overview, and demo credentials for recruiters.
  - *Commit:* `docs(readme): finalize v1 mvp documentation and responsive ui polish`