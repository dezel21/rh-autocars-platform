"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface CatalogFilterValues {
  q: string;
  brand: string;
  transmission: string;
  fuelType: string;
  status: string;
  minPrice: string;
  maxPrice: string;
  sort: string;
}

interface CarFiltersProps {
  initialFilters: CatalogFilterValues;
  brands: string[];
  totalResults: number;
}

const TRANSMISSION_OPTIONS: Record<string, string> = {
  ALL: "Semua Transmisi",
  AUTOMATIC: "Otomatis (AT)",
  MANUAL: "Manual (MT)",
};

const FUEL_OPTIONS: Record<string, string> = {
  ALL: "Semua Bahan Bakar",
  PETROL: "Bensin",
  DIESEL: "Diesel",
  HYBRID: "Hybrid",
};

const STATUS_OPTIONS: Record<string, string> = {
  ALL: "Semua Status",
  AVAILABLE: "Tersedia",
  BOOKED: "Booked",
  SOLD: "Terjual",
};

const SORT_OPTIONS: Record<string, string> = {
  newest: "Urutkan: Terbaru",
  price_asc: "Harga: Terendah",
  price_desc: "Harga: Tertinggi",
  mileage_asc: "Kilometer: Terendah",
};

const PRICE_PRESETS = [
  { id: "all", label: "Semua Harga", min: "", max: "" },
  { id: "under300", label: "< 300 Jt", min: "", max: "300000000" },
  { id: "300to450", label: "300–450 Jt", min: "300000000", max: "450000000" },
  { id: "over450", label: "> 450 Jt", min: "450000000", max: "" },
] as const;

const rupiahDigitsFormatter = new Intl.NumberFormat("id-ID");

function stripNonDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

function formatRupiahInput(rawDigits: string): string {
  const digits = stripNonDigits(rawDigits);
  if (!digits) return "";
  const numeric = Number(digits);
  if (!Number.isFinite(numeric) || numeric <= 0) return "";
  return rupiahDigitsFormatter.format(numeric);
}

