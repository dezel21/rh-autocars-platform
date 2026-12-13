import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CarFront,
  Megaphone,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ringkasan Dashboard",
};

export default async function DashboardHomePage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "ADMIN";

  const modules = [
    ...(isAdmin
      ? [
          {
            title: "Kelola Unit Showroom",
            description:
              "Tambah, ubah, unggah foto unit, serta perbarui status ketersediaan (Tersedia, Booked, Terjual).",
            href: "/dashboard/cars",
            icon: CarFront,
            stageNote: "Aktif pada T09",
          },
        ]
      : []),
    {
      title: "Pipeline Lead WhatsApp",
      description: isAdmin
        ? "Pantau seluruh inquiry pembeli dari semua sales dan perbarui progres tindak lanjut."
        : `Pantau inquiry pembeli yang masuk melalui kode referral ${session.referralCode}.`,
      href: "/dashboard/leads",
      icon: Users,
      stageNote: "Aktif pada T10",
    },
    {
      title: "Toolkit Promosi Sales",
      description:
        "Buat tautan referral per unit, salin caption Facebook Marketplace & TikTok, dan pasang watermark logo.",
      href: "/dashboard/toolkit",
      icon: Megaphone,
      stageNote: "Aktif pada T11",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Staff Welcome Header */}
      <section className="rh-card-surface rounded-2xl p-6 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={isAdmin ? "default" : "outline"}
                className="rounded px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
              >
                {session.role}
              </Badge>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                <Tag className="h-3.5 w-3.5 text-primary" />
                <span>Kode Ref: {session.referralCode}</span>
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Selamat datang, {session.name}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Sesi autentikasi portal operasional RH Autocars Solo aktif.
              Metrik KPI stok real-time dan papan peringkat referral sales akan
              ditampilkan langsung pada halaman ini di tahap T08.
            </p>
          </div>

          <div className="rh-panel-recessed flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-xs">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <div>
              <p className="font-semibold text-foreground">Sesi JWT Aktif</p>
              <p className="text-muted-foreground">Cookie HTTP-only aman</p>
            </div>
          </div>
        </div>
      </section>

      {/* Role-Scoped Module Overview */}
      <section aria-label="Modul operasional" className="space-y-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Modul Tersedia untuk Peran {session.role}
          </h2>
          <p className="text-xs text-muted-foreground">
            Akses menu menyesuaikan hak peran akun yang sedang masuk.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Card key={mod.href} className="rh-card-surface flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="rh-panel-recessed flex h-9 w-9 items-center justify-center rounded-lg">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <Badge variant="outline" className="text-[11px]">
                      {mod.stageNote}
                    </Badge>
                  </div>
                  <CardTitle className="mt-3 text-base font-semibold">
                    {mod.title}
                  </CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {mod.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto pt-0">
                  <Link
                    href={mod.href}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:underline"
                  >
                    <span>Buka Modul</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
