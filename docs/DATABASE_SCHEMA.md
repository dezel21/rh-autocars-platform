# Database Schema & Seeding Specification
## `rh-autocars-platform` (PostgreSQL + Prisma)

## 1. Entity-Relationship Summary
- **`User` (1) ──< (N) `Lead`**: Each sales/promoter user has a unique `referralCode` (e.g., `MASDUL`, `SALES01`, `DIRECT`) linked to incoming buyer inquiries.
- **`Car` (1) ──< (N) `CarImage`**: A vehicle listing has one primary cover image and multiple gallery photos stored in Supabase Storage.
- **`Car` (1) ── (1) `InspectionReport`**: Each vehicle has a structured 6-sector inspection report derived from the showroom SOP.
- **`Car` (1) ──< (N) `Lead`**: Tracks buyer inquiries per vehicle unit.
- **`FinancingConfig` (Singleton)**: Stores editable baseline interest rates and admin fee percentages for the credit simulator.

## 2. Complete `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum Role {
  ADMIN
  SALES
}

enum CarStatus {
  AVAILABLE
  BOOKED
  SOLD
}

enum Transmission {
  AUTOMATIC
  MANUAL
}

enum FuelType {
  PETROL
  DIESEL
  HYBRID
}

enum ConditionGrade {
  A_PLUS
  A
  B_PLUS
}

enum LeadStage {
  NEW
  CONTACTED
  SURVEY
  BOOKED
  SOLD
  LOST
}

model User {
  id           String   @id @default(cuid())
  name         String
  email        String   @unique
  passwordHash String
  role         Role     @default(SALES)
  referralCode String   @unique
  phone        String?
  isActive     Boolean  @default(true)
  leads        Lead[]
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model Car {
  id               String            @id @default(cuid())
  slug             String            @unique
  title            String            // e.g., "Toyota Innova Reborn 2.4 V Diesel AT"
  brand            String            // e.g., "Toyota"
  model            String            // e.g., "Innova Reborn"
  variant          String            // e.g., "2.4 V Diesel"
  year             Int
  price            Int               // Price in IDR (use BigInt if >2B)
  mileageKm        Int
  transmission     Transmission
  fuelType         FuelType
  engineCc         Int
  color            String
  plateCode        String            // Sanitized dummy plate, e.g., "AD 1001 XX"
  taxStatus        String            // e.g., "Pajak Hidup (08/2027)"
  locationCity     String            @default("Solo")
  status           CarStatus         @default(AVAILABLE)
  isFeatured       Boolean           @default(false)
  description      String            @db.Text
  images           CarImage[]
  inspectionReport InspectionReport?
  leads            Lead[]
  createdAt        DateTime          @default(now())
  updatedAt        DateTime          @updatedAt

  @@index([status, createdAt])
  @@index([brand, transmission])
}

model CarImage {
  id        String   @id @default(cuid())
  carId     String
  car       Car      @relation(fields: [carId], references: [id], onDelete: Cascade)
  url       String
  isPrimary Boolean  @default(false)
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())

  @@index([carId])
}

model InspectionReport {
  id                 String         @id @default(cuid())
  carId              String         @unique
  car                Car            @relation(fields: [carId], references: [id], onDelete: Cascade)
  overallGrade       ConditionGrade @default(A)
  engineScore        Int            // 1 - 100
  undercarriageScore Int            // 1 - 100
  exteriorScore      Int            // 1 - 100
  interiorScore      Int            // 1 - 100
  floodFree          Boolean        @default(true)
  accidentFree       Boolean        @default(true)
  documentsComplete  Boolean        @default(true) // STNK, BPKB, Faktur, Spare Key
  inspectorNotes     String         @db.Text
  inspectedAt        DateTime       @default(now())
}

model Lead {
  id                String    @id @default(cuid())
  carId             String
  car               Car       @relation(fields: [carId], references: [id], onDelete: Cascade)
  salesId           String
  sales             User      @relation(fields: [salesId], references: [id])
  referralCodeUsed  String
  buyerName         String?
  buyerCity         String?
  sourceChannel     String    @default("WEB_DIRECT") // e.g., TIKTOK, FB_MARKETPLACE, WEB_DIRECT
  simulationSummary String?   // e.g., "DP 25% | Tenor 48 bln | Est. Rp 6.850.000/bln"
  stage             LeadStage @default(NEW)
  notes             String?   @db.Text
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@index([salesId, createdAt])
  @@index([stage])
}

model FinancingConfig {
  id                  String   @id @default("default")
  conventionalRatePct Float    @default(7.8)
  syariahRatePct      Float    @default(8.2)
  adminBufferPct      Float    @default(3.5)
  updatedAt           DateTime @updatedAt
}
```

## 3. Seed Data Specification (`prisma/seed.ts`)
Run via `npx prisma db seed` to populate a realistic, privacy-safe demo environment:
1. **Default Users (Password for all demo accounts: `DemoRH2026!`):**
   - `admin@rhautocars.demo` — Role: `ADMIN`, Referral Code: `DIRECT`, Name: `Admin Showroom`
   - `masdul@rhautocars.demo` — Role: `SALES`, Referral Code: `MASDUL`, Name: `Mas Dul (Promotor)`
   - `sales01@rhautocars.demo` — Role: `SALES`, Referral Code: `SALES01`, Name: `Raka Pratama`
   - `sales02@rhautocars.demo` — Role: `SALES`, Referral Code: `SALES02`, Name: `Nadia Kusuma`
2. **8 Synthetic Solo Premium Vehicles:**
   - `Toyota Innova Zenix 2.0 Q HV Modellista` (2023, Hybrid, AT, Rp 545.000.000, `AD 1001 XX`, `AVAILABLE`, `isFeatured: true`)
   - `Toyota Innova Reborn 2.4 V Diesel` (2022, Diesel, AT, Rp 378.000.000, `AD 1002 XX`, `AVAILABLE`, `isFeatured: true`)
   - `Toyota Fortuner 2.8 GR Sport 4x2` (2023, Diesel, AT, Rp 535.000.000, `AD 1003 XX`, `AVAILABLE`, `isFeatured: true`)
   - `Mitsubishi Pajero Sport Dakar 4x2` (2022, Diesel, AT, Rp 485.000.000, `AD 1004 XX`, `BOOKED`, `isFeatured: false`)
   - `Toyota All New Voxy 2.0` (2022, Petrol, AT, Rp 465.000.000, `AD 1005 XX`, `AVAILABLE`, `isFeatured: false`)
   - `Honda Civic RS 1.5 Turbo` (2022, Petrol, AT, Rp 455.000.000, `AD 1006 XX`, `AVAILABLE`, `isFeatured: false`)
   - `Mitsubishi Xpander Ultimate CVT` (2023, Petrol, AT, Rp 268.000.000, `AD 1007 XX`, `AVAILABLE`, `isFeatured: false`)
   - `Hyundai Stargazer Prime IVT` (2023, Petrol, AT, Rp 242.000.000, `AD 1008 XX`, `SOLD`, `isFeatured: false`)
3. **Sample Leads:** 6 realistic historical leads distributed across `MASDUL`, `SALES01`, `SALES02`, and `DIRECT` across stages (`NEW`, `CONTACTED`, `SURVEY`, `BOOKED`, `SOLD`) so the dashboard KPIs and leaderboard render immediately upon login.