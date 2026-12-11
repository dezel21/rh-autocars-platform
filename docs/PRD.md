# Product Requirements Document (PRD)
## RH Autocars Solo — Digital Showroom, Referral Attribution & Sales Toolkit

- **Version:** 1.0 (MVP)
- **Status:** Approved for Development
- **Author:** Dzulhas Syahara Muthahari
- **Target Deployment:** Vercel + Supabase (PostgreSQL & Storage)

---

## 1. Background & Problem Statement
Used car dealerships operating through social channels (Facebook Marketplace, TikTok, Instagram, and WhatsApp) face four recurring operational bottlenecks identified during business process analysis and field sales experience:

1. **Inventory & Status Desynchronization:** Salespeople and freelance promoters frequently share outdated unit availability because stock status (`Available`, `Booked`, `Sold`) is coordinated manually via group chats, leading to missed buyer inquiries.
2. **Broken Sales & Promoter Attribution:** External promoters drive traffic from TikTok and Facebook Marketplace, yet when buyers click a generic showroom WhatsApp link, the referral source is lost—causing disputes over commission attribution.
3. **Repetitive Financing Inquiries:** Prospective buyers repeatedly ask for Down Payment (DP) and monthly installment estimates across 1–5 year tenors before scheduling an on-site inspection.
4. **Trust Gap & Manual Content Preparation:** Used car buyers hesitate due to uncertainty over accident/flood history, while promoters spend repetitive effort formatting listing descriptions and watermarking photos manually.

## 2. Product Objectives
Build a centralized, mobile-first web application that unifies:
- **Public Digital Showroom:** Real-time searchable inventory with transparent 6-sector vehicle inspection summaries and an interactive credit estimator.
- **Deterministic Referral Engine:** Cookie-backed `?ref=` parameter capture that records every WhatsApp lead inquiry in PostgreSQL before redirecting to a pre-filled WhatsApp chat.
- **Operational & Promoter Portal:** Role-based dashboard for Admins (inventory, inspection records, lead pipeline) and Sales/Promoters (personal referral links, 1-click FB/TikTok caption generator, and client-side logo watermarking).

## 3. User Personas & Roles

| Role | Access Level | Primary Goals |
| :--- | :--- | :--- |
| **Public Buyer** | Unauthenticated (`/`, `/cars/[slug]`) | Browse available cars, filter by budget/specs, inspect vehicle condition scores, simulate monthly installments, and contact showroom via WhatsApp. |
| **Sales / Promotor** | Authenticated (`ROLE: SALES`) | Generate personal `?ref=` links per car, copy ready-to-post FB Marketplace & TikTok captions, watermark car photos with the RH Autocars logo, and track personal leads. |
| **Showroom Admin** | Authenticated (`ROLE: ADMIN`) | Manage vehicle CRUD, upload photos to Supabase Storage, fill out 6-sector inspection checklists, update vehicle status (`AVAILABLE`/`BOOKED`/`SOLD`), and manage all leads & referral leaderboards. |

## 4. Functional Requirements (MVP Scope)

### FR-1: Public Vehicle Catalog & Multi-Criteria Filter (`/`)
- Display hero section featuring RH Autocars Solo branding ("Specialist Premium Cars Dealership") and quick search bar.
- Filter vehicles by:
  - Keyword (brand, model, variant, year)
  - Brand (Toyota, Honda, Mitsubishi, Hyundai, etc.)
  - Transmission (`AUTOMATIC`, `MANUAL`)
  - Fuel Type (`PETROL`, `DIESEL`, `HYBRID`)
  - Status (`AVAILABLE`, `BOOKED`, `SOLD` — default view prioritizes `AVAILABLE` and `BOOKED`, with `SOLD` clearly badged)
  - Price Range (Min / Max IDR)
- Sort options: Newest Listed, Lowest Price, Highest Price, Lowest Mileage.

### FR-2: Vehicle Detail Page & 6-Sector Inspection Card (`/cars/[slug]`)
- Interactive multi-image gallery with thumbnail switcher.
- Core specs grid: Year, Mileage (km), Transmission, Fuel Type, Engine Capacity (cc), Color, Tax Expiry (`Pajak Hidup/Mati`), and Location (Solo).
- **6-Sector Inspection Summary Card (adapted from Showroom Inspection SOP):**
  1. Mesin & Transmisi (*Engine & Transmission*)
  2. Kaki-Kaki & Suspensi (*Undercarriage & Suspension*)
  3. Eksterior & Struktur (*Accident-Free Check*)
  4. Interior & Kelistrikan (*Interior & Electronics*)
  5. Riwayat Bebas Banjir (*Flood-Free Verification*)
  6. Kelengkapan Dokumen (*STNK, BPKB, Faktur, Kunci Cadangan*)
  - Displays overall condition grade (`A+`, `A`, `B+`), inspector notes, and verification badge.
