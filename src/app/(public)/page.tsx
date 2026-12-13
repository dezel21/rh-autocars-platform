import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { CarStatus, FuelType, Prisma, Transmission } from "@prisma/client";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck,
  CarFront,
  Clock,
  ExternalLink,
  FileCheck2,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { CarCard, type CarCardItem } from "@/components/car-card";
import {
  CarFilters,
  type CatalogFilterValues,
} from "@/components/car-filters";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SHOWROOM_WA_NUMBER,
  sanitizeWhatsAppNumber,
} from "@/lib/referral";
import {
  cn,
  formatIDR,
  formatShortDate,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

type RawSearchParams = Record<string, string | string[] | undefined>;

interface HomePageProps {
  searchParams: Promise<RawSearchParams>;
}

interface DeliveryProofItem {
  id: string;
  slug: string;
  title: string;
  year: number;
  plateCode: string;
  imageUrl: string;
  handoverLocationLabel: string;
  handoverDateLabel: string;
  buyerLabel: string;
  note: string;
}

const VALID_TRANSMISSIONS = new Set<string>(Object.values(Transmission));
const VALID_FUEL_TYPES = new Set<string>(Object.values(FuelType));
const VALID_SORTS = new Set(["newest", "price_asc", "price_desc", "mileage_asc"]);

const SYNTHETIC_DB_BUYER_LABELS = [
  "Ibu Ratna — Surakarta",
  "Bpk. Hendra — Karanganyar",
  "Bpk. Agus — Sukoharjo",
  "Bpk. Dimas — Boyolali",
  "Bpk. Prasetyo — Klaten",
] as const;

const SHOWROOM_MAPS_QUERY = "Jl. Adi Sucipto, Colomadu, Karanganyar, Solo";
const SHOWROOM_MAPS_EMBED_URL = `https://maps.google.com/maps?q=${encodeURIComponent(SHOWROOM_MAPS_QUERY)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
const SHOWROOM_MAPS_DIRECT_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SHOWROOM_MAPS_QUERY)}`;

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

function parsePositiveInt(raw: string): number | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return undefined;
  const parsed = Number(digits);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : undefined;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;

  const q = firstParam(params.q);
  const brand = firstParam(params.brand);
  const rawTransmission = firstParam(params.transmission).toUpperCase();
  const rawFuelType = (
    firstParam(params.fuelType) || firstParam(params.fuel)
  ).toUpperCase();
  const rawMinPrice = firstParam(params.minPrice);
  const rawMaxPrice = firstParam(params.maxPrice);
  const rawSort = firstParam(params.sort);

  const transmission = VALID_TRANSMISSIONS.has(rawTransmission)
    ? (rawTransmission as Transmission)
    : undefined;
  const fuelType = VALID_FUEL_TYPES.has(rawFuelType)
    ? (rawFuelType as FuelType)
    : undefined;

  let minPrice = parsePositiveInt(rawMinPrice);
  let maxPrice = parsePositiveInt(rawMaxPrice);
  if (minPrice && maxPrice && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const sort = VALID_SORTS.has(rawSort) ? rawSort : "newest";

  // Main catalog strictly shows Ready Stock (AVAILABLE) units only
  const andConditions: Prisma.CarWhereInput[] = [
    { status: CarStatus.AVAILABLE },
  ];

  if (q) {
    const tokens = q.split(/\s+/).filter(Boolean);
    for (const token of tokens) {
      const orClause: Prisma.CarWhereInput[] = [
        { title: { contains: token, mode: "insensitive" } },
        { brand: { contains: token, mode: "insensitive" } },
        { model: { contains: token, mode: "insensitive" } },
        { variant: { contains: token, mode: "insensitive" } },
        { plateCode: { contains: token, mode: "insensitive" } },
      ];
      if (/^\d{4}$/.test(token)) {
        orClause.push({ year: Number(token) });
      }
      andConditions.push({ OR: orClause });
    }
  }

  if (brand && brand !== "ALL") {
    andConditions.push({
      brand: { equals: brand, mode: "insensitive" },
    });
  }

  if (transmission) {
    andConditions.push({ transmission });
  }

  if (fuelType) {
    andConditions.push({ fuelType });
  }

  if (minPrice || maxPrice) {
    andConditions.push({
      price: {
        ...(minPrice ? { gte: minPrice } : {}),
        ...(maxPrice ? { lte: maxPrice } : {}),
      },
    });
  }

  const where: Prisma.CarWhereInput = { AND: andConditions };

  let orderBy: Prisma.CarOrderByWithRelationInput[];
  switch (sort) {
    case "price_asc":
      orderBy = [{ price: "asc" }, { createdAt: "desc" }];
      break;
    case "price_desc":
      orderBy = [{ price: "desc" }, { createdAt: "desc" }];
      break;
    case "mileage_asc":
      orderBy = [{ mileageKm: "asc" }, { createdAt: "desc" }];
      break;
    default:
      orderBy = [{ isFeatured: "desc" }, { createdAt: "desc" }];
      break;
  }

  const [carsRaw, distinctBrandsRaw, statusCounts, soldCarsRaw] =
    await Promise.all([
      prisma.car.findMany({
        where,
        orderBy,
        include: {
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
          inspectionReport: {
            select: { overallGrade: true },
          },
        },
      }),
      prisma.car.findMany({
        where: { status: CarStatus.AVAILABLE },
        select: { brand: true },
        distinct: ["brand"],
        orderBy: { brand: "asc" },
      }),
      prisma.car.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.car.findMany({
        where: { status: CarStatus.SOLD },
        orderBy: { updatedAt: "desc" },
        include: {
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
          inspectionReport: {
            select: { overallGrade: true },
          },
        },
      }),
    ]);

  const carItems: CarCardItem[] = carsRaw.map((car) => ({
    id: car.id,
    slug: car.slug,
    title: car.title,
    brand: car.brand,
    year: car.year,
    price: car.price,
    mileageKm: car.mileageKm,
    transmission: car.transmission,
    fuelType: car.fuelType,
    plateCode: car.plateCode,
    status: car.status,
    isFeatured: car.isFeatured,
    primaryImageUrl: car.images[0]?.url ?? null,
  }));

  const deliveryProofs: DeliveryProofItem[] = soldCarsRaw.map((car, idx) => ({
    id: car.id,
    slug: car.slug,
    title: car.title,
    year: car.year,
    plateCode: car.plateCode,
    imageUrl: car.images[0]?.url ?? "/images/cars/showroom-interior.svg",
    handoverLocationLabel: `Serah Terima Unit • ${car.locationCity} & Sekitarnya`,
    handoverDateLabel: formatShortDate(car.updatedAt),
    buyerLabel:
      SYNTHETIC_DB_BUYER_LABELS[idx % SYNTHETIC_DB_BUYER_LABELS.length],
    note: `Unit terjual di kisaran ${formatIDR(car.price)} dengan kelengkapan STNK, BPKB, dan faktur asli.`,
  }));

  const brands = distinctBrandsRaw.map((item) => item.brand);

  const availableCount =
    statusCounts.find((s) => s.status === CarStatus.AVAILABLE)?._count._all ??
    0;
  const soldDisplayCount =
    statusCounts.find((s) => s.status === CarStatus.SOLD)?._count._all ?? 0;

  const initialFilters: CatalogFilterValues = {
    q,
    brand: brand || "ALL",
    transmission: transmission ?? "ALL",
    fuelType: fuelType ?? "ALL",
    minPrice: minPrice ? String(minPrice) : "",
    maxPrice: maxPrice ? String(maxPrice) : "",
    sort,
  };

  const showroomWaNumber = sanitizeWhatsAppNumber(
    process.env.NEXT_PUBLIC_SHOWROOM_WA_NUMBER ?? DEFAULT_SHOWROOM_WA_NUMBER
  );
  const directContactWaUrl = `https://wa.me/${showroomWaNumber}?text=${encodeURIComponent(
    "Halo RH Autocars Solo, saya ingin menjadwalkan kunjungan dan cek fisik unit di Showroom Colomadu."
  )}`;

  return (
    <div>
      {/* Clean Monochrome + Gold Hero Stage */}
      <section className="mx-auto max-w-7xl px-4 pt-7 pb-4 sm:px-6 sm:pt-9 lg:px-8">
        <div className="animate-rh-fade rh-card-surface relative overflow-hidden rounded-2xl p-7 sm:p-10 md:p-12">
          {/* Thin Metallic Amber-Silver Top Hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent"
          />

          {/* Subtle Warm Amber Spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.09),transparent_58%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.11),transparent_58%)]"
          />

          {/* Foreground Hero Content */}
          <div className="relative z-10 flex flex-col gap-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Contrast Dark Emblem Pill (Consistent in Light & Dark) */}
                  <span className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-zinc-100 uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span>RH Autocars Solo</span>
                  </span>
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    <span>Surakarta &bull; Colomadu</span>
                  </Badge>
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15] dark:text-zinc-50">
                  Specialist Premium Cars Dealership di Solo
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-300">
                  Unit ready stock siap pakai pilihan untuk area Solo dan
                  sekitarnya. Telah melalui pengecekan menyeluruh, dokumen STNK
                  dan BPKB lengkap terverifikasi, dengan simulasi kredit
                  transparan.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/#katalog"
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "h-11 px-5 font-semibold transition-colors duration-300 ease-out"
                    )}
                  >
                    <span>Jelajahi Ready Stock</span>
                    <ArrowDownRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/#lokasi"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-11 border-zinc-300 bg-white px-5 text-zinc-900 transition-colors duration-300 ease-out hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:hover:text-white"
                    )}
                  >
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>Lokasi Showroom</span>
                  </Link>
                </div>
              </div>

              {/* Clean 2-Metric KPI Strip (Ready Stock & Unit Terjual) */}
              <div className="rh-panel-recessed grid w-full grid-cols-2 divide-x divide-zinc-200 rounded-xl px-2 py-3.5 sm:w-auto lg:self-end dark:divide-zinc-800">
                <div className="px-5 text-left">
                  <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                    Ready Stock
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-primary">
                    {availableCount}
                  </p>
                </div>
                <div className="px-5 text-left">
                  <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                    Unit Terjual
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                    {soldDisplayCount}
                  </p>
                </div>
              </div>
            </div>

            {/* 3 Showroom Commitment Points */}
            <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 pt-6 md:grid-cols-3 dark:border-zinc-800">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Unit Lolos Pengecekan
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    Mesin dan kaki-kaki terawat, bebas bekas tabrak maupun
                    banjir, siap pakai luar kota.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Dokumen Lengkap &amp; Terverifikasi
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    STNK, BPKB, faktur kendaraan, dan kunci cadangan siap
                    diperiksa di lokasi.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Area Solo &amp; Karanganyar
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    Cek fisik unit dan konsultasi pembiayaan langsung di Jl. Adi
                    Sucipto, Colomadu.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ready Stock Catalog Section (AVAILABLE Only) */}
      <section
        id="katalog"
        aria-label="Katalog unit ready stock"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Inventaris Siap Pakai
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Katalog Unit Ready Stock
            </h2>
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            Hanya menampilkan unit tersedia &bull; Simulasi kredit ada di
            halaman detail
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-36 rounded-2xl border border-border bg-card" />
          }
        >
          <CarFilters
            initialFilters={initialFilters}
            brands={brands}
            totalResults={carItems.length}
          />
        </Suspense>

        {carItems.length > 0 ? (
          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {carItems.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        ) : (
          <div className="rh-card-surface mt-7 flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
            <div className="rh-panel-recessed flex h-12 w-12 items-center justify-center rounded-xl">
              <CarFront className="h-5 w-5 text-primary" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-foreground">
              Unit ready stock tidak ditemukan
            </h3>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Belum ada unit tersedia yang sesuai dengan kombinasi filter atau
              rentang harga saat ini. Sesuaikan nominal harga atau reset filter
              untuk melihat seluruh unit siap pakai.
            </p>
            <Link
              href="/#katalog"
              className={cn(
                buttonVariants({ variant: "outline", size: "default" }),
                "mt-5"
              )}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Semua Filter</span>
            </Link>
          </div>
        )}
      </section>

      {/* Redesigned Delivery Proof Log Section (SOLD Exclusive) */}
      <section
        id="arsip-terjual"
        aria-labelledby="arsip-terjual-heading"
        className="scroll-mt-20 border-t border-zinc-200/90 bg-zinc-200/35 py-14 dark:border-zinc-800/80 dark:bg-[#0C0C10]/70"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Delivery Proof Log
              </p>
              <h2
                id="arsip-terjual-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-foreground"
              >
                Dokumentasi Serah Terima Unit
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-right">
              Klik kartu serah terima untuk melihat arsip detail spesifikasi dan
              kelayakan unit yang telah terjual di area Solo Raya.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {deliveryProofs.map((item) => (
              <Link
                key={item.id}
                href={`/cars/${item.slug}`}
                className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <article className="rh-card-surface group flex h-full flex-col overflow-hidden rounded-xl transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
                  {/* Top Landscape Photo (16:10, Clean Uncropped Framing) */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-zinc-100 dark:bg-zinc-950">
                    <Image
                      src={item.imageUrl}
                      alt={`${item.title} (${item.year})`}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover object-center grayscale-[20%]"
                    />

                    {/* Top-Left Delivery Badge */}
                    <div className="absolute top-3 left-3">
                      <Badge className="rounded-md border border-amber-500/40 bg-zinc-950/90 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400 hover:bg-zinc-950">
                        SERAH TERIMA &bull; SOLD
                      </Badge>
                    </div>

                    {/* Bottom Location & Date Overlay */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/95 via-zinc-950/70 to-transparent px-4 pt-9 pb-3 text-zinc-100">
                      <p className="text-xs font-medium text-zinc-100">
                        {item.handoverLocationLabel}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-zinc-300 tabular-nums">
                        <CalendarCheck className="h-3 w-3 text-amber-400" />
                        <span>{item.handoverDateLabel}</span>
                      </p>
                    </div>
                  </div>

                  {/* Bottom Factual Delivery Details */}
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {item.title}{" "}
                      <span className="font-normal tabular-nums text-muted-foreground">
                        ({item.year})
                      </span>
                    </h3>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <UserCheck className="h-3.5 w-3.5 text-primary" />
                        <span>{item.buyerLabel}</span>
                      </span>
                      <span className="rh-panel-recessed rounded px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
                        {item.plateCode}
                      </span>
                    </div>

                    <p className="mt-3 flex-1 text-xs leading-relaxed text-muted-foreground">
                      {item.note}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span className="text-muted-foreground">
                        Arsip Unit Terjual
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-foreground transition-colors group-hover:text-primary">
                        <span>Lihat Arsip Detail</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Showroom Profile & Google Maps Section */}
      <section
        id="lokasi"
        aria-labelledby="lokasi-showroom-heading"
        className="scroll-mt-20 border-t border-zinc-200/90 py-14 dark:border-zinc-800/80"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
            {/* Left Column: Profile, Inspection Standard & Direct Contact */}
            <div className="rh-card-surface flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-5">
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Profil &amp; Lokasi Showroom
                  </p>
                  <h2
                    id="lokasi-showroom-heading"
                    className="mt-1 text-2xl font-bold tracking-tight text-foreground"
                  >
                    RH Autocars Solo
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    Melayani penjualan mobil bekas pilihan segmen MPV, SUV, dan
                    sedan untuk area Surakarta, Karanganyar, Sukoharjo, hingga
                    luar kota. Pembeli dipersilakan membawa mekanik independen
                    untuk memverifikasi kondisi unit kami secara langsung.
                  </p>
                </div>

                <div className="rh-panel-recessed space-y-3 rounded-xl p-4 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Alamat Showroom
                      </p>
                      <p className="mt-0.5 font-medium text-foreground">
                        Jl. Adi Sucipto, Colomadu, Karanganyar / Solo, Jawa
                        Tengah
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 border-t border-border pt-3">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Jam Operasional
                      </p>
                      <p className="mt-0.5 font-medium tabular-nums text-foreground">
                        Senin – Sabtu, 09.00 – 17.00 WIB
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Hari Minggu melayani cek unit dengan janji temu.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 border-t border-border pt-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Layanan WhatsApp Showroom (Demo)
                      </p>
                      <p className="mt-0.5 font-medium tabular-nums text-foreground">
                        +62 812-0000-0000
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={directContactWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "h-10 flex-1 justify-center gap-2 font-semibold"
                  )}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Hubungi Showroom</span>
                </a>
                <Link
                  href="/#katalog"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-10 justify-center px-4"
                  )}
                >
                  <span>Lihat Ready Stock</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Adaptive Embedded Google Maps */}
            <div className="rh-card-surface flex flex-col overflow-hidden rounded-xl lg:col-span-7">
              <div className="relative min-h-[340px] flex-1 bg-zinc-100 lg:min-h-[420px] dark:bg-zinc-950">
                <iframe
                  title="Peta Lokasi Showroom RH Autocars Solo — Jl. Adi Sucipto, Colomadu"
                  src={SHOWROOM_MAPS_EMBED_URL}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full w-full min-h-[340px] border-0 lg:min-h-[420px]"
                  allowFullScreen
                />
              </div>

              <div className="flex flex-col gap-3 border-t border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs">
                  <p className="font-semibold text-foreground">
                    Akses Mudah dari Bandara Adi Soemarmo &amp; Tol Colomadu
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    Jl. Adi Sucipto, Colomadu, Karanganyar / Solo
                  </p>
                </div>

                <a
                  href={SHOWROOM_MAPS_DIRECT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "default" }),
                    "shrink-0 gap-1.5"
                  )}
                >
                  <span>Buka di Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5 text-primary" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
