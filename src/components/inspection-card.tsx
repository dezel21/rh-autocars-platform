import { ConditionGrade } from "@prisma/client";
import {
  AlertCircle,
  Armchair,
  CalendarCheck,
  CarFront,
  CheckCircle2,
  Cog,
  Droplets,
  FileCheck2,
  Gauge,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatConditionGrade, formatShortDate } from "@/lib/utils";

export interface InspectionReportData {
  overallGrade: ConditionGrade;
  engineScore: number;
  undercarriageScore: number;
  exteriorScore: number;
  interiorScore: number;
  floodFree: boolean;
  accidentFree: boolean;
  documentsComplete: boolean;
  inspectorNotes: string;
  inspectedAt: Date | string;
}

interface InspectionCardProps {
  report: InspectionReportData;
}

function getScoreStatusLabel(score: number): string {
  if (score >= 92) return "Sangat Baik";
  if (score >= 85) return "Baik";
  return "Layak Pakai";
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, score));
}

export function InspectionCard({ report }: InspectionCardProps) {
  const numericSectors = [
    {
      key: "engine",
      number: "01",
      label: "Mesin & Transmisi",
      score: clampScore(report.engineScore),
      icon: Cog,
      subBadge: null as string | null,
      subBadgeOk: true,
    },
    {
      key: "undercarriage",
      number: "02",
      label: "Kaki-Kaki & Suspensi",
      score: clampScore(report.undercarriageScore),
      icon: Gauge,
      subBadge: null as string | null,
      subBadgeOk: true,
    },
    {
      key: "exterior",
      number: "03",
      label: "Eksterior & Struktur",
      score: clampScore(report.exteriorScore),
      icon: CarFront,
      subBadge: report.accidentFree
        ? "Bebas Tabrak"
        : "Ada Catatan Struktur",
      subBadgeOk: report.accidentFree,
    },
    {
      key: "interior",
      number: "04",
      label: "Interior & Kelistrikan",
      score: clampScore(report.interiorScore),
      icon: Armchair,
      subBadge: null as string | null,
      subBadgeOk: true,
    },
  ];

  const verificationSectors = [
    {
      key: "flood",
      number: "05",
      label: "Riwayat Bebas Banjir",
      passed: report.floodFree,
      passedText: "Terverifikasi bebas bekas banjir",
      failedText: "Memerlukan pengecekan lanjutan",
      icon: Droplets,
    },
    {
      key: "documents",
      number: "06",
      label: "Kelengkapan Dokumen",
      passed: report.documentsComplete,
      passedText: "STNK, BPKB, Faktur & Kunci Cadangan lengkap",
      failedText: "Sebagian dokumen dalam proses kelengkapan",
      icon: FileCheck2,
    },
  ];

  const averageScore = Math.round(
    (clampScore(report.engineScore) +
      clampScore(report.undercarriageScore) +
      clampScore(report.exteriorScore) +
      clampScore(report.interiorScore)) /
      4
  );

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary">
              <ShieldCheck className="h-4 w-4" />
              <span>SOP Inspeksi Showroom Solo</span>
            </div>
            <CardTitle className="text-lg font-semibold tracking-tight">
              Laporan Inspeksi 6 Sektor
            </CardTitle>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
              <CalendarCheck className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Diperiksa pada {formatShortDate(report.inspectedAt)}</span>
              <span>&bull;</span>
              <span>Rata-rata skor {averageScore}/100</span>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start">
            <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Grade Kondisi
              </span>
              <span className="text-base font-bold tabular-nums text-primary">
                {formatConditionGrade(report.overallGrade)}
              </span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        {/* Sectors 01 - 04: Numeric Scores with Progress Bars */}
        <div className="grid gap-4 sm:grid-cols-2">
          {numericSectors.map((sector) => {
            const Icon = sector.icon;
            return (
              <div
                key={sector.key}
                className="rounded-lg border border-border bg-background p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
                      {sector.number}
                    </span>
                    <Icon className="h-4 w-4 shrink-0 text-primary" />
                    <span className="text-sm font-medium text-foreground">
                      {sector.label}
                    </span>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-foreground">
                    {sector.score}
                    <span className="text-xs font-normal text-muted-foreground">
                      /100
                    </span>
                  </span>
                </div>

                {/* Clean 1px-framed progress track */}
                <div
                  className="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary"
                  role="progressbar"
                  aria-valuenow={sector.score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Skor ${sector.label}`}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${sector.score}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">
                    {getScoreStatusLabel(sector.score)}
                  </span>
                  {sector.subBadge && (
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 rounded px-1.5 text-[11px]",
                        sector.subBadgeOk
                          ? "border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                          : "border-destructive/40 bg-destructive/10 text-destructive"
                      )}
                    >
                      {sector.subBadge}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sectors 05 - 06: Flood-Free & Document Verification */}
        <div className="grid gap-4 sm:grid-cols-2">
          {verificationSectors.map((sector) => {
            const Icon = sector.icon;
            return (
              <div
                key={sector.key}
                className="flex items-start gap-3 rounded-lg border border-border bg-background p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      <span className="mr-1.5 font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
                        {sector.number}
                      </span>
                      {sector.label}
                    </p>
                    {sector.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {sector.passed ? sector.passedText : sector.failedText}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Inspector Notes */}
        <div className="rounded-lg border border-border bg-background p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Catatan Inspektur
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
            {report.inspectorNotes}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
