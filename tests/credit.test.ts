import { describe, expect, it } from "vitest";
import {
  calculateCredit,
  clampDpPercent,
  DEFAULT_FINANCING_RATES,
  TENOR_OPTIONS,
} from "@/lib/credit";

describe("calculateCredit", () => {
  it("computes accurate flat-rate Konvensional figures (ADDM) at 25% DP and 48-month tenor", () => {
    const carPrice = 400_000_000;
    const result = calculateCredit({
      carPrice,
      dpPercent: 25,
      tenorMonths: 48,
      scheme: "KONVENSIONAL",
    });

    // pureDp = 25% of 400M = 100,000,000
    // principal = 300,000,000
    // annualRate = 7.8%, 4 years => totalInterest = 300M * 0.078 * 4 = 93,600,000
    // monthlyInstallment = (300M + 93.6M) / 48 = 8,200,000
    // adminAndInsuranceBuffer = 3.5% of 400M = 14,000,000
    // estimatedTotalDp = 100M + 14M + 8.2M = 122,200,000
    expect(result.pureDp).toBe(100_000_000);
    expect(result.principal).toBe(300_000_000);
    expect(result.annualRatePct).toBe(DEFAULT_FINANCING_RATES.conventionalRatePct);
    expect(result.totalInterest).toBe(93_600_000);
    expect(result.monthlyInstallment).toBe(8_200_000);
    expect(result.adminAndInsuranceBuffer).toBe(14_000_000);
    expect(result.estimatedTotalDp).toBe(122_200_000);
    expect(result.summaryText).toBe(
      "Konvensional | DP 25% | Tenor 48 bln | Est. Rp 8.200.000/bln"
    );
  });

  it("handles minimum (15%) and maximum (50%) DP boundaries and clamps out-of-range inputs", () => {
    const carPrice = 300_000_000;

    const minDp = calculateCredit({
      carPrice,
      dpPercent: 15,
      tenorMonths: 36,
      scheme: "KONVENSIONAL",
    });
    const belowMinDp = calculateCredit({
      carPrice,
      dpPercent: 5,
      tenorMonths: 36,
      scheme: "KONVENSIONAL",
    });
    expect(minDp.dpPercent).toBe(15);
    expect(minDp.pureDp).toBe(45_000_000);
    expect(belowMinDp.dpPercent).toBe(15);
    expect(belowMinDp.monthlyInstallment).toBe(minDp.monthlyInstallment);

    const maxDp = calculateCredit({
      carPrice,
      dpPercent: 50,
      tenorMonths: 36,
      scheme: "KONVENSIONAL",
    });
    const aboveMaxDp = calculateCredit({
      carPrice,
      dpPercent: 75,
      tenorMonths: 36,
      scheme: "KONVENSIONAL",
    });
    expect(maxDp.dpPercent).toBe(50);
    expect(maxDp.pureDp).toBe(150_000_000);
    expect(aboveMaxDp.dpPercent).toBe(50);
    expect(aboveMaxDp.monthlyInstallment).toBe(maxDp.monthlyInstallment);

    expect(clampDpPercent(Number.NaN)).toBe(25);
  });

  it("applies distinct rates for KONVENSIONAL (7.8%) vs SYARIAH (8.2%)", () => {
    const carPrice = 378_000_000;

    const konvensional = calculateCredit({
      carPrice,
      dpPercent: 30,
      tenorMonths: 36,
      scheme: "KONVENSIONAL",
    });
    const syariah = calculateCredit({
      carPrice,
      dpPercent: 30,
      tenorMonths: 36,
      scheme: "SYARIAH",
    });

    expect(konvensional.annualRatePct).toBe(7.8);
    expect(syariah.annualRatePct).toBe(8.2);
    expect(syariah.totalInterest).toBeGreaterThan(konvensional.totalInterest);
    expect(syariah.monthlyInstallment).toBeGreaterThan(
      konvensional.monthlyInstallment
    );
    expect(syariah.estimatedTotalDp).toBeGreaterThan(
      konvensional.estimatedTotalDp
    );
    expect(syariah.recommendationNote).toContain("Syariah");
    expect(syariah.summaryText).toMatch(
      /^Syariah \| DP 30% \| Tenor 36 bln \| Est\. Rp [\d.]+\/bln$/
    );
  });

  it("decreases monthly installment and increases total interest across 12 to 60 month tenors", () => {
    const carPrice = 545_000_000;
    const results = TENOR_OPTIONS.map((tenorMonths) =>
      calculateCredit({
        carPrice,
        dpPercent: 25,
        tenorMonths,
        scheme: "KONVENSIONAL",
      })
    );

    for (let i = 1; i < results.length; i++) {
      expect(results[i].monthlyInstallment).toBeLessThan(
        results[i - 1].monthlyInstallment
      );
      expect(results[i].totalInterest).toBeGreaterThan(
        results[i - 1].totalInterest
      );
    }

    // Verify 60-month summary format
    expect(results[results.length - 1].summaryText).toContain("Tenor 60 bln");
  });

  it("supports custom FinancingConfig rate overrides", () => {
    const result = calculateCredit({
      carPrice: 200_000_000,
      dpPercent: 20,
      tenorMonths: 24,
      scheme: "KONVENSIONAL",
      rates: {
        conventionalRatePct: 6.5,
        syariahRatePct: 7.0,
        adminBufferPct: 4.0,
      },
    });

    // pureDp = 40M, principal = 160M, totalInterest = 160M * 0.065 * 2 = 20.8M
    // monthly = (160M + 20.8M) / 24 = 7,533,333
    // admin = 4% of 200M = 8M
    expect(result.annualRatePct).toBe(6.5);
    expect(result.totalInterest).toBe(20_800_000);
    expect(result.monthlyInstallment).toBe(7_533_333);
    expect(result.adminAndInsuranceBuffer).toBe(8_000_000);
    expect(result.estimatedTotalDp).toBe(55_533_333);
  });

  it("provides contextual decision-helper recommendation notes for varied DP and tenor choices", () => {
    const balanced = calculateCredit({
      carPrice: 350_000_000,
      dpPercent: 25,
      tenorMonths: 48,
      scheme: "KONVENSIONAL",
    });
    const highDpShort = calculateCredit({
      carPrice: 350_000_000,
      dpPercent: 40,
      tenorMonths: 24,
      scheme: "KONVENSIONAL",
    });
    const lowDpLong = calculateCredit({
      carPrice: 350_000_000,
      dpPercent: 15,
      tenorMonths: 60,
      scheme: "KONVENSIONAL",
    });

    expect(balanced.recommendationNote).toContain("36–48 bulan");
    expect(highDpShort.recommendationNote).toContain("DP besar");
    expect(lowDpLong.recommendationNote).toContain("25%–30%");
  });

  it("throws when carPrice is zero or negative", () => {
    expect(() =>
      calculateCredit({
        carPrice: 0,
        dpPercent: 25,
        tenorMonths: 36,
        scheme: "KONVENSIONAL",
      })
    ).toThrow("carPrice must be a positive number");

    expect(() =>
      calculateCredit({
        carPrice: -100_000_000,
        dpPercent: 25,
        tenorMonths: 36,
        scheme: "SYARIAH",
      })
    ).toThrow("carPrice must be a positive number");
  });
});
