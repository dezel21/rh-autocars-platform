export type FinancingScheme = "KONVENSIONAL" | "SYARIAH";
export type TenorMonths = 12 | 24 | 36 | 48 | 60;

export const TENOR_OPTIONS: readonly TenorMonths[] = [
  12, 24, 36, 48, 60,
] as const;

export const DP_QUICK_PRESETS: readonly number[] = [
  15, 20, 25, 30, 40, 50,
] as const;

export const MIN_DP_PERCENT = 15;
export const MAX_DP_PERCENT = 50;

export interface FinancingRates {
  conventionalRatePct: number;
  syariahRatePct: number;
  adminBufferPct: number;
}

export const DEFAULT_FINANCING_RATES: FinancingRates = {
  conventionalRatePct: 7.8,
  syariahRatePct: 8.2,
  adminBufferPct: 3.5,
};

export interface CreditCalculationInput {
  carPrice: number;
  dpPercent: number;
  tenorMonths: TenorMonths;
  scheme: FinancingScheme;
  rates?: Partial<FinancingRates>;
}

export interface CreditCalculationResult {
  carPrice: number;
  dpPercent: number;
  tenorMonths: TenorMonths;
  scheme: FinancingScheme;
  pureDp: number;
  adminAndInsuranceBuffer: number;
  principal: number;
  annualRatePct: number;
  totalInterest: number;
  monthlyInstallment: number;
  estimatedTotalDp: number;
  recommendationNote: string;
  summaryText: string;
}

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatRupiah(amount: number): string {
  return idrFormatter.format(amount).replace(/\u00a0/g, " ");
}

export function clampDpPercent(dpPercent: number): number {
  if (!Number.isFinite(dpPercent)) return 25;
  return Math.min(MAX_DP_PERCENT, Math.max(MIN_DP_PERCENT, Math.round(dpPercent)));
}

export function formatSchemeLabel(scheme: FinancingScheme): string {
  return scheme === "SYARIAH" ? "Syariah" : "Konvensional";
}

export function getFinancingRecommendationNote(
  dpPercent: number,
  tenorMonths: TenorMonths,
  scheme: FinancingScheme
): string {
  let baseNote: string;

  if (dpPercent >= 35 && tenorMonths <= 36) {
    baseNote =
      "Porsi DP besar dengan tenor pendek menjaga beban margin tetap rendah dan umumnya mempercepat persetujuan leasing.";
  } else if (dpPercent <= 20 && tenorMonths >= 48) {
    baseNote =
      "DP awal lebih ringan, namun akumulasi bunga lebih tinggi. Pertimbangkan menaikkan DP ke 25%–30% agar angsuran lebih efisien.";
  } else if (tenorMonths === 36 || tenorMonths === 48) {
    baseNote =
      "Tenor 36–48 bulan umumnya paling seimbang antara besaran angsuran bulanan dan efisiensi total pembiayaan.";
  } else if (tenorMonths <= 24) {
    baseNote =
      "Tenor pendek 12–24 bulan ideal untuk pelunasan cepat dengan total bunga minimal.";
  } else {
    baseNote =
      "Tenor 60 bulan memberikan cicilan bulanan paling ringan untuk menjaga kelonggaran arus kas bulanan.";
  }

  if (scheme === "SYARIAH") {
    return `${baseNote} Skema Syariah menggunakan margin tetap yang disepakati sejak awal akad.`;
  }

  return baseNote;
}

export function formatCreditSummaryText(params: {
  scheme: FinancingScheme;
  dpPercent: number;
  tenorMonths: TenorMonths;
  monthlyInstallment: number;
}): string {
  const schemeLabel = formatSchemeLabel(params.scheme);
  return `${schemeLabel} | DP ${params.dpPercent}% | Tenor ${params.tenorMonths} bln | Est. ${formatRupiah(params.monthlyInstallment)}/bln`;
}

/**
 * Flat-rate automotive credit simulation (ADDM — Angsuran Dibayar Di Muka).
 */
export function calculateCredit(
  input: CreditCalculationInput
): CreditCalculationResult {
  if (!Number.isFinite(input.carPrice) || input.carPrice <= 0) {
    throw new Error("carPrice must be a positive number");
  }

  const carPrice = Math.round(input.carPrice);
  const dpPercent = clampDpPercent(input.dpPercent);
  const tenorMonths = input.tenorMonths;
  const scheme = input.scheme;

  const conventionalRatePct =
    input.rates?.conventionalRatePct ??
    DEFAULT_FINANCING_RATES.conventionalRatePct;
  const syariahRatePct =
    input.rates?.syariahRatePct ?? DEFAULT_FINANCING_RATES.syariahRatePct;
  const adminBufferPct =
    input.rates?.adminBufferPct ?? DEFAULT_FINANCING_RATES.adminBufferPct;

  const annualRatePct =
    scheme === "SYARIAH" ? syariahRatePct : conventionalRatePct;
  const annualRate = annualRatePct / 100;

  const pureDp = Math.round(carPrice * (dpPercent / 100));
  const principal = carPrice - pureDp;
  const totalInterest = Math.round(principal * annualRate * (tenorMonths / 12));
  const monthlyInstallment = Math.round((principal + totalInterest) / tenorMonths);
  const adminAndInsuranceBuffer = Math.round(carPrice * (adminBufferPct / 100));
  const estimatedTotalDp = pureDp + adminAndInsuranceBuffer + monthlyInstallment;

  const recommendationNote = getFinancingRecommendationNote(
    dpPercent,
    tenorMonths,
    scheme
  );

  const summaryText = formatCreditSummaryText({
    scheme,
    dpPercent,
    tenorMonths,
    monthlyInstallment,
  });

  return {
    carPrice,
    dpPercent,
    tenorMonths,
    scheme,
    pureDp,
    adminAndInsuranceBuffer,
    principal,
    annualRatePct,
    totalInterest,
    monthlyInstallment,
    estimatedTotalDp,
    recommendationNote,
    summaryText,
  };
}
