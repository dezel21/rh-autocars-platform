"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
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

const MAX_PRICE_OPTIONS: Record<string, string> = {
  ALL: "Semua Harga",
  "300000000": "Maks. Rp 300 Juta",
  "400000000": "Maks. Rp 400 Juta",
  "500000000": "Maks. Rp 500 Juta",
  "600000000": "Maks. Rp 600 Juta",
};

const SORT_OPTIONS: Record<string, string> = {
  newest: "Urutkan: Terbaru",
  price_asc: "Harga: Terendah",
  price_desc: "Harga: Tertinggi",
  mileage_asc: "Kilometer: Terendah",
};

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
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);

  // Sync local search text when URL changes (e.g., on Reset)
  React.useEffect(() => {
    setQueryText(initialFilters.q);
  }, [initialFilters.q]);

  const activeFilterCount = [
    initialFilters.q !== "",
    initialFilters.brand !== "ALL",
    initialFilters.transmission !== "ALL",
    initialFilters.fuelType !== "ALL",
    initialFilters.status !== "ALL",
    initialFilters.maxPrice !== "ALL",
    initialFilters.sort !== "newest",
  ].filter(Boolean).length;

  const updateParam = React.useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());

      // Normalize legacy `fuel` alias if present when updating fuelType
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
    updateParam("q", queryText.trim() || null);
  };

  const handleReset = () => {
    setQueryText("");
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  };

  const brandList = React.useMemo(() => {
    const base = ["Toyota", "Honda", "Mitsubishi", "Hyundai"];
    return Array.from(new Set([...base, ...brands]));
  }, [brands]);

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      {/* Top Row: Search Input + Sort + Mobile Toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Cari merek, model, varian, atau tahun (mis. Innova Diesel 2022)"
              aria-label="Cari unit mobil"
              className="h-10 pl-9 pr-9"
            />
            {queryText && (
              <button
                type="button"
                onClick={() => {
                  setQueryText("");
                  updateParam("q", null);
                }}
                aria-label="Hapus kata kunci"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button type="submit" size="lg" className="h-10 px-4">
            Cari
          </Button>
        </form>

        <div className="flex items-center gap-2">
          {/* Mobile Filter Drawer Button */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setMobileDrawerOpen((prev) => !prev)}
            className="h-10 flex-1 justify-between lg:hidden"
            aria-expanded={mobileDrawerOpen}
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              <span>Filter Unit</span>
            </span>
            {activeFilterCount > 0 && (
              <Badge className="h-5 min-w-5 px-1.5 text-[11px] tabular-nums">
                {activeFilterCount}
              </Badge>
            )}
          </Button>

          {/* Sort Select */}
          <div className="w-48 sm:w-52">
            <Select
              value={initialFilters.sort}
              onValueChange={(value) => {
                if (value) updateParam("sort", value);
              }}
            >
              <SelectTrigger
                className="h-10 w-full"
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

      {/* Multi-Criteria Filter Dropdowns */}
      <div
        className={cn(
          "mt-3 grid grid-cols-1 gap-2.5 border-t border-border pt-3.5 sm:grid-cols-2 lg:grid-cols-5",
          mobileDrawerOpen ? "grid" : "hidden lg:grid"
        )}
      >
        {/* Brand */}
        <Select
          value={initialFilters.brand}
          onValueChange={(value) => {
            if (value) updateParam("brand", value);
          }}
        >
          <SelectTrigger className="h-9 w-full" aria-label="Filter merek">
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

        {/* Transmission */}
        <Select
          value={initialFilters.transmission}
          onValueChange={(value) => {
            if (value) updateParam("transmission", value);
          }}
        >
          <SelectTrigger className="h-9 w-full" aria-label="Filter transmisi">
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

        {/* Fuel Type */}
        <Select
          value={initialFilters.fuelType}
          onValueChange={(value) => {
            if (value) updateParam("fuelType", value);
          }}
        >
          <SelectTrigger className="h-9 w-full" aria-label="Filter bahan bakar">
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

        {/* Status */}
        <Select
          value={initialFilters.status}
          onValueChange={(value) => {
            if (value) updateParam("status", value);
          }}
        >
          <SelectTrigger className="h-9 w-full" aria-label="Filter status unit">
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

        {/* Max Price */}
        <Select
          value={initialFilters.maxPrice}
          onValueChange={(value) => {
            if (value) updateParam("maxPrice", value);
          }}
        >
          <SelectTrigger className="h-9 w-full" aria-label="Filter batas harga">
            <SelectValue>
              {MAX_PRICE_OPTIONS[initialFilters.maxPrice] ??
                MAX_PRICE_OPTIONS.ALL}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(MAX_PRICE_OPTIONS).map(([val, label]) => (
              <SelectItem key={val} value={val}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Bar & Reset Button */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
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
