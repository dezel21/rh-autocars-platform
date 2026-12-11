"use client";

import * as React from "react";
import { Calculator, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import {
  calculateCredit,
  DEFAULT_FINANCING_RATES,
  DP_QUICK_PRESETS,
  MAX_DP_PERCENT,
  MIN_DP_PERCENT,
  TENOR_OPTIONS,
  type CreditCalculationResult,
  type FinancingRates,
  type FinancingScheme,
  type TenorMonths,
} from "@/lib/credit";
import { cn, formatIDR } from "@/lib/utils";

export const CREDIT_SIMULATION_CHANGE_EVENT = "rh:credit-simulation-change";

let latestCreditSimulation: CreditCalculationResult | null = null;

export function getLatestCreditSimulation(): CreditCalculationResult | null {
  return latestCreditSimulation;
}

interface CreditCalculatorProps {
  carPrice: number;
  rates?: FinancingRates;
  defaultDpPercent?: number;
  defaultTenorMonths?: TenorMonths;
  defaultScheme?: FinancingScheme;
  onSimulationChange?: (result: CreditCalculationResult) => void;
}

export function CreditCalculator({
  carPrice,
  rates = DEFAULT_FINANCING_RATES,
  defaultDpPercent = 25,
  defaultTenorMonths = 48,
  defaultScheme = "KONVENSIONAL",
  onSimulationChange,
}: CreditCalculatorProps) {
  const [scheme, setScheme] = React.useState<FinancingScheme>(defaultScheme);
  const [dpPercent, setDpPercent] = React.useState<number>(defaultDpPercent);
  const [tenorMonths, setTenorMonths] =
    React.useState<TenorMonths>(defaultTenorMonths);

  const result = React.useMemo(
    () =>
      calculateCredit({
        carPrice,
        dpPercent,
        tenorMonths,
        scheme,
        rates,
      }),
    [carPrice, dpPercent, tenorMonths, scheme, rates]
  );

  React.useEffect(() => {
    latestCreditSimulation = result;
    onSimulationChange?.(result);

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<CreditCalculationResult>(
          CREDIT_SIMULATION_CHANGE_EVENT,
          {
            detail: result,
          }
        )
      );
    }
  }, [result, onSimulationChange]);

  return (
    <Card
      className="border-border bg-card"
      data-simulation-summary={result.summaryText}
    >
      <CardHeader className="border-b border-border pb-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Calculator className="h-4 w-4 text-primary" />
            <span>Simulasi Kredit</span>
          </CardTitle>
          <Badge variant="outline" className="text-[11px] tabular-nums">
            Flat {result.annualRatePct.toFixed(1).replace(".", ",")}%/thn
          </Badge>
        </div>
        <CardDescription>
          Sesuaikan skema pembiayaan, persentase uang muka, dan tenor untuk
          menghitung estimasi angsuran.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Financing Scheme Toggle */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Skema Pembiayaan
          </p>
          <div
            role="radiogroup"
            aria-label="Pilih skema pembiayaan"
            className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-background p-1"
          >
            {(
              [
                { value: "KONVENSIONAL", label: "Konvensional" },
                { value: "SYARIAH", label: "Syariah" },
              ] as const
            ).map((option) => {
              const isSelected = scheme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setScheme(option.value)}
                  className={cn(
                    "rounded-md px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Down Payment (DP) Slider & Presets */}
        <div className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="credit-dp-slider"
              className="text-xs font-medium text-muted-foreground"
            >
              Uang Muka (DP Murni)
            </label>
            <div className="text-right tabular-nums">
              <span className="text-sm font-bold text-primary">
                {result.dpPercent}%
              </span>
              <span className="ml-1.5 text-xs font-medium text-foreground">
                ({formatIDR(result.pureDp)})
              </span>
            </div>
          </div>

          <Slider
            id="credit-dp-slider"
            value={[dpPercent]}
            min={MIN_DP_PERCENT}
            max={MAX_DP_PERCENT}
            step={1}
            onValueChange={(val) => {
              const next = Array.isArray(val) ? val[0] : val;
              if (typeof next === "number") {
                setDpPercent(next);
              }
            }}
            aria-label="Persentase uang muka"
          />

          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {DP_QUICK_PRESETS.map((preset) => {
              const isSelected = dpPercent === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDpPercent(preset)}
                  className={cn(
                    "rounded-md border px-2 py-1.5 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-primary bg-primary/15 text-primary font-semibold"
                      : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {preset}%
                </button>
              );
            })}
          </div>
        </div>

        {/* Tenor Selector */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Tenor Pembiayaan (Bulan)
          </p>
          <div
            role="radiogroup"
            aria-label="Pilih tenor pembiayaan"
            className="grid grid-cols-5 gap-1.5"
          >
            {TENOR_OPTIONS.map((tenor) => {
              const isSelected = tenorMonths === tenor;
              return (
                <button
                  key={tenor}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setTenorMonths(tenor)}
                  className={cn(
                    "rounded-md border px-2 py-2 text-center text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground font-semibold"
                      : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {tenor}
                </button>
              );
            })}
          </div>
        </div>

        {/* Simulation Summary Breakdown */}
        <div className="space-y-3 rounded-lg border border-border bg-background p-4">
          <div className="border-b border-border pb-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Estimasi Angsuran / Bulan
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-primary">
              {formatIDR(result.monthlyInstallment)}
              <span className="ml-1 text-xs font-medium text-muted-foreground">
                /bln
              </span>
            </p>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <dt className="text-muted-foreground">
                Estimasi Total DP Pertama (ADDM)
                <span className="block text-[11px] text-muted-foreground/80">
                  DP murni + estimasi admin/asuransi + angsuran ke-1
                </span>
              </dt>
              <dd className="shrink-0 font-semibold tabular-nums text-foreground">
                {formatIDR(result.estimatedTotalDp)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Pokok Pembiayaan</dt>
              <dd className="font-semibold tabular-nums text-foreground">
                {formatIDR(result.principal)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">
                Estimasi Admin &amp; Asuransi
              </dt>
              <dd className="font-medium tabular-nums text-foreground/90">
                {formatIDR(result.adminAndInsuranceBuffer)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Financing Decision Helper Note */}
        <div className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="leading-relaxed text-foreground/90">
            {result.recommendationNote}
          </p>
        </div>

        {/* Mandatory Non-Binding Disclaimer */}
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Angka di atas merupakan estimasi simulasi indikatif sebelum survei
          leasing rekanan.
        </p>
      </CardContent>
    </Card>
  );
}
