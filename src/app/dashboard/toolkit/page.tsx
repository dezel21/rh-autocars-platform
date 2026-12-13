import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CarStatus } from "@prisma/client";
import { Tag } from "lucide-react";
import {
  SalesToolkitClient,
  type ToolkitCarOption,
} from "@/components/sales-toolkit-client";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Toolkit Promosi Sales",
};

export default async function DashboardToolkitPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const availableCars = await prisma.car.findMany({
    where: { status: CarStatus.AVAILABLE },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    include: {
      inspectionReport: {
        select: {
          accidentFree: true,
          floodFree: true,
          documentsComplete: true,
          inspectorNotes: true,
        },
      },
    },
  });

  const carOptions: ToolkitCarOption[] = availableCars.map((car) => ({
    id: car.id,
    slug: car.slug,
    title: car.title,
    brand: car.brand,
    year: car.year,
    price: car.price,
    mileageKm: car.mileageKm,
    engineCc: car.engineCc,
    transmission: car.transmission,
    fuelType: car.fuelType,
    color: car.color,
    taxStatus: car.taxStatus,
    locationCity: car.locationCity,
    plateCode: car.plateCode,
    description: car.description,
    inspectorNotes: car.inspectionReport?.inspectorNotes ?? null,
    accidentFree: car.inspectionReport?.accidentFree ?? true,
    floodFree: car.inspectionReport?.floodFree ?? true,
    documentsComplete: car.inspectionReport?.documentsComplete ?? true,
  }));

  const defaultOrigin =
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
          >
            {session.role}
          </Badge>
          <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums">
            <Tag className="h-3.5 w-3.5 text-primary" />
            <span>Kode Ref Aktif: {session.referralCode}</span>
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Toolkit Promosi Sales
        </h1>
        <p className="text-sm text-muted-foreground">
          Siapkan tautan referral pribadi, salin caption spesifik per unit,
          pasang watermark 4 sudut, dan gunakan skrip balas chat WhatsApp
          showroom.
        </p>
      </div>

      <SalesToolkitClient
        cars={carOptions}
        referralCode={session.referralCode}
        defaultOrigin={defaultOrigin}
      />
    </div>
  );
}
