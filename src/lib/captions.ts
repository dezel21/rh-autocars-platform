import { calculateCredit } from "@/lib/credit";
import { normalizeReferralCode } from "@/lib/referral";

export interface CaptionCarInput {
  slug: string;
  title: string;
  brand: string;
  year: number;
  price: number;
  mileageKm: number;
  engineCc: number;
  transmission: "AUTOMATIC" | "MANUAL";
  fuelType: "PETROL" | "DIESEL" | "HYBRID";
  color: string;
  taxStatus: string;
  locationCity: string;
  description: string;
  inspectorNotes?: string | null;
  accidentFree: boolean;
  floodFree: boolean;
  documentsComplete: boolean;
}

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID");

function formatRupiah(amount: number): string {
  return idrFormatter.format(amount).replace(/\u00a0/g, " ");
}

function formatKm(km: number): string {
  return `${numberFormatter.format(km)} km`;
}

function formatCc(cc: number): string {
  return `${numberFormatter.format(cc)} cc`;
}

function formatTransmissionLabel(
  transmission: CaptionCarInput["transmission"]
): string {
  return transmission === "AUTOMATIC" ? "Otomatis (AT)" : "Manual (MT)";
}

function formatFuelLabel(fuelType: CaptionCarInput["fuelType"]): string {
  switch (fuelType) {
    case "HYBRID":
      return "Hybrid";
    case "DIESEL":
      return "Diesel";
    case "PETROL":
      return "Bensin";
  }
}

function summarizeShortText(text?: string | null, maxLength = 210): string {
  const cleaned = text?.replace(/\s+/g, " ").trim() ?? "";
  if (!cleaned) return "";
  if (cleaned.length <= maxLength) return cleaned;
  const cut = cleaned.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

function buildConditionBulletLines(car: CaptionCarInput): string[] {
  const bullets: string[] = [
    "- Mesin halus, responsif, dan kaki-kaki terawat siap luar kota",
  ];

  if (car.accidentFree && car.floodFree) {
    bullets.push("- Rangka dan bodi utuh, bebas bekas tabrak maupun banjir");
  } else {
    if (car.accidentFree) {
      bullets.push("- Struktur rangka dan bodi utuh, bebas bekas tabrak");
    }
    if (car.floodFree) {
      bullets.push("- Interior bersih dan kelistrikan bebas bekas banjir");
    }
  }

  if (car.documentsComplete) {
    bullets.push("- Dokumen STNK, BPKB, dan faktur asli lengkap siap cek");
  }

  return bullets;
}

export function buildPersonalReferralUrl(
  origin: string,
  slug: string,
  referralCode: string
): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const cleanCode = normalizeReferralCode(referralCode);
  return `${cleanOrigin}/cars/${slug}?ref=${cleanCode}`;
}

export function generateMarketplaceCaption(
  car: CaptionCarInput,
  referralUrl: string
): string {
  const creditEstimate = calculateCredit({
    carPrice: car.price,
    dpPercent: 25,
    tenorMonths: 60,
    scheme: "KONVENSIONAL",
  });

  const descriptionText = car.description.trim();
  const conditionNote = car.inspectorNotes?.trim() || "";

  const lines: string[] = [
    `DIJUAL: ${car.title} (${car.year}) — Unit Ready Stock Solo`,
    "",
    `Harga Tunai: ${formatRupiah(car.price)} (Nego sopan di lokasi)`,
    `Estimasi Kredit: DP murni mulai ${formatRupiah(creditEstimate.pureDp)} (25%) | Angsuran sekitar ${formatRupiah(creditEstimate.monthlyInstallment)}/bln (tenor 60 bln)`,
  ];

  if (descriptionText) {
    lines.push("", "Tentang Unit Ini:", descriptionText);
  }

  lines.push(
    "",
    "Spesifikasi Ringkas:",
    `- Tahun: ${car.year}`,
    `- Transmisi: ${formatTransmissionLabel(car.transmission)}`,
    `- Bahan Bakar: ${formatFuelLabel(car.fuelType)} (${formatCc(car.engineCc)})`,
    `- Kilometer: ${formatKm(car.mileageKm)}`,
    `- Warna: ${car.color}`,
    `- Status Pajak: ${car.taxStatus}`,
    `- Lokasi Unit: Showroom RH Autocars Solo (${car.locationCity})`,
    "",
    "Kelayakan & Kondisi Unit:",
    ...buildConditionBulletLines(car)
  );

  if (conditionNote) {
    lines.push(`- Catatan kondisi: ${conditionNote}`);
  }

  lines.push(
    "- Monggo boleh bawa mekanik pribadi untuk cek fisik langsung di showroom",
    "",
    "Alamat Showroom: Jl. Adi Sucipto, Colomadu, Karanganyar / Solo (Senin–Sabtu, 09.00–17.00 WIB).",
    "",
    "Cek galeri foto lengkap, atur simulasi kredit sendiri, atau langsung tanya unit via WhatsApp di tautan berikut:",
    referralUrl
  );

  return lines.join("\n");
}

