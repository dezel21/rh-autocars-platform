import { Suspense } from "react";
import Link from "next/link";
import { CarStatus, FuelType, Prisma, Transmission } from "@prisma/client";
import { CarFront, MapPin, RotateCcw, ShieldCheck } from "lucide-react";
import { CarCard, type CarCardItem } from "@/components/car-card";
import {
  CarFilters,
  type CatalogFilterValues,
} from "@/components/car-filters";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type RawSearchParams = Record<string, string | string[] | undefined>;

interface HomePageProps {
  searchParams: Promise<RawSearchParams>;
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

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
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
  const parsedMaxPrice = Number(rawMaxPrice);
  const maxPrice =
    rawMaxPrice && Number.isFinite(parsedMaxPrice) && parsedMaxPrice > 0
      ? Math.floor(parsedMaxPrice)
      : undefined;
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

  if (maxPrice) {
    andConditions.push({ price: { lte: maxPrice } });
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

  const [carsRaw, distinctBrandsRaw, statusCounts] = await Promise.all([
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
    maxPrice: maxPrice ? String(maxPrice) : "ALL",
    sort,
  };

  return (
    <div className="bg-background">
      {/* Showroom Header */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="gap-1.5 border-primary/40">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  <span>Showroom Solo, Jawa Tengah</span>
                </Badge>
                <Badge variant="secondary" className="gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  <span>Inspeksi 6 Sektor</span>
                </Badge>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                RH Autocars Solo — Specialist Premium Cars Dealership
              </h1>

              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Unit pilihan siap pakai, lulus inspeksi 6 sektor, dokumen STNK
                dan BPKB lengkap. Cek ketersediaan stok terkini dan estimasi
                angsuran langsung dari katalog.
              </p>
            </div>

            {/* Live Inventory Summary */}
            <div className="flex items-center gap-3 self-start rounded-xl border border-border bg-background px-4 py-3 lg:self-end">
              <div className="pr-3 border-r border-border">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Unit Tersedia
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-primary">
                  {availableCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Dalam Proses Booked
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-foreground">
                  {bookedCount}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Filter & Vehicle Grid */}
      <section
        aria-label="Katalog unit kendaraan"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <Suspense
          fallback={
            <div className="h-28 rounded-xl border border-border bg-card" />
          }
        >
          <CarFilters
            initialFilters={initialFilters}
            brands={brands}
            totalResults={carItems.length}
          />
        </Suspense>

        {carItems.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {carItems.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background">
              <CarFront className="h-5 w-5 text-primary" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              Unit tidak ditemukan
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Belum ada kendaraan yang sesuai dengan kombinasi filter saat ini.
              Ubah kata kunci pencarian atau reset filter untuk melihat seluruh
              stok showroom.
            </p>
            <Link
              href="/"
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
    </div>
  );
}
