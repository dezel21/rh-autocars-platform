import type { Metadata } from "next";
import { AdminCarForm } from "@/components/admin-car-form";
import { requireAdminPageSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tambah Unit Baru",
};

export default async function NewCarPage() {
  await requireAdminPageSession();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Inventaris Showroom
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Tambah Unit Baru
        </h1>
        <p className="text-sm text-muted-foreground">
          Lengkapi spesifikasi kendaraan, unggah foto unit, dan verifikasi
          kelayakan kondisi sebelum diterbitkan.
        </p>
      </div>

      <AdminCarForm mode="create" />
    </div>
  );
}
