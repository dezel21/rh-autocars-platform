import { ConditionGrade } from "@prisma/client";
import {
  AlertCircle,
  Armchair,
  CalendarCheck,
  CarFront,
  CheckCircle2,
  Cog,
  FileCheck2,
  Gauge,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatShortDate } from "@/lib/utils";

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

export function InspectionCard({ report }: InspectionCardProps) {
  const enginePassed = report.engineScore >= 85;
  const undercarriagePassed = report.undercarriageScore >= 85;

  const conditionChecks = [
    {
      key: "engine",
      label: "Mesin & Transmisi",
      statusText: enginePassed ? "Responsif & Terawat" : "Berfungsi Normal",
      passed: enginePassed,
      icon: Cog,
    },
    {
      key: "undercarriage",
      label: "Kaki-Kaki & Suspensi",
      statusText: undercarriagePassed ? "Stabil & Senyap" : "Layak Pakai",
      passed: undercarriagePassed,
      icon: Gauge,
    },
    {
      key: "structure",
      label: "Struktur Rangka & Bodi",
      statusText: report.accidentFree
        ? "Bebas Bekas Tabrak"
        : "Ada Catatan Perbaikan Bodi",
      passed: report.accidentFree,
      icon: CarFront,
    },
    {
      key: "interior",
      label: "Interior & Kelistrikan",
      statusText: report.floodFree
        ? "Bebas Bekas Banjir"
        : "Perlu Pengecekan Ulang",
      passed: report.floodFree,
      icon: Armchair,
    },
    {
      key: "documents",
      label: "Kelengkapan Dokumen",
      statusText: report.documentsComplete
        ? "STNK, BPKB & Faktur Lengkap"
        : "Dokumen Dalam Proses",
      passed: report.documentsComplete,
      icon: FileCheck2,
    },
  ];

  const allVerified = conditionChecks.every((item) => item.passed);

  return (
    <Card className="rh-card-surface">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <ShieldCheck className="h-4 w-4" />
              <span>Verifikasi Kondisi Showroom</span>
            </div>
            <CardTitle className="text-lg font-semibold tracking-tight">
              Kelayakan &amp; Kondisi Unit
            </CardTitle>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
              <CalendarCheck className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Dicek terakhir pada {formatShortDate(report.inspectedAt)}</span>
            </p>
          </div>

          <Badge
            variant="outline"
            className="self-start gap-1.5 rounded-md border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{allVerified ? "Siap Pakai" : "Terverifikasi"}</span>
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* 5 Qualitative Condition Checkpoints */}
        <ul className="grid gap-3 sm:grid-cols-2">
          {conditionChecks.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.key}
                className="rh-panel-recessed flex items-start gap-3 rounded-lg p-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {item.label}
                    </p>
                    {item.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    )}
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {item.statusText}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Qualitative Condition Notes */}
        <div className="rh-panel-recessed rounded-lg p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Catatan Kondisi Unit
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
            {report.inspectorNotes}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
