import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import { T01ComponentPreview } from "@/components/t01-component-preview";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <div className="bg-background">
      {/* Showroom Header */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl space-y-4">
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

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              RH Autocars Solo — Specialist Premium Cars Dealership
            </h1>

            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              Unit siap pakai, lulus inspeksi 6 sektor, dokumen STNK dan BPKB
              lengkap. Katalog kendaraan, simulasi kredit, dan atribusi layanan
              sales sedang disiapkan secara bertahap.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#t01-preview-heading"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" })
                )}
              >
                <span>Lihat Komponen UI</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" })
                )}
              >
                <span>Masuk Portal Staf</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* T01 Verification Preview */}
      <div className="pt-10">
        <T01ComponentPreview />
      </div>
    </div>
  );
}
