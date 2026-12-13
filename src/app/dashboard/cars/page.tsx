import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import {
  AdminCarsTable,
  type AdminCarRow,
} from "@/components/admin-cars-table";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { requireAdminPageSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kelola Unit Showroom",
};

export default async function AdminCarsPage() {
  await requireAdminPageSession();

  const carsRaw = await prisma.car.findMany({
    orderBy: [{ updatedAt: "desc" }],
    include: {
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
      },
      _count: {
        select: { leads: true },
      },
    },
  });

  const rows: AdminCarRow[] = carsRaw.map((car) => ({
    id: car.id,
    slug: car.slug,
    title: car.title,
    brand: car.brand,
    year: car.year,
    price: car.price,
    mileageKm: car.mileageKm,
    plateCode: car.plateCode,
    status: car.status,
    isFeatured: car.isFeatured,
    primaryImageUrl: car.images[0]?.url ?? null,
    leadsCount: car._count.leads,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Manajemen Inventaris Admin
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Kelola Unit Showroom
          </h1>
          <p className="text-sm text-muted-foreground">
            Ubah status unit 1-klik untuk menyinkronkan Katalog Ready Stock dan
            Dokumentasi Serah Terima secara langsung.
          </p>
        </div>

        <Link
          href="/dashboard/cars/new"
          className={cn(
            buttonVariants({ variant: "default", size: "lg" }),
            "h-10 shrink-0 gap-1.5 px-4 font-semibold"
          )}
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Unit Baru</span>
        </Link>
      </div>

      <AdminCarsTable initialCars={rows} />
    </div>
  );
}
