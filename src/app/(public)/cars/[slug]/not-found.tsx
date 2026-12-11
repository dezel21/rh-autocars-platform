import Link from "next/link";
import { ArrowLeft, CarFront } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function CarNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card">
        <CarFront className="h-6 w-6 text-primary" />
      </div>
      <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
        404 &bull; Unit Tidak Ditemukan
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
        Data unit tidak tersedia di katalog
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Tautan unit mungkin sudah berubah atau kendaraan tidak lagi terdaftar di
        Showroom RH Autocars Solo.
      </p>
      <Link
        href="/"
        className={cn(
          buttonVariants({ variant: "default", size: "lg" }),
          "mt-6"
        )}
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Katalog Unit</span>
      </Link>
    </div>
  );
}