export function CarFilters({
  initialFilters,
  brands,
  totalResults,
}: CarFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();

  const [queryText, setQueryText] = React.useState(initialFilters.q);
  const [minPriceText, setMinPriceText] = React.useState(
    formatRupiahInput(initialFilters.minPrice)
  );
  const [maxPriceText, setMaxPriceText] = React.useState(
    formatRupiahInput(initialFilters.maxPrice)
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);

  // Sync local text inputs when URL changes (e.g., on Reset or Preset click)
  React.useEffect(() => {
    setQueryText(initialFilters.q);
    setMinPriceText(formatRupiahInput(initialFilters.minPrice));
    setMaxPriceText(formatRupiahInput(initialFilters.maxPrice));
  }, [initialFilters.q, initialFilters.minPrice, initialFilters.maxPrice]);

  const activeFilterCount = [
    initialFilters.q !== "",
    initialFilters.brand !== "ALL",
    initialFilters.transmission !== "ALL",
    initialFilters.fuelType !== "ALL",
    initialFilters.status !== "ALL",
    initialFilters.minPrice !== "",
    initialFilters.maxPrice !== "",
    initialFilters.sort !== "newest",
  ].filter(Boolean).length;

  const updateParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(updates)) {
        if (key === "fuelType") {
          params.delete("fuel");
        }

        if (
          !value ||
          value === "ALL" ||
          (key === "sort" && value === "newest")
        ) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }

      const queryString = params.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

      startTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    },
    [pathname, router, searchParams]
  );

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateParams({ q: queryText.trim() || null });
  };

  const handleApplyPriceRange = (event?: React.FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const minDigits = stripNonDigits(minPriceText);
    const maxDigits = stripNonDigits(maxPriceText);

    const parsedMin = minDigits ? Number(minDigits) : null;
    const parsedMax = maxDigits ? Number(maxDigits) : null;

    // Auto-swap if user entered min > max
    if (parsedMin && parsedMax && parsedMin > parsedMax) {
      updateParams({
        minPrice: String(parsedMax),
        maxPrice: String(parsedMin),
      });
      return;
    }

    updateParams({
      minPrice: parsedMin && parsedMin > 0 ? String(parsedMin) : null,
      maxPrice: parsedMax && parsedMax > 0 ? String(parsedMax) : null,
    });
  };

  const handleSelectPricePreset = (min: string, max: string) => {
    setMinPriceText(formatRupiahInput(min));
    setMaxPriceText(formatRupiahInput(max));
    updateParams({
      minPrice: min || null,
      maxPrice: max || null,
    });
  };

  const handleReset = () => {
    setQueryText("");
    setMinPriceText("");
    setMaxPriceText("");
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  };

  const brandList = React.useMemo(() => {
    const base = ["Toyota", "Honda", "Mitsubishi", "Hyundai"];
    return Array.from(new Set([...base, ...brands]));
  }, [brands]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 md:p-6">
      {/* Row 1: Keyword Search + Sort + Mobile Toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Cari merek, model, varian, atau tahun (mis. Innova Diesel 2022)"
              aria-label="Cari unit mobil"
              className="h-11 pl-10 pr-9"
            />
            {queryText && (
              <button
                type="button"
                onClick={() => {
                  setQueryText("");
                  updateParams({ q: null });
                }}
                aria-label="Hapus kata kunci"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button type="submit" size="lg" className="h-11 px-5 font-semibold">
            Cari
          </Button>
        </form>

        <div className="flex items-center gap-2.5">
          {/* Mobile Filter Drawer Button */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setMobileDrawerOpen((prev) => !prev)}
            className="h-11 flex-1 justify-between lg:hidden"
            aria-expanded={mobileDrawerOpen}
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              <span>Filter &amp; Harga</span>
            </span>
            {activeFilterCount > 0 && (
              <Badge className="h-5 min-w-5 px-1.5 text-[11px] tabular-nums">
                {activeFilterCount}
              </Badge>
            )}
          </Button>

          {/* Sort Select */}
          <div className="w-48 sm:w-56">
            <Select
              value={initialFilters.sort}
              onValueChange={(value) => {
                if (value) updateParams({ sort: value });
              }}
            >
              <SelectTrigger
                className="h-11 w-full"
                aria-label="Urutkan katalog"
              >
                <SelectValue>
                  {SORT_OPTIONS[initialFilters.sort] ?? SORT_OPTIONS.newest}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SORT_OPTIONS).map(([val, label]) => (
                  <SelectItem key={val} value={val}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Collapsible Filter Area (Always Visible on Desktop) */}
      <div
        className={cn(
          "mt-4 space-y-4 border-t border-border pt-4",
          mobileDrawerOpen ? "block" : "hidden lg:block"
        )}
      >
        {/* Row 2: Brand, Transmission, Fuel Type, Status */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            value={initialFilters.brand}
            onValueChange={(value) => {
              if (value) updateParams({ brand: value });
            }}
          >
            <SelectTrigger className="h-10 w-full" aria-label="Filter merek">
              <SelectValue>
                {initialFilters.brand === "ALL"
                  ? "Semua Merek"
                  : initialFilters.brand}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Merek</SelectItem>
              {brandList.map((brand) => (
                <SelectItem key={brand} value={brand}>
                  {brand}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={initialFilters.transmission}
            onValueChange={(value) => {
              if (value) updateParams({ transmission: value });
            }}
          >
            <SelectTrigger
              className="h-10 w-full"
              aria-label="Filter transmisi"
            >
              <SelectValue>
                {TRANSMISSION_OPTIONS[initialFilters.transmission] ??
                  TRANSMISSION_OPTIONS.ALL}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TRANSMISSION_OPTIONS).map(([val, label]) => (
                <SelectItem key={val} value={val}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={initialFilters.fuelType}
            onValueChange={(value) => {
              if (value) updateParams({ fuelType: value });
            }}
          >
            <SelectTrigger
              className="h-10 w-full"
              aria-label="Filter bahan bakar"
            >
              <SelectValue>
                {FUEL_OPTIONS[initialFilters.fuelType] ?? FUEL_OPTIONS.ALL}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(FUEL_OPTIONS).map(([val, label]) => (
                <SelectItem key={val} value={val}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={initialFilters.status}
            onValueChange={(value) => {
              if (value) updateParams({ status: value });
            }}
          >
            <SelectTrigger
              className="h-10 w-full"
              aria-label="Filter status unit"
            >
              <SelectValue>
                {STATUS_OPTIONS[initialFilters.status] ?? STATUS_OPTIONS.ALL}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_OPTIONS).map(([val, label]) => (
                <SelectItem key={val} value={val}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Row 3: Manual Min/Max Price Inputs + Quick Presets */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-background/60 p-3.5 lg:flex-row lg:items-end lg:justify-between">
          <form
            onSubmit={handleApplyPriceRange}
            className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end"
          >
            <div className="space-y-1 sm:col-span-5">
              <label
                htmlFor="filter-min-price"
                className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
              >
                Harga Minimum (Rp)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                  Rp
                </span>
                <Input
                  id="filter-min-price"
                  type="text"
                  inputMode="numeric"
                  value={minPriceText}
                  onChange={(e) =>
                    setMinPriceText(formatRupiahInput(e.target.value))
                  }
                  placeholder="200.000.000"
                  className="h-9 pl-9 tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1 sm:col-span-5">
              <label
                htmlFor="filter-max-price"
                className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
              >
                Harga Maksimum (Rp)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                  Rp
                </span>
                <Input
                  id="filter-max-price"
                  type="text"
                  inputMode="numeric"
                  value={maxPriceText}
                  onChange={(e) =>
                    setMaxPriceText(formatRupiahInput(e.target.value))
                  }
                  placeholder="550.000.000"
                  className="h-9 pl-9 tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <Button
                type="submit"
                variant="secondary"
                size="default"
                className="h-9 w-full font-medium"
              >
                Terapkan
              </Button>
            </div>
          </form>

          {/* Quick Price Presets */}
          <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
            {PRICE_PRESETS.map((preset) => {
              const isSelected =
                initialFilters.minPrice === preset.min &&
                initialFilters.maxPrice === preset.max;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    handleSelectPricePreset(preset.min, preset.max)
                  }
                  className={cn(
                    "h-9 rounded-lg border px-3 text-xs font-medium tabular-nums transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-primary bg-primary/15 text-primary font-semibold"
                      : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Summary Bar & Reset Button */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5 text-xs text-muted-foreground">
        <p className="tabular-nums">
          {isPending ? (
            <span>Memperbarui katalog...</span>
          ) : (
            <>
              Menampilkan{" "}
              <span className="font-semibold text-foreground">
                {totalResults}
              </span>{" "}
              unit kendaraan
            </>
          )}
        </p>

        {activeFilterCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-7 px-2 text-xs text-primary hover:text-primary"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Filter</span>
          </Button>
        )}
      </div>
    </div>
  );
}
