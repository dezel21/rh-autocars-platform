import Image from "next/image";
import Link from "next/link";
import {
  CarStatus,
  ConditionGrade,
  FuelType,
  Transmission,
} from "@prisma/client";
import {
  ArrowUpRight,
  Calendar,
  Fuel,
  Gauge,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  cn,
  estimateStartingMonthlyInstallment,
  formatCarStatus,
  formatConditionGrade,
  formatFuelType,
  formatIDR,
  formatMileage,
  formatTransmission,
} from "@/lib/utils";

export interface CarCardItem {
  id: string;
  slug: string;
  title: string;
  brand: string;
  year: number;
  price: number;
  mileageKm: number;
  transmission: Transmission;
  fuelType: FuelType;
  plateCode: string;
  status: CarStatus;
  isFeatured: boolean;
  primaryImageUrl: string | null;
  inspectionGrade: ConditionGrade | null;
}

const STATUS_BADGE_CLASSES: Record<CarStatus, string> = {
  AVAILABLE:
    "border-emerald-500/40 bg-emerald-600 text-white hover:bg-emerald-600",
  BOOKED:
    "border-amber-400/50 bg-amber-500 text-zinc-950 font-semibold hover:bg-amber-500",
  SOLD: "border-zinc-700 bg-zinc-800/95 text-zinc-300 hover:bg-zinc-800/95",
};

export function CarCard({ car }: { car: CarCardItem }) {
  const startingInstallment = estimateStartingMonthlyInstallment(car.price);
  const isSold = car.status === CarStatus.SOLD;
  const coverImage = car.primaryImageUrl ?? "/images/cars/showroom-interior.svg";

  return (
    <Link
      href={`/cars/${car.slug}`}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card
        className={cn(
          "flex h-full flex-col overflow-hidden border border-border bg-card py-0 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md",
          isSold && "opacity-85"
        )}
      >
        {/* Vehicle Cover Image */}
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-zinc-100 dark:bg-zinc-950">
          <Image
            src={coverImage}
            alt={car.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className={cn(
              "object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]",
              isSold && "grayscale-[35%]"
            )}
          />

          {/* Top-Left Status Badge */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <Badge
              className={cn(
                "rounded-md px-2.5 py-0.5 text-[11px] uppercase tracking-wide",
                STATUS_BADGE_CLASSES[car.status]
              )}
            >
              {formatCarStatus(car.status)}
            </Badge>
          </div>

          {/* Top-Right Inspection Grade Badge */}
          {car.inspectionGrade && (
            <div className="absolute top-3 right-3">
              <span className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950/90 px-2 py-0.5 text-[11px] font-semibold text-zinc-100">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-500" />
                <span className="tabular-nums">
                  Grade {formatConditionGrade(car.inspectionGrade)}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Vehicle Details */}
        <CardContent className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="font-semibold uppercase tracking-wider text-primary">
              {car.brand}
            </span>
            <span className="font-mono text-[11px] tabular-nums">
              {car.plateCode}
            </span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
            {car.title}
          </h3>

          {/* Key Specs Grid */}
          <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <dt className="sr-only">Tahun</dt>
              <dd className="tabular-nums text-foreground/90">{car.year}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <dt className="sr-only">Kilometer</dt>
              <dd className="tabular-nums text-foreground/90">
                {formatMileage(car.mileageKm)}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Settings2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <dt className="sr-only">Transmisi</dt>
              <dd className="text-foreground/90">
                {formatTransmission(car.transmission)}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Fuel className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <dt className="sr-only">Bahan Bakar</dt>
              <dd className="text-foreground/90">
                {formatFuelType(car.fuelType)}
              </dd>
            </div>
          </dl>

          {/* Pricing & Installment */}
          <div className="mt-auto pt-4">
            <div className="border-t border-border pt-3.5">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Harga Tunai
              </p>
              <p className="mt-0.5 text-lg font-bold tracking-tight tabular-nums text-foreground">
                {formatIDR(car.price)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                Cicilan mulai{" "}
                <span className="font-semibold text-primary">
                  {formatIDR(startingInstallment)}/bln
                </span>
              </p>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span className="tabular-nums">Est. DP 25% &bull; 60 bln</span>
                <span className="inline-flex items-center gap-1 font-medium text-foreground transition-colors group-hover:text-primary">
                  <span>Detail Unit</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
