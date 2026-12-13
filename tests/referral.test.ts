import { describe, expect, it } from "vitest";
import {
  buildWhatsAppLeadMessage,
  buildWhatsAppLeadUrl,
  DEFAULT_REFERRAL_CODE,
  DEFAULT_SHOWROOM_WA_NUMBER,
  isReferralResetCode,
  normalizeReferralCode,
  readReferralCodeFromCookieHeader,
  sanitizeReferralCode,
} from "@/lib/referral";

describe("referral attribution helpers", () => {
  it("normalizes referral codes to uppercase alphanumeric A-Z0-9 (max 20 chars)", () => {
    expect(normalizeReferralCode("masdul")).toBe("MASDUL");
    expect(normalizeReferralCode("  sales-01!  ")).toBe("SALES01");
    expect(normalizeReferralCode("AbC_1234567890_XYZ_99999")).toBe(
      "ABC1234567890XYZ9999"
    );
    expect(normalizeReferralCode("AbC_1234567890_XYZ_99999").length).toBe(20);
  });

  it("falls back to DIRECT when referral code is empty, null, undefined, or non-alphanumeric", () => {
    expect(normalizeReferralCode(undefined)).toBe(DEFAULT_REFERRAL_CODE);
    expect(normalizeReferralCode(null)).toBe(DEFAULT_REFERRAL_CODE);
    expect(normalizeReferralCode("")).toBe(DEFAULT_REFERRAL_CODE);
    expect(normalizeReferralCode("   ")).toBe(DEFAULT_REFERRAL_CODE);
    expect(normalizeReferralCode("---!!!@@@")).toBe(DEFAULT_REFERRAL_CODE);
    expect(normalizeReferralCode("CLEAR")).toBe(DEFAULT_REFERRAL_CODE);
    expect(normalizeReferralCode("direct")).toBe(DEFAULT_REFERRAL_CODE);
    expect(isReferralResetCode("DIRECT")).toBe(true);
    expect(isReferralResetCode("clear")).toBe(true);
    expect(isReferralResetCode("MASDUL")).toBe(false);
    expect(sanitizeReferralCode("---!!!")).toBeNull();
  });

  it("extracts and normalizes rh_ref_code from Cookie header strings", () => {
    expect(
      readReferralCodeFromCookieHeader("theme=dark; rh_ref_code=masdul; foo=bar")
    ).toBe("MASDUL");
    expect(
      readReferralCodeFromCookieHeader("theme=dark; rh_ref_code=sales-02")
    ).toBe("SALES02");
    expect(readReferralCodeFromCookieHeader("theme=dark; other=1")).toBe(
      DEFAULT_REFERRAL_CODE
    );
    expect(readReferralCodeFromCookieHeader("")).toBe(DEFAULT_REFERRAL_CODE);
  });

  it("builds a clean WhatsApp message and encoded URL including simulation summary and buyer info", () => {
    const url = buildWhatsAppLeadUrl({
      carTitle: "Toyota Innova Reborn 2.4 V Diesel",
      carYear: 2022,
      plateCode: "AD 1002 XX",
      carPrice: 378_000_000,
      salesCode: "masdul",
      simulationSummary:
        "Konvensional | DP 25% | Tenor 48 bln | Est. Rp 7.749.000/bln",
      buyerName: "Budi Santoso",
      buyerCity: "Solo",
      whatsappNumber: "6281200000000",
    });

    expect(url.startsWith(`https://wa.me/${DEFAULT_SHOWROOM_WA_NUMBER}?text=`)).toBe(
      true
    );

    const parsedUrl = new URL(url);
    const decodedText = parsedUrl.searchParams.get("text") ?? "";

    expect(decodedText).toContain("RH Autocars Solo");
    expect(decodedText).toContain("Toyota Innova Reborn 2.4 V Diesel (2022)");
    expect(decodedText).toContain("AD 1002 XX");
    expect(decodedText).toContain("Rp 378.000.000");
    expect(decodedText).toContain(
      "Simulasi Kredit: Konvensional | DP 25% | Tenor 48 bln | Est. Rp 7.749.000/bln"
    );
    expect(decodedText).toContain("Pembeli: Budi Santoso (Solo)");
    expect(decodedText).toContain("[Ref: MASDUL]");
  });

  it("omits optional lines and defaults attribution tag to [Ref: DIRECT] when absent", () => {
    const message = buildWhatsAppLeadMessage({
      carTitle: "Honda Civic RS 1.5 Turbo",
      carYear: 2022,
      plateCode: "AD 1006 XX",
      carPrice: 455_000_000,
      salesCode: "",
    });

    expect(message).not.toContain("Simulasi Kredit:");
    expect(message).not.toContain("Pembeli:");
    expect(message).toContain("[Ref: DIRECT]");
  });
});
