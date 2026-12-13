import {
  CarStatus,
  ConditionGrade,
  FuelType,
  LeadStage,
  Transmission,
} from "@prisma/client";
export { cn } from "cn";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID");

export function formatIDR(amount: number): string {
  return idrFormatter.format(amount).replace(/\u00a0/g, " ");
}

export function formatMileage(km: number): string {
  return `${numberFormatter.format(km)} km`;
}

export function formatEngineCc(cc: number): string {
  return `${numberFormatter.format(cc)} cc`;
}

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const dateTimeWibFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

export function formatShortDate(date: Date | string): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  return shortDateFormatter.format(parsed);
}

export function formatDateTimeWIB(date: Date | string): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  return `${dateTimeWibFormatter.format(parsed)} WIB`;
}

/**
 * Indicative starting monthly installment for catalog cards.
 * Default assumption: 25% DP, 60-month tenor, 7.8% flat annual rate.
 */
export function estimateStartingMonthlyInstallment(
  carPrice: number,
  dpPercent = 25,
  tenorMonths = 60,
  annualRate = 0.078
): number {
  const pureDp = Math.round(carPrice * (dpPercent / 100));
  const principal = carPrice - pureDp;
  const totalInterest = Math.round(principal * annualRate * (tenorMonths / 12));
  return Math.round((principal + totalInterest) / tenorMonths);
}

export function formatTransmission(transmission: Transmission): string {
  return transmission === Transmission.AUTOMATIC ? "Otomatis" : "Manual";
}

export function formatFuelType(fuelType: FuelType): string {
  switch (fuelType) {
    case FuelType.HYBRID:
      return "Hybrid";
    case FuelType.DIESEL:
      return "Diesel";
    case FuelType.PETROL:
      return "Bensin";
  }
}

export function formatCarStatus(status: CarStatus): string {
  switch (status) {
    case CarStatus.AVAILABLE:
      return "Tersedia";
    case CarStatus.BOOKED:
      return "Booked";
    case CarStatus.SOLD:
      return "Terjual";
  }
}

export function formatConditionGrade(grade: ConditionGrade): string {
  switch (grade) {
    case ConditionGrade.A_PLUS:
      return "A+";
    case ConditionGrade.A:
      return "A";
    case ConditionGrade.B_PLUS:
      return "B+";
  }
}

export function formatLeadStage(stage: LeadStage): string {
  switch (stage) {
    case LeadStage.NEW:
      return "Baru";
    case LeadStage.CONTACTED:
      return "Dihubungi";
    case LeadStage.SURVEY:
      return "Survei";
    case LeadStage.BOOKED:
      return "Booked";
    case LeadStage.SOLD:
      return "Sold";
    case LeadStage.LOST:
      return "Batal";
  }
}

export function formatSourceChannel(channel: string): string {
  switch (channel.toUpperCase()) {
    case "TIKTOK":
      return "TikTok";
    case "FB_MARKETPLACE":
      return "FB Marketplace";
    case "WEB_DIRECT":
      return "Website";
    default:
      return channel;
  }
}
