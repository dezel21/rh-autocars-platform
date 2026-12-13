import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminCarForm } from "@/components/admin-car-form";
import type { CarFormValues } from "@/lib/car-validation";
import { prisma } from "@/lib/prisma";
import { requireAdminPageSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit Unit Showroom",
};

interface EditCarPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCarPage({ params }: EditCarPageProps) {
  await requireAdminPageSession();

  const { id } = await params;

  const car = await prisma.car.findUnique({
    where: { id },
    include: {
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      inspectionReport: true,
    },
  });

  if (!car) {
    notFound();
  }

  const initialData: CarFormValues = {
    title: car.title,
    brand: car.brand,
    model: car.model,
    variant: car.variant,
    year: car.year,
    price: car.price,
    mileageKm: car.mileageKm,
    transmission: car.transmission,
    fuelType: car.fuelType,
    engineCc: car.engineCc,
    color: car.color,
    plateCode: car.plateCode,
    taxStatus: car.taxStatus,
    locationCity: car.locationCity,
    status: car.status,
    isFeatured: car.isFeatured,
    description: car.description,
    images: car.images.map((img) => ({
      url: img.url,
      isPrimary: img.isPrimary,
    })),
    engineHealthy: (car.inspectionReport?.engineScore ?? 94) >= 85,
    undercarriageHealthy:
      (car.inspectionReport?.undercarriageScore ?? 93) >= 85,
    accidentFree: car.inspectionReport?.accidentFree ?? true,
    floodFree: car.inspectionReport?.floodFree ?? true,
    documentsComplete: car.inspectionReport?.documentsComplete ?? true,
    inspectorNotes:
      car.inspectionReport?.inspectorNotes ??
      "Mesin dan kaki-kaki terawat, dokumen lengkap siap dicek di showroom.",
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Inventaris Showroom
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Edit Unit: {car.title}
        </h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          Kode Plat {car.plateCode} &bull; Tahun {car.year}
        </p>
      </div>

      <AdminCarForm mode="edit" carId={car.id} initialData={initialData} />
    </div>
  );
}
