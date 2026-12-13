import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CarStatus, LeadStage } from "@prisma/client";
import {
  Activity,
  ArrowRight,
  BookmarkCheck,
  CarFront,
  CheckCircle2,
  Clock,
  Megaphone,
  Tag,
  Trophy,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import {
  cn,
  formatDateTimeWIB,
  formatLeadStage,
  formatShortDate,
  formatSourceChannel,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ringkasan Dashboard",
};

const ACTIVE_FOLLOWUP_STAGES = new Set<LeadStage>([
  LeadStage.CONTACTED,
  LeadStage.SURVEY,
  LeadStage.BOOKED,
]);

const LEAD_STAGE_BADGE_CLASSES: Record<LeadStage, string> = {
  NEW: "border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-400",
  CONTACTED:
    "border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
  SURVEY:
    "border-amber-600/40 bg-amber-600/15 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300",
  BOOKED:
    "border-amber-500 bg-amber-500 text-zinc-950 font-semibold",
  SOLD: "border-emerald-600/40 bg-emerald-600/15 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-400",
  LOST: "border-destructive/40 bg-destructive/10 text-destructive",
};

function formatConversionPct(sold: number, total: number): string {
  if (total <= 0) return "0%";
  const pct = (sold / total) * 100;
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1).replace(".", ",")}%`;
}

export default async function DashboardHomePage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "ADMIN";

  const [carStatusCounts, leadStageCounts, activeUsers, recentLeads] =
    await Promise.all([
      prisma.car.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.lead.groupBy({
        by: ["salesId", "stage"],
        _count: { _all: true },
      }),
      prisma.user.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          role: true,
          referralCode: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.lead.findMany({
        where: isAdmin ? {} : { salesId: session.userId },
        orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
        take: 5,
        include: {
          car: {
            select: {
              title: true,
              year: true,
              plateCode: true,
              slug: true,
            },
          },
          sales: {
            select: {
              name: true,
              referralCode: true,
            },
          },
        },
      }),
    ]);

  // Vehicle status metrics
  const availableCars =
    carStatusCounts.find((c) => c.status === CarStatus.AVAILABLE)?._count
      ._all ?? 0;
  const bookedCars =
    carStatusCounts.find((c) => c.status === CarStatus.BOOKED)?._count._all ??
    0;
  const soldCars =
    carStatusCounts.find((c) => c.status === CarStatus.SOLD)?._count._all ?? 0;

  // Aggregate lead counts by salesId & overall
  let totalLeadsAll = 0;
  let newLeadsAll = 0;

  const statsBySalesId = new Map<
    string,
    {
      totalLeads: number;
      newLeads: number;
      activeFollowUp: number;
      soldCount: number;
    }
  >();

  for (const row of leadStageCounts) {
    const count = row._count._all;
    totalLeadsAll += count;
    if (row.stage === LeadStage.NEW) {
      newLeadsAll += count;
    }

    const current = statsBySalesId.get(row.salesId) ?? {
      totalLeads: 0,
      newLeads: 0,
      activeFollowUp: 0,
      soldCount: 0,
    };

    current.totalLeads += count;
    if (row.stage === LeadStage.NEW) {
      current.newLeads += count;
    } else if (ACTIVE_FOLLOWUP_STAGES.has(row.stage)) {
      current.activeFollowUp += count;
    } else if (row.stage === LeadStage.SOLD) {
      current.soldCount += count;
    }

    statsBySalesId.set(row.salesId, current);
  }

  const myStats = statsBySalesId.get(session.userId) ?? {
    totalLeads: 0,
    newLeads: 0,
    activeFollowUp: 0,
    soldCount: 0,
  };

  // Build ranked Sales Referral Leaderboard across all active staff
  const leaderboard = activeUsers
    .map((user) => {
      const s = statsBySalesId.get(user.id) ?? {
        totalLeads: 0,
        newLeads: 0,
        activeFollowUp: 0,
        soldCount: 0,
      };
      return {
        userId: user.id,
        name: user.name,
        role: user.role,
        referralCode: user.referralCode,
        totalLeads: s.totalLeads,
        activeFollowUp: s.activeFollowUp,
        soldCount: s.soldCount,
        conversionLabel: formatConversionPct(s.soldCount, s.totalLeads),
      };
    })
    .sort((a, b) => {
      if (b.totalLeads !== a.totalLeads) return b.totalLeads - a.totalLeads;
      if (b.soldCount !== a.soldCount) return b.soldCount - a.soldCount;
      if (b.activeFollowUp !== a.activeFollowUp) {
        return b.activeFollowUp - a.activeFollowUp;
      }
      return a.name.localeCompare(b.name);
    });

  // Role-specific KPI definitions
  const kpiCards = isAdmin
    ? [
        {
          label: "Unit Ready Stock",
          value: availableCars,
          detail: "Tampil aktif di katalog publik",
          icon: CarFront,
          highlight: true,
        },
        {
          label: "Unit Internal Booked",
          value: bookedCars,
          detail: "Status internal showroom",
          icon: BookmarkCheck,
          highlight: false,
        },
        {
          label: "Total Lead Masuk",
          value: totalLeadsAll,
          detail: `${newLeadsAll} lead baru menunggu respon`,
          icon: Users,
          highlight: false,
        },
        {
          label: "Unit Terjual (Sold)",
          value: soldCars,
          detail: "Tercatat di arsip serah terima",
          icon: CheckCircle2,
          highlight: false,
        },
      ]
    : [
        {
          label: "Lead Saya",
          value: myStats.totalLeads,
          detail: `${myStats.newLeads} lead baru • Ref ${session.referralCode}`,
          icon: Users,
          highlight: true,
        },
        {
          label: "Dalam Proses",
          value: myStats.activeFollowUp,
          detail: "Dihubungi, survei & booked",
          icon: Activity,
          highlight: false,
        },
        {
          label: "Closing / Sold",
          value: myStats.soldCount,
          detail: `Konversi ${formatConversionPct(myStats.soldCount, myStats.totalLeads)}`,
          icon: CheckCircle2,
          highlight: false,
        },
        {
          label: "Stok Siap Jual",
          value: availableCars,
          detail: "Unit ready stock di showroom",
          icon: CarFront,
          highlight: false,
        },
      ];

  const quickActions = [
    ...(isAdmin
      ? [
          {
            label: "Kelola Unit",
            description: "Tambah, ubah, dan atur status stok",
            href: "/dashboard/cars",
            icon: CarFront,
          },
        ]
      : []),
    {
      label: "Pipeline Lead",
      description: isAdmin
        ? "Tindak lanjut seluruh inquiry masuk"
        : `Kelola lead kode ${session.referralCode}`,
      href: "/dashboard/leads",
      icon: Users,
    },
    {
      label: "Toolkit Promosi",
      description: "Link referral, caption FB/TikTok & watermark",
      href: "/dashboard/toolkit",
      icon: Megaphone,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={isAdmin ? "default" : "outline"}
              className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            >
              {session.role}
            </Badge>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums">
              <Tag className="h-3.5 w-3.5 text-primary" />
              <span>Ref: {session.referralCode}</span>
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Ringkasan Operasional
          </h1>
          <p className="text-sm text-muted-foreground">
            Halo, {session.name}. Pantau ketersediaan unit, performa referral,
            dan lead WhatsApp terkini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/toolkit"
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "h-9 gap-1.5 text-xs font-medium"
            )}
          >
            <Megaphone className="h-3.5 w-3.5 text-primary" />
            <span>Toolkit Promosi</span>
          </Link>
          <Link
            href={isAdmin ? "/dashboard/cars" : "/dashboard/leads"}
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "h-9 gap-1.5 text-xs font-semibold"
            )}
          >
            <span>{isAdmin ? "Kelola Unit" : "Buka Pipeline Lead"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Role-Based KPI Grid (2 cols mobile, 4 cols desktop) */}
      <section aria-label="Indikator kinerja utama">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpiCards.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card key={kpi.label} className="rh-card-surface py-0">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {kpi.label}
                    </p>
                    <div className="rh-panel-recessed flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <p
                    className={cn(
                      "mt-3 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl",
                      kpi.highlight ? "text-primary" : "text-foreground"
                    )}
                  >
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground tabular-nums">
                    {kpi.detail}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Sales Referral Leaderboard */}
      <section aria-labelledby="leaderboard-heading">
        <Card className="rh-card-surface">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Atribusi Referral Tim</span>
                </div>
                <CardTitle
                  id="leaderboard-heading"
                  className="text-lg font-semibold tracking-tight"
                >
                  Papan Peringkat Referral Sales
                </CardTitle>
                <CardDescription className="text-xs">
                  Peringkat staf aktif berdasarkan total lead masuk dan konversi
                  closing unit.
                </CardDescription>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {leaderboard.length} akun aktif
              </span>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="w-16 pl-5 text-xs">
                      Peringkat
                    </TableHead>
                    <TableHead className="text-xs">
                      Nama &amp; Kode Ref
                    </TableHead>
                    <TableHead className="text-right text-xs">
                      Total Lead
                    </TableHead>
                    <TableHead className="text-right text-xs">
                      Aktif Follow-Up
                    </TableHead>
                    <TableHead className="text-right text-xs">
                      Closing (Sold)
                    </TableHead>
                    <TableHead className="pr-5 text-right text-xs">
                      Konversi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaderboard.map((row, index) => {
                    const isCurrentUser = row.userId === session.userId;
                    const rank = index + 1;

                    return (
                      <TableRow
                        key={row.userId}
                        className={cn(
                          "border-border transition-colors",
                          isCurrentUser &&
                            "bg-primary/10 hover:bg-primary/15 shadow-[inset_3px_0_0_0_var(--primary)]"
                        )}
                      >
                        <TableCell className="pl-5 font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                          <span
                            className={cn(
                              "inline-flex h-6 w-6 items-center justify-center rounded-md border text-xs",
                              rank === 1
                                ? "border-primary/50 bg-primary/15 text-primary"
                                : "border-border bg-background text-foreground"
                            )}
                          >
                            {rank}
                          </span>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-foreground">
                              {row.name}
                            </span>
                            <span className="rh-panel-recessed rounded px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-foreground">
                              {row.referralCode}
                            </span>
                            {isCurrentUser && (
                              <Badge
                                variant="default"
                                className="h-4 rounded px-1.5 text-[10px] font-semibold uppercase"
                              >
                                Anda
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="text-right font-semibold tabular-nums text-foreground">
                          {row.totalLeads}
                        </TableCell>

                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {row.activeFollowUp}
                        </TableCell>

                        <TableCell className="text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {row.soldCount}
                        </TableCell>

                        <TableCell className="pr-5 text-right font-mono text-xs font-semibold tabular-nums text-foreground">
                          {row.conversionLabel}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Bottom Split: 5 Recent Leads + Quick Access */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 5 Recent Leads */}
        <Card className="rh-card-surface lg:col-span-8">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-semibold">
                  5 Lead Terbaru
                </CardTitle>
                <CardDescription className="text-xs">
                  {isAdmin
                    ? "Inquiry pembeli terbaru dari seluruh jalur promosi showroom."
                    : `Inquiry pembeli terbaru yang terhubung ke kode ${session.referralCode}.`}
                </CardDescription>
              </div>
              <Link
                href="/dashboard/leads"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardHeader>

          <CardContent className="divide-y divide-border p-0">
            {recentLeads.length > 0 ? (
              recentLeads.map((lead) => {
                const wasUpdatedAfterCreation =
                  lead.updatedAt.getTime() - lead.createdAt.getTime() > 60_000;

                return (
                  <div
                    key={lead.id}
                    className="flex flex-col gap-2.5 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {lead.buyerName || "Calon Pembeli"}
                        </p>
                        {lead.buyerCity && (
                          <span className="text-xs text-muted-foreground">
                            &bull; {lead.buyerCity}
                          </span>
                        )}
                        <span className="rh-panel-recessed rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-foreground">
                          {lead.referralCodeUsed}
                        </span>
                      </div>

                      <p className="truncate text-xs text-muted-foreground">
                        <span className="font-medium text-foreground/90">
                          {lead.car.title} ({lead.car.year})
                        </span>{" "}
                        &bull;{" "}
                        <span className="font-mono tabular-nums">
                          {lead.car.plateCode}
                        </span>{" "}
                        &bull; {formatSourceChannel(lead.sourceChannel)}
                      </p>

                      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-primary" />
                          <span>
                            Update: {formatDateTimeWIB(lead.updatedAt)}
                          </span>
                        </span>
                        {wasUpdatedAfterCreation && (
                          <span>
                            &bull; Masuk: {formatShortDate(lead.createdAt)}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 self-start sm:self-center">
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                          LEAD_STAGE_BADGE_CLASSES[lead.stage]
                        )}
                      >
                        {formatLeadStage(lead.stage)}
                      </Badge>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                Belum ada lead masuk untuk akun ini. Bagikan tautan unit dengan
                kode referral Anda melalui menu Toolkit Promosi.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Access Panel */}
        <Card className="rh-card-surface flex flex-col lg:col-span-4">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-base font-semibold">
              Akses Cepat
            </CardTitle>
            <CardDescription className="text-xs">
              Pintasan menuju modul operasional harian.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-3 pt-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="rh-panel-recessed group flex items-center justify-between gap-3 rounded-xl p-3.5 transition-colors hover:border-primary/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                        {action.label}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {action.description}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