- Dynamic OpenGraph metadata (`og:title`, `og:description`, `og:image`) so shared links render rich previews on WhatsApp and Facebook.

### FR-3: Interactive Credit & Financing Decision Helper
- Embedded directly on `/cars/[slug]`.
- Inputs:
  - Down Payment (DP) percentage slider (`15%` to `50%`) or nominal IDR input.
  - Tenor selector (`12`, `24`, `36`, `48`, `60` months).
  - Financing Preference Toggle (`Konvensional` vs. `Syariah` flat-rate estimation).
- Outputs:
  - Estimated Total DP (including admin/insurance buffer), Principal Loan Amount, and Estimated Monthly Installment.
  - Financing suitability note (e.g., recommending 36–48 months for balanced cash flow) + clear disclaimer that figures are non-binding estimates subject to leasing survey.

### FR-4: Referral Attribution Engine & WhatsApp Lead Capture
- **URL Capture:** Whenever a visitor opens any route with `?ref=<CODE>` (e.g., `/cars/innova-reborn-v-diesel-2022?ref=MASDUL`), store `<CODE>` in an HTTP cookie `rh_ref_code` valid for **7 days** (*last-touch attribution*).
- **Fallback Attribution:** If no valid `rh_ref_code` cookie exists or the code is invalid, attribute the session to `DIRECT`.
- **WhatsApp Inquiry Action:**
  - Clicking **"Tanya Unit via WhatsApp"** (or **"Ajukan Simulasi Kredit via WA"**) prompts for optional buyer name/city (or quick 1-click proceed), calls `POST /api/leads` to persist the lead (`carId`, `salesCode`, `sourceChannel`, `selectedTenor`, `estimatedDp`), and opens `[https://wa.me/](https://wa.me/)<SHOWROOM_WA>?text=<ENCODED_MESSAGE>` containing the unit title, price, and `[Ref: <SALES_CODE>]`.

### FR-5: Admin Inventory & Lead Pipeline Dashboard (`/dashboard`)
- **KPI Overview:** Total Available Stock, Total Booked Units, Total Leads (7-day & 30-day), and Sales Referral Leaderboard.
- **Vehicle CRUD (`/dashboard/cars`):**
  - Create, edit, and delete vehicle listings.
  - Upload multiple photos directly to Supabase Storage (`car-images` bucket) and set primary cover image.
  - Quick one-click status toggle (`AVAILABLE` ↔ `BOOKED` ↔ `SOLD`).
  - Fill/update the 6-sector inspection scores and inspector notes.
- **Lead Pipeline (`/dashboard/leads`):**
  - Admins view all leads across all sales; Sales users view only leads attributed to their own `referralCode`.
  - Update lead progression stage: `NEW` → `CONTACTED` → `SURVEY` → `BOOKED` → `SOLD` / `LOST`, with follow-up notes.

### FR-6: Sales & Promotor Toolkit (`/dashboard/toolkit`)
- **Personal Referral Link Generator:** Select any active vehicle and copy the personalized URL (`https://<domain>/cars/<slug>?ref=<USER_REF_CODE>`).
- **1-Click Social Caption Generator:** Automatically populates vehicle specs, inspection highlights, DP estimate, and personal referral link into two ready-to-copy templates:
  1. *Facebook Marketplace Format* (structured bullet specs + persuasive CTA)
  2. *TikTok Photo Mode / Caption Format* (short hook + hashtags `#mobilbekassolo #rhautocars`)
- **Auto-Watermark Studio (Client-Side HTML5 Canvas):** Upload raw car photos, stamp a semi-transparent dark badge containing the RH Autocars logo + `"RH AUTOCARS SOLO"` at the bottom-right corner, and download the watermarked image locally without extra server load.
- **Sales Playbook Quick Reference:** Standard 10-angle photo checklist and objection-handling scripts for common buyer questions (leasing rejection, trade-in, tax renewal).

## 5. Non-Functional Requirements
- **Performance:** Public catalog LCP < 2.5s; images served via Next.js `<Image>` with Supabase remote pattern configured.
- **Security:** Password hashing with `bcryptjs`; role checks enforced on both Next.js Middleware and Server Actions/API endpoints; Zod validation on all mutations.
- **Accessibility & Theme:** Full Dark Mode (default) and Light Mode support with WCAG AA contrast compliance.

## 6. Out of Scope for v1 MVP (Planned for v2)
- Automated two-way WhatsApp Business Cloud API webhook bot.
- AI OCR scanning of physical STNK/BPKB documents.
- Real-time API integration with external multi-finance leasing credit scoring engines.