# AGENTS.md — Engineering Rules & Guardrails for `rh-autocars-platform`

## 1. Project Identity & Mission
- **Project Name:** RH Autocars Solo — Digital Showroom, Referral Attribution & Sales Toolkit (`rh-autocars-platform`)
- **Owner:** Dzulhas Syahara Muthahari (`dezel21`)
- **Goal:** Build a production-grade, portfolio-ready v1 MVP web platform for a used car dealership in Solo ("Specialist Premium Cars Dealership") that combines a public vehicle catalog, 6-sector vehicle inspection transparency, interactive credit estimation, sales referral link attribution (`?ref=`), lead pipeline management, and a sales promotion toolkit.

## 2. Mandatory Tech Stack
- **Framework:** Next.js 14/15 (App Router) with TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS + `shadcn/ui` + `lucide-react`
- **Database & ORM:** PostgreSQL (Supabase) + Prisma ORM
- **File Storage:** Supabase Storage (bucket: `car-images`) for multi-photo vehicle uploads
- **Validation:** `zod` for all API routes, Server Actions, and form inputs
- **Authentication:** Lightweight custom session auth using `jose` (JWT stored in HTTP-only secure cookies) with Role-Based Access Control (`ADMIN` and `SALES`)
- **Testing:** `vitest` for unit testing financial credit formulas and referral attribution logic

## 3. Brand Visual System & UI/UX Standards
- **Official Brand Palette (derived from RH Autocars logo):**
  - **Primary Accent (Amber Gold):** `#F59E0B` (`amber-500`) / hover `#D97706` (`amber-600`)
  - **Dark Surface (Obsidian Black — Default Theme):** Background `#09090B` (`zinc-950`), Elevated Card `#121215`, Border `#27272A` (`zinc-800`), Text `#FAFAFA`
  - **Light Surface (Optional Theme Toggle):** Background `#FAFAFA`, Elevated Card `#FFFFFF`, Border `#E4E4E7`, Primary Accent `#D97706`, Text `#09090B`
- **Logo Legibility Rule:**
  - The official logo (`public/images/logo-rh-autocars.webp`) contains white typography (`AUTOCARS`) on a black background.
  - In **Dark Mode**, render the logo cleanly on dark headers/footers.
  - In **Light Mode**, wrap the logo inside a dark badge/container (`bg-zinc-950 px-3 py-1.5 rounded-lg`) so the white typography remains clearly visible.
- **Design Aesthetic:**
  - Clean, minimalist, automotive-grade UI with generous whitespace, crisp typography, and zero cluttered boilerplate widgets.
  - **Mobile-First:** Optimize catalog cards, filter drawers, credit sliders, and sticky WhatsApp CTA buttons for mobile screens (buyers arrive primarily from TikTok and Facebook Marketplace links).

## 4. Data Privacy & Synthetic Data Guardrail (STRICT)
- This repository and its Vercel deployment are public portfolio artifacts.
- **DO NOT** include real customer names, real showroom internal buy/margin prices, real staff phone numbers, or real vehicle license plates.
- All seeded and demo vehicles **MUST** use synthetic license plates formatted as `AD 1001 XX` through `AD 1099 XX`, market-average list prices, and the dummy WhatsApp number `6281200000000`.
- Demo sales accounts must use generic/sanitized codes (`MASDUL`, `SALES01`, `SALES02`, `DIRECT`).

## 5. Coding & Architecture Conventions
- Keep business logic decoupled from React UI components:
  - Place credit calculation formulas in `src/lib/credit.ts`
  - Place referral cookie/attribution helpers in `src/lib/referral.ts`
  - Place Supabase Storage upload helpers in `src/lib/storage.ts`
  - Place caption templates in `src/lib/captions.ts`
- Use Next.js Server Components by default for public catalog and detail pages to ensure fast initial load and dynamic OpenGraph metadata (`generateMetadata`) for WhatsApp/Facebook link previews.
- Do not hardcode secrets, database URLs, or API keys. Read all configuration via `process.env`.

## 6. Atomic Execution Workflow & Verification Gates
- Work strictly **one ticket at a time** from `docs/TASKS.md`. Do not skip ahead or combine unrelated tickets.
- Before marking any ticket complete, you **MUST** run and pass:
  1. `npm run lint` (0 errors)
  2. `npm test` (all unit tests passing)
  3. `npm run build` (clean Next.js production build)
- Update the ticket checkbox `[x]` in `docs/TASKS.md` once verified.

## 7. STRICT GIT SAFETY RULE (NO AUTO-PUSH)
- **DO NOT** execute `git push`, `git push --force`, `git remote`, or any command that pushes code to GitHub.
- When a ticket is finished and verified locally, **STOP** and present a concise summary of changed files along with the exact terminal commands for the user to review, commit, and push manually:
  ```bash
  git status
  git add .
  git commit -m "<conventional-commit-message-matching-ticket>"
  git push origin main
  ```
  
## 8. Anti-AI-Slop & Automotive Craftsmanship Rules (STRICT)
Avoid generic "AI-generated SaaS template" aesthetics and robotic marketing fluff across all UI components, layouts, and microcopy:

- **No Generic AI Visual Tropes:**
  - **DO NOT** use purple/indigo/cyan gradients, glowing neon blobs, or multi-color glassmorphism cards. Stick strictly to the monochrome Obsidian/Zinc surfaces (`#09090B`, `#121215`, `#27272A`) paired with purposeful Amber Gold (`#F59E0B`) accents for primary CTAs and key highlights.
  - **DO NOT** generate generic SaaS landing page sections such as 3-column "Why Choose Us" icon boxes ("Fast, Reliable, Secure"), fake customer testimonial carousels, or meaningless vanity counters ("10,000+ Happy Clients").
  - Use crisp `1px` structural borders (`border-zinc-800` / `border-zinc-200`), clean grid alignment, and `tabular-nums` (`font-variant-numeric: tabular-nums`) on all prices, mileage figures, years, and installment numbers.
- **No Emojis in UI:**
  - **NEVER** put emojis (`🚗`, `✨`, `🔥`, `🚀`, `✅`) inside headings, navigation links, buttons, status badges, or cards. Use clean `lucide-react` icons with consistent sizing (`w-4 h-4` or `w-5 h-5`).
- **Authentic Indonesian Showroom Copywriting:**
  - Write microcopy in natural, straightforward Indonesian automotive showroom language—direct, factual, and trustworthy (e.g., *"Unit siap pakai, lulus inspeksi 6 sektor, dokumen STNK & BPKB lengkap"*).
  - **BAN AI buzzwords and translated English clichés:** Never use words like *"Revolusioner"*, *"Solusi terpadu tanpa batas"*, *"Tingkatkan pengalaman..."*, *"Masa depan otomotif"*, *"Seamless"*, *"Unleash"*, or *"Elevate"*.
- **Clean Component Restraint:**
  - Keep placeholder pages (like T01) lean and functional without bloated dummy widgets. Every UI element must serve a concrete buyer, sales, or admin workflow defined in `docs/PRD.md`.