export function generateTikTokCaption(
  car: CaptionCarInput,
  referralUrl: string
): string {
  const creditEstimate = calculateCredit({
    carPrice: car.price,
    dpPercent: 25,
    tenorMonths: 60,
    scheme: "KONVENSIONAL",
  });

  const shortDesc = summarizeShortText(car.description, 170);
  const shortCondition = summarizeShortText(car.inspectorNotes, 150);

  const lines: string[] = [
    `Ready stock di Solo: ${car.title} tahun ${car.year}, unit pilihan siap pakai luar kota.`,
  ];

  if (shortDesc) {
    lines.push("", shortDesc);
  }

  lines.push(
    "",
    `- ${formatTransmissionLabel(car.transmission)} | ${formatFuelLabel(car.fuelType)} | ${formatKm(car.mileageKm)}`,
    `- Harga tunai ${formatRupiah(car.price)} | Cicilan mulai ${formatRupiah(creditEstimate.monthlyInstallment)}/bln`
  );

  if (shortCondition) {
    lines.push(`- Catatan kondisi: ${shortCondition}`);
  } else {
    lines.push("- Bebas bekas tabrak & banjir, STNK dan BPKB lengkap");
  }

  lines.push(
    "",
    `Lihat foto lengkap & hitung simulasi DP di link berikut: ${referralUrl}`,
    "",
    "#mobilbekassolo #rhautocars #showroomsolo #mobilbekasberkualitas #jualbelimobilsolo"
  );

  return lines.join("\n");
}

export function generateFullDescriptionCaption(
  car: CaptionCarInput,
  referralUrl: string
): string {
  const credit48 = calculateCredit({
    carPrice: car.price,
    dpPercent: 25,
    tenorMonths: 48,
    scheme: "KONVENSIONAL",
  });
  const credit60 = calculateCredit({
    carPrice: car.price,
    dpPercent: 25,
    tenorMonths: 60,
    scheme: "KONVENSIONAL",
  });

  const descriptionText = car.description.trim();
  const conditionNote = car.inspectorNotes?.trim() || "";

  const lines: string[] = [
    `${car.title} (${car.year})`,
    "Showroom RH Autocars Solo — Specialist Premium Cars",
    "",
    "DESKRIPSI UNIT",
    descriptionText || "Unit pilihan siap pakai area Solo dan sekitarnya.",
    "",
    "SPESIFIKASI LENGKAP",
    `- Merek / Unit: ${car.brand} — ${car.title}`,
    `- Tahun Pembuatan: ${car.year}`,
    `- Transmisi: ${formatTransmissionLabel(car.transmission)}`,
    `- Bahan Bakar: ${formatFuelLabel(car.fuelType)}`,
    `- Kapasitas Mesin: ${formatCc(car.engineCc)}`,
    `- Jarak Tempuh: ${formatKm(car.mileageKm)}`,
    `- Warna Eksterior: ${car.color}`,
    `- Status Pajak: ${car.taxStatus}`,
    `- Lokasi Unit: ${car.locationCity}`,
    "",
    "KELAYAKAN & CATATAN KONDISI",
    ...buildConditionBulletLines(car),
  ];

  if (conditionNote) {
    lines.push(`- Catatan fisik aktual: ${conditionNote}`);
  }

  lines.push(
    "",
    "HARGA & ESTIMASI PEMBIAYAAN (INDIKATIF)",
    `- Harga Tunai: ${formatRupiah(car.price)}`,
    `- Estimasi DP Murni (25%): ${formatRupiah(credit48.pureDp)}`,
    `- Estimasi Total DP Pertama (ADDM, 48 bln): ${formatRupiah(credit48.estimatedTotalDp)}`,
    `- Estimasi Angsuran 48 Bulan: ${formatRupiah(credit48.monthlyInstallment)}/bln`,
    `- Estimasi Angsuran 60 Bulan: ${formatRupiah(credit60.monthlyInstallment)}/bln`,
    "(Tersedia pilihan skema Konvensional maupun Syariah, angka bersifat estimasi sebelum survei leasing.)",
    "",
    "LOKASI SHOWROOM & CEK UNIT",
    "RH Autocars Solo — Jl. Adi Sucipto, Colomadu, Karanganyar / Solo",
    "Jam Buka: Senin – Sabtu, 09.00 – 17.00 WIB (Minggu dengan janji temu)",
    "",
    "INFO DETAIL & TANYA UNIT VIA WHATSAPP",
    referralUrl
  );

  return lines.join("\n");
}

// Backwards-compatible aliases
export const buildFacebookMarketplaceCaption = generateMarketplaceCaption;
export const buildTikTokCaption = generateTikTokCaption;
