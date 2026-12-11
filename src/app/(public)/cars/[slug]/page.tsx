import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CarStatus } from "@prisma/client";
import {
  ArrowLeft,
  Calculator,
  Calendar,
  ChevronRight,
  FileText,
  Fuel,
  Gauge,
  Hash,
  MapPin,
  MessageSquare,
  Palette,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import { CarGallery } from "@/components/car-gallery";
import { InspectionCard } from "@/components/inspection-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import {
  cn,
  estimateStartingMonthlyInstallment,
  formatCarStatus,
  formatConditionGrade,
  formatEngineCc,
  formatFuelType,
  formatIDR,
  formatMileage,
  formatTransmission,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

interface CarDetailPageProps {
  params: Promise<{ slug: string }>;
}

const STATUS_BADGE_CLASSES: Record<CarStatus, string> = {
  AVAILABLE:
    "border-emerald-500/40 bg-emerald-600 text-white hover:bg-emerald-600",
  BOOKED:
    "border-amber-400/50 bg-amber-500 text-zinc-950 font-semibold hover:bg-amber-500",
  SOLD: "border-zinc-700 bg-zinc-800/95 text-zinc-300 hover:bg-zinc-800/95",
};

function resolveAbsoluteUrl(urlOrPath: string): string {
  if (/^https?:\/\//i.test(urlOrPath)) {
    return urlOrPath;
  }
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  try {
    return new URL(urlOrPath, baseUrl).toString();
  } catch {
    return urlOrPath;
  }
}

async function getCarBySlug(slug: string) {
  return prisma.car.findUnique({
    where: { slug },
    include: {
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      inspectionReport: true,
    },
  });
}

export async function generateMetadata({
  params,
}: CarDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const car = await getCarBySlug(slug);

  if (!car) {
    return {
      title: "Unit Tidak Ditemukan",
      description:
        "Unit kendaraan yang Anda cari tidak tersedia di katalog RH Autocars Solo.",
    };
  }

  const priceText = formatIDR(car.price);
  const gradeText = car.inspectionReport
    ? `Grade ${formatConditionGrade(car.inspectionReport.overallGrade)}`
    : "Lulus Inspeksi 6 Sektor";

  const title = `${car.title} (${car.year}) — ${priceText}`;
  const description = `${car.title} tahun ${car.year}, ${formatMileage(car.mileageKm)}, ${formatTransmission(car.transmission)}, ${formatFuelType(car.fuelType)}. ${gradeText}, lokasi ${car.locationCity}. Harga tunai ${priceText}.`;

  const primaryImageUrl = resolveAbsoluteUrl(
    car.images[0]?.url ?? "/images/cars/showroom-interior.svg"
  );

  return {
    title,
    description,
    openGraph: {
      title: `${title} | RH Autocars Solo`,
      description,
      type: "website",
      images: [
        {
          url: primaryImageUrl,
          width: 1200,
          height: 750,
          alt: car.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | RH Autocars Solo`,
      description,
      images: [primaryImageUrl],
    },
  };
}

export default async function CarDetailPage({ params }: CarDetailPageProps) {
  const { slug } = await params;
  const car = await getCarBySlug(slug);

  if (!car) {
    notFound();
  }

  const startingInstallment = estimateStartingMonthlyInstallment(car.price);
  const isSold = car.status === CarStatus.SOLD;

  const specItems = [
    {
      label: "Tahun",
      value: String(car.year),
      icon: Calendar,
      tabular: true,
    },
    {
      label: "Kilometer",
      value: formatMileage(car.mileageKm),
      icon: Gauge,
      tabular: true,
    },
    {
      label: "Transmisi",
      value: formatTransmission(car.transmission),
      icon: Settings2,
      tabular: false,
    },
    {
      label: "Bahan Bakar",
      value: formatFuelType(car.fuelType),
      icon: Fuel,
      tabular: false,
    },
    {
      label: "Kapasitas Mesin",
      value: formatEngineCc(car.engineCc),
      icon: Wrench,
      tabular: true,
    },
    {
      label: "Warna",
      value: car.color,
      icon: Palette,
      tabular: false,
    },
    {
      label: "Status Pajak",
      value: car.taxStatus,
      icon: FileText,
      tabular: true,
    },
    {
      label: "Kode Plat",
      value: car.plateCode,
      icon: Hash,
      tabular: true,
      mono: true,
    },
    {
      label: "Lokasi Unit",
      value: car.locationCity,
      icon: MapPin,
      tabular: false,
    },
  ];

  return (
    <div className="bg-background">
      {/* Top Breadcrumb & Title Bar */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link
              href="/"
              className="transition-colors hover:text-foreground"
            >
              Katalog Unit
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <Link
              href={`/?brand=${encodeURIComponent(car.brand)}`}
              className="transition-colors hover:text-foreground"
            >
              {car.brand}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-medium text-foreground">
              {car.title}
            </span>
          </nav>

          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  className={cn(
                    "rounded-md px-2.5 py-0.5 text-[11px] uppercase tracking-wide",
                    STATUS_BADGE_CLASSES[car.status]
                  )}
                >
                  {formatCarStatus(car.status)}
                </Badge>

                {car.inspectionReport && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 rounded-md border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      Grade{" "}
                      {formatConditionGrade(car.inspectionReport.overallGrade)}
                    </span>
                  </Badge>
                )}

                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {car.plateCode}
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {car.title}
              </h1>

              <p className="text-sm text-muted-foreground tabular-nums">
                {car.year} &bull; {formatMileage(car.mileageKm)} &bull;{" "}
                {formatTransmission(car.transmission)} &bull;{" "}
                {formatFuelType(car.fuelType)} &bull; Showroom{" "}
                {car.locationCity}
              </p>
            </div>

            <div className="shrink-0 lg:text-right">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Harga Tunai
              </p>
              <p className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums text-foreground sm:text-3xl">
                {formatIDR(car.price)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Gallery, Specifications, Description, 6-Sector Inspection */}
          <div className="space-y-6 lg:col-span-8">
            <CarGallery
              images={car.images}
              title={car.title}
              status={car.status}
            />

            {/* Core Specifications Grid */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Spesifikasi Utama
                </CardTitle>
                <CardDescription>
                  Ringkasan data teknis dan kelengkapan unit showroom.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {specItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-lg border border-border bg-background p-3.5"
                      >
                        <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>{item.label}</span>
                        </dt>
                        <dd
                          className={cn(
                            "mt-1.5 text-sm font-semibold text-foreground",
                            item.tabular && "tabular-nums",
                            item.mono && "font-mono"
                          )}
                        >
                          {item.value}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </CardContent>
            </Card>

            {/* Vehicle Description */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-lg font-semibold tracking-tight">
                  Deskripsi Unit
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                  {car.description}
                </p>
              </CardContent>
            </Card>

            {/* 6-Sector Inspection Card */}
            {car.inspectionReport ? (
              <InspectionCard report={car.inspectionReport} />
            ) : (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Laporan Inspeksi 6 Sektor
                  </CardTitle>
                  <CardDescription>
                    Hasil inspeksi detail untuk unit ini sedang diperbarui oleh
                    tim teknis showroom.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}
          </div>

          {/* Right Column: Sticky Pricing, T05 Credit Simulator Slot & T06 WhatsApp CTA Slot */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
            {/* Price & WhatsApp Inquiry Slot (T06) */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Penawaran Showroom
                  </span>
                  <Badge
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wide",
                      STATUS_BADGE_CLASSES[car.status]
                    )}
                  >
                    {formatCarStatus(car.status)}
                  </Badge>
                </div>
                <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                  {formatIDR(car.price)}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Cicilan indikatif mulai{" "}
                  <span className="font-semibold text-primary">
                    {formatIDR(startingInstallment)}/bln
                  </span>{" "}
                  (DP 25%, 60 bln)
                </p>
              </CardHeader>

              <CardContent className="space-y-3 pt-4">
                <Button
                  type="button"
                  size="lg"
                  disabled
                  className="h-11 w-full justify-center gap-2"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>
                    {isSold
                      ? "Unit Sudah Terjual"
                      : "Tanya Unit via WhatsApp (Aktif di T06)"}
                  </span>
                </Button>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  {isSold
                    ? "Unit ini telah terjual. Silakan cek katalog untuk unit lain dengan spesifikasi serupa di Showroom Solo."
                    : "Pencatatan inquiry otomatis dengan atribusi referral sales dan pesan WhatsApp terformat akan diaktifkan pada tahap T06."}
                </p>

                <div className="border-t border-border pt-3">
                  <Link
                    href="/"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "default" }),
                      "w-full justify-center"
                    )}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Kembali ke Katalog Unit</span>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Credit Simulator Slot (T05) */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Calculator className="h-4 w-4 text-primary" />
                    <span>Simulasi Kredit</span>
                  </CardTitle>
                  <Badge variant="outline" className="text-[11px]">
                    Tahap T05
                  </Badge>
                </div>
                <CardDescription>
                  Kalkulator DP (15%–50%), tenor 12–60 bulan, serta pilihan
                  pembiayaan Konvensional dan Syariah.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 pt-4">
                <div className="space-y-2 rounded-lg border border-border bg-background p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Estimasi DP Murni (25%)
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatIDR(Math.round(car.price * 0.25))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Estimasi Angsuran (60 bln)
                    </span>
                    <span className="font-semibold tabular-nums text-primary">
                      {formatIDR(startingInstallment)}/bln
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-dashed border-border bg-background/60 p-3 text-xs text-muted-foreground">
                  <SlidersHorizontal className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <p className="leading-relaxed">
                    Kontrol slider DP dan perbandingan skema Konvensional vs.
                    Syariah akan tersedia di panel ini pada T05. Angka di atas
                    bersifat estimasi awal dan dapat berubah mengikuti survei
                    leasing.
                  </p>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </div>
  );
}
