export const REFERRAL_COOKIE_NAME = "rh_ref_code";
export const REFERRAL_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const DEFAULT_REFERRAL_CODE = "DIRECT";
export const REFERRAL_RESET_CODES = new Set(["DIRECT", "CLEAR"]);
export const DEFAULT_SHOWROOM_WA_NUMBER = "6281200000000";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatRupiah(amount: number): string {
  return idrFormatter.format(amount).replace(/\u00a0/g, " ");
}

/**
 * Strips non-alphanumeric characters, uppercases, and truncates to 20 chars.
 * Returns null if the resulting code is empty.
 */
export function sanitizeReferralCode(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 20);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Returns true when ?ref=DIRECT or ?ref=CLEAR is passed to reset attribution.
 */
export function isReferralResetCode(raw?: string | null): boolean {
  const cleaned = sanitizeReferralCode(raw);
  return cleaned !== null && REFERRAL_RESET_CODES.has(cleaned);
}

/**
 * Normalizes a referral code into uppercase A-Z0-9 (max 20 chars),
 * falling back to "DIRECT" when empty, invalid, or a reset keyword ("CLEAR").
 */
export function normalizeReferralCode(raw?: string | null): string {
  const cleaned = sanitizeReferralCode(raw);
  if (!cleaned || REFERRAL_RESET_CODES.has(cleaned)) {
    return DEFAULT_REFERRAL_CODE;
  }
  return cleaned;
}

/**
 * Reads and normalizes `rh_ref_code` from a Cookie header or document.cookie string.
 * Always defaults to "DIRECT" when no valid cookie is present.
 */
export function readReferralCodeFromCookieHeader(
  cookieHeader?: string | null
): string {
  if (!cookieHeader) return DEFAULT_REFERRAL_CODE;
  const entries = cookieHeader.split(";");
  for (const entry of entries) {
    const [rawKey, ...rest] = entry.split("=");
    if (rawKey?.trim() === REFERRAL_COOKIE_NAME) {
      const rawValue = rest.join("=").trim();
      try {
        return normalizeReferralCode(decodeURIComponent(rawValue));
      } catch {
        return normalizeReferralCode(rawValue);
      }
    }
  }
  return DEFAULT_REFERRAL_CODE;
}

export function sanitizeWhatsAppNumber(raw?: string | null): string {
  if (!raw) return DEFAULT_SHOWROOM_WA_NUMBER;
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 8 ? digits : DEFAULT_SHOWROOM_WA_NUMBER;
}

export interface WhatsAppLeadParams {
  carTitle: string;
  carYear: number;
  plateCode: string;
  carPrice: number;
  salesCode?: string | null;
  simulationSummary?: string | null;
  buyerName?: string | null;
  buyerCity?: string | null;
  whatsappNumber?: string | null;
}

/**
 * Builds the plain-text WhatsApp inquiry message for RH Autocars Solo.
 */
export function buildWhatsAppLeadMessage(params: WhatsAppLeadParams): string {
  const refCode = normalizeReferralCode(params.salesCode);
  const buyerName = params.buyerName?.trim() || "";
  const buyerCity = params.buyerCity?.trim() || "";
  const simulationSummary = params.simulationSummary?.trim() || "";

  const lines: string[] = [
    "Halo RH Autocars Solo, saya tertarik dengan unit berikut:",
    `- Unit: ${params.carTitle} (${params.carYear})`,
    `- Kode Plat: ${params.plateCode}`,
    `- Harga Tunai: ${formatRupiah(params.carPrice)}`,
  ];

  if (simulationSummary) {
    lines.push(`- Simulasi Kredit: ${simulationSummary}`);
  }

  if (buyerName || buyerCity) {
    const buyerDetail =
      buyerName && buyerCity
        ? `${buyerName} (${buyerCity})`
        : buyerName || buyerCity;
    lines.push(`- Pembeli: ${buyerDetail}`);
  }

  lines.push("");
  lines.push(
    "Mohon informasi ketersediaan unit dan jadwal cek fisik di showroom."
  );
  lines.push(`[Ref: ${refCode}]`);

  return lines.join("\n");
}

/**
 * Builds the formatted https://wa.me/<NUMBER>?text=<ENCODED_TEXT> URL.
 */
export function buildWhatsAppLeadUrl(params: WhatsAppLeadParams): string {
  const waNumber = sanitizeWhatsAppNumber(
    params.whatsappNumber ?? process.env.NEXT_PUBLIC_SHOWROOM_WA_NUMBER
  );
  const message = buildWhatsAppLeadMessage(params);
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}
