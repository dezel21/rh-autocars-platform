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
  formatConditionGrade,
  formatIDR,
  formatMileage,
  formatShortDate,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

type RawSearchParams = Record<string, string | string[] | undefined>;

interface HomePageProps {
  searchParams: Promise<RawSearchParams>;
}

interface HandoverArchiveItem {
  id: string;
  slug: string | null;
  title: string;
  year: number;
  plateCode: string;
  mileageKm: number;
  imageUrl: string;
  handoverDateLabel: string;
  handoverCity: string;
  note: string;
  gradeLabel: string | null;
}

const VALID_TRANSMISSIONS = new Set<string>(Object.values(Transmission));
const VALID_FUEL_TYPES = new Set<string>(Object.values(FuelType));
const VALID_STATUSES = new Set<string>(Object.values(CarStatus));
const VALID_SORTS = new Set(["newest", "price_asc", "price_desc", "mileage_asc"]);

const STATUS_PRIORITY: Record<CarStatus, number> = {
  AVAILABLE: 0,
  BOOKED: 1,
  SOLD: 2,
};

const SYNTHETIC_HANDOVER_FALLBACKS: HandoverArchiveItem[] = [
  {
    id: "archive-fallback-1",
    slug: null,
    title: "Toyota Innova Reborn 2.4 G Diesel AT",
    year: 2021,
    plateCode: "AD 1011 XX",
    mileageKm: 52400,
    imageUrl: "/images/cars/innova-reborn-exterior.svg",
    handoverDateLabel: "Nov 2026",
    handoverCity: "Karanganyar",
    note: "Serah terima unit pembiayaan konvensional tenor 48 bulan. Dokumen STNK, BPKB, dan faktur diverifikasi lengkap.",
    gradeLabel: "A",
  },
  {
    id: "archive-fallback-2",
    slug: null,
    title: "Mitsubishi Pajero Sport Exceed 4x2 AT",
    year: 2021,
    plateCode: "AD 1012 XX",
    mileageKm: 48900,
    imageUrl: "/images/cars/pajero-dakar-exterior.svg",
    handoverDateLabel: "Okt 2026",
    handoverCity: "Sukoharjo",
    note: "Pembelian tunai setelah cek fisik bersama mekanik pembeli di Showroom Solo. Lulus inspeksi 6 sektor bebas tabrak dan banjir.",
    gradeLabel: "A+",
  },
];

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
  const rawStatus = firstParam(params.status).toUpperCase();
  const rawMinPrice = firstParam(params.minPrice);
  const rawMaxPrice = firstParam(params.maxPrice);
  const rawSort = firstParam(params.sort);

  const transmission = VALID_TRANSMISSIONS.has(rawTransmission)
    ? (rawTransmission as Transmission)
    : undefined;
  const fuelType = VALID_FUEL_TYPES.has(rawFuelType)
    ? (rawFuelType as FuelType)
    : undefined;
  const status = VALID_STATUSES.has(rawStatus)
    ? (rawStatus as CarStatus)
    : undefined;

  let minPrice = parsePositiveInt(rawMinPrice);
  let maxPrice = parsePositiveInt(rawMaxPrice);
  if (minPrice && maxPrice && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const sort = VALID_SORTS.has(rawSort) ? rawSort : "newest";

  // Build Prisma WHERE clause
  const andConditions: Prisma.CarWhereInput[] = [];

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

  if (status) {
    andConditions.push({ status });
  }

  if (minPrice || maxPrice) {
    andConditions.push({
      price: {
        ...(minPrice ? { gte: minPrice } : {}),
        ...(maxPrice ? { lte: maxPrice } : {}),
      },
    });
  }

  const where: Prisma.CarWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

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
        take: 3,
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

  // Prioritize AVAILABLE and BOOKED units ahead of SOLD on default sort
  const sortedCars =
    sort === "newest" && !status
      ? [...carsRaw].sort((a, b) => {
          const priorityDiff =
            STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
          if (priorityDiff !== 0) return priorityDiff;
          if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
          return b.createdAt.getTime() - a.createdAt.getTime();
        })
      : carsRaw;

  const carItems: CarCardItem[] = sortedCars.map((car) => ({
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
    inspectionGrade: car.inspectionReport?.overallGrade ?? null,
  }));

  const dbSoldHandovers: HandoverArchiveItem[] = soldCarsRaw.map((car) => ({
    id: car.id,
    slug: car.slug,
    title: car.title,
    year: car.year,
    plateCode: car.plateCode,
    mileageKm: car.mileageKm,
    imageUrl: car.images[0]?.url ?? "/images/cars/showroom-interior.svg",
    handoverDateLabel: formatShortDate(car.updatedAt),
    handoverCity: car.locationCity,
    note: `Unit diserahkan pada harga indikatif ${formatIDR(car.price)} dengan kelengkapan STNK, BPKB, faktur, dan hasil inspeksi 6 sektor.`,
    gradeLabel: car.inspectionReport
      ? formatConditionGrade(car.inspectionReport.overallGrade)
      : null,
  }));

  const handoverArchive: HandoverArchiveItem[] = [
    ...dbSoldHandovers,
    ...SYNTHETIC_HANDOVER_FALLBACKS,
  ].slice(0, 3);

  const brands = distinctBrandsRaw.map((item) => item.brand);

  const availableCount =
    statusCounts.find((s) => s.status === CarStatus.AVAILABLE)?._count._all ??
    0;
  const bookedCount =
    statusCounts.find((s) => s.status === CarStatus.BOOKED)?._count._all ?? 0;

  const initialFilters: CatalogFilterValues = {
    q,
    brand: brand || "ALL",
    transmission: transmission ?? "ALL",
    fuelType: fuelType ?? "ALL",
    status: status ?? "ALL",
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
    <div className="bg-background">
      {/* Hero Stage with Blurred Logo Watermark */}
      <section className="mx-auto max-w-7xl px-4 pt-6 pb-4 sm:px-6 sm:pt-8 lg:px-8">
        <div className="animate-rh-fade relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-7 text-zinc-50 sm:p-10 md:p-12">
          {/* Background Watermark Logo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-end overflow-hidden select-none"
          >
            <div className="relative -mr-10 h-[340px] w-[620px] sm:h-[420px] sm:w-[760px]">
              <Image
                src="/images/logo-rh-autocars.webp"
                alt=""
                fill
                priority
                sizes="(max-width: 768px) 620px, 760px"
                className="scale-110 object-contain opacity-[0.08] blur-[3px]"
              />
            </div>
          </div>

          {/* Subtle Obsidian & Amber Radial/Vertical Blend */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.09),transparent_55%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-zinc-950/25 via-zinc-950/55 to-zinc-950/95"
          />

          {/* Foreground Hero Content */}
          <div className="relative z-10 flex flex-col gap-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-amber-500/40 bg-zinc-900/80 text-zinc-100"
                  >
                    <MapPin className="h-3.5 w-3.5 text-amber-500" />
                    <span>Showroom Solo &bull; Jawa Tengah</span>
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="gap-1.5 border border-zinc-800 bg-zinc-900/90 text-zinc-200"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-500" />
                    <span>Standar Inspeksi 6 Sektor</span>
                  </Badge>
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
                  RH Autocars Solo — Specialist Premium Cars Dealership
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Unit siap pakai pilihan untuk area Solo dan sekitarnya. Lulus
                  inspeksi 6 sektor, dokumen STNK dan BPKB lengkap terverifikasi,
                  dengan estimasi kredit transparan langsung dari katalog.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/#katalog"
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "h-11 bg-amber-500 px-5 font-semibold text-zinc-950 hover:bg-amber-400"
                    )}
                  >
                    <span>Jelajahi Katalog Unit</span>
                    <ArrowDownRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/#lokasi"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-11 border-zinc-700 bg-zinc-900/70 px-5 text-zinc-100 hover:bg-zinc-800 hover:text-white"
                    )}
                  >
                    <MapPin className="h-4 w-4 text-amber-500" />
                    <span>Lokasi Showroom</span>
                  </Link>
                </div>
              </div>

              {/* Live Inventory Counter */}
              <div className="flex items-center gap-4 self-start rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 py-3.5 lg:self-end">
                <div className="border-r border-zinc-800 pr-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Unit Tersedia
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-amber-500">
                    {availableCount}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Proses Booked
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-100">
                    {bookedCount}
                  </p>
                </div>
              </div>
            </div>

            {/* 3 Showroom Commitment Points */}
            <div className="grid grid-cols-1 gap-4 border-t border-zinc-800/90 pt-6 md:grid-cols-3">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-zinc-100">
                    Inspeksi 6 Sektor
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    Skor transparan mesin, kaki-kaki, struktur, interior, bebas
                    banjir dan tabrak.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-zinc-100">
                    Dokumen Lengkap &amp; Terverifikasi
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    STNK, BPKB, faktur kendaraan, dan kunci cadangan siap
                    diperiksa di lokasi.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-zinc-100">
                    Area Solo &amp; Karanganyar
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    Cek fisik unit dan konsultasi pembiayaan langsung di Jl. Adi
                    Sucipto, Colomadu.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Filter & Vehicle Grid */}
      <section
        id="katalog"
        aria-label="Katalog unit kendaraan"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Inventaris Showroom
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Katalog Unit Pilihan
            </h2>
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            Harga tunai OTR Solo &bull; Simulasi kredit tersedia di halaman
            detail unit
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
          <div className="mt-7 flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-background">
              <CarFront className="h-5 w-5 text-primary" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-foreground">
              Unit tidak ditemukan
            </h3>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Belum ada kendaraan yang sesuai dengan kombinasi filter atau
              rentang harga saat ini. Sesuaikan nominal harga atau reset filter
              untuk melihat seluruh stok.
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

      {/* Sold Handover Archive Section */}
      <section
        id="arsip-terjual"
        aria-labelledby="arsip-terjual-heading"
        className="scroll-mt-20 border-t border-border bg-card/40 py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Riwayat Transaksi Showroom
              </p>
              <h2
                id="arsip-terjual-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-foreground"
              >
                Arsip Serah Terima Unit
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-right">
              Catatan ringkas unit yang telah terjual dan diserahterimakan
              kepada pembeli area Solo Raya (menggunakan data simulasi).
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
            {handoverArchive.map((item) => {
              const cardInner = (
                <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors duration-300 hover:border-primary/50">
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-zinc-950">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover grayscale-[45%] transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute top-3 left-3">
                      <Badge className="rounded-md border border-zinc-700 bg-zinc-900/95 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-200 hover:bg-zinc-900">
                        TERJUAL
                      </Badge>
                    </div>
                    {item.gradeLabel && (
                      <div className="absolute top-3 right-3">
                        <span className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950/90 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 tabular-nums">
                          <ShieldCheck className="h-3 w-3 text-amber-500" />
                          Grade {item.gradeLabel}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                      <span className="font-mono font-medium">
                        {item.plateCode}
                      </span>
                      <span>
                        {item.year} &bull; {formatMileage(item.mileageKm)}
                      </span>
                    </div>

                    <h3 className="mt-1.5 text-base font-semibold leading-snug text-foreground">
                      {item.title}
                    </h3>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <CalendarCheck className="h-3.5 w-3.5 text-primary" />
                        <span>{item.handoverDateLabel}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        <span>{item.handoverCity}</span>
                      </span>
                    </div>

                    <p className="mt-3 flex-1 text-xs leading-relaxed text-muted-foreground">
                      {item.note}
                    </p>

                    {item.slug && (
                      <div className="mt-4 border-t border-border pt-3">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground transition-colors group-hover:text-primary">
                          <span>Lihat Riwayat Inspeksi Unit</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              );

              return item.slug ? (
                <Link
                  key={item.id}
                  href={`/cars/${item.slug}`}
                  className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {cardInner}
                </Link>
              ) : (
                <div key={item.id} className="h-full">
                  {cardInner}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Showroom Profile & Google Maps Section */}
      <section
        id="lokasi"
        aria-labelledby="lokasi-showroom-heading"
        className="scroll-mt-20 border-t border-border bg-background py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
            {/* Left Column: Profile, Inspection Standard & Direct Contact */}
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 sm:p-8 lg:col-span-5">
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
                    untuk memverifikasi hasil inspeksi 6 sektor kami secara
                    langsung.
                  </p>
                </div>

                <div className="space-y-3 rounded-xl border border-border bg-background p-4 text-sm">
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
                  <span>Lihat Stok</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Embedded Google Maps */}
            <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-card lg:col-span-7">
              <div className="relative min-h-[340px] flex-1 bg-zinc-950 lg:min-h-[420px]">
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
