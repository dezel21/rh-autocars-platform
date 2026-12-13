"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock, LogIn, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/#katalog", label: "Katalog Unit" },
  { href: "/#arsip-terjual", label: "Arsip Terjual" },
  { href: "/#lokasi", label: "Lokasi Showroom" },
] as const;

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/90 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Identity: Transparent Logo + RH AUTOCARS Typography */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="RH Autocars Solo — Beranda"
        >
          <span className="inline-flex items-center justify-center rounded-lg bg-zinc-950 px-2.5 py-1 transition-opacity duration-200 group-hover:opacity-95 dark:rounded-none dark:bg-transparent dark:px-0 dark:py-0">
            <span className="relative flex h-9 w-[112px] items-center justify-center overflow-hidden sm:h-10 sm:w-[124px]">
              <Image
                src="/images/logo-rh-new.png"
                alt="Logo RH Autocars Solo"
                width={150}
                height={150}
                priority
                className="h-[136px] w-[136px] max-w-none object-contain sm:h-[150px] sm:w-[150px]"
              />
            </span>
          </span>
          <div className="flex flex-col border-l border-border pl-3">
            <span className="text-sm font-bold leading-none tracking-tight text-foreground sm:text-base">
              RH AUTOCARS
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase leading-none tracking-[0.18em] text-muted-foreground">
              SOLO &bull; PREMIUM CARS
            </span>
          </div>
        </Link>

        {/* Center Navigation Links (Desktop) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground after:absolute after:right-3.5 after:bottom-0.5 after:left-3.5 after:h-[2px] after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-200 hover:after:scale-x-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls (Desktop) */}
        <div className="hidden items-center gap-2.5 md:flex">
          <div className="hidden items-center gap-2 rounded-lg border border-border bg-card/80 px-3 py-1.5 text-xs text-muted-foreground xl:inline-flex">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground">Buka</span>
            <span className="text-muted-foreground">&bull;</span>
            <span className="tabular-nums">09.00–17.00 WIB</span>
          </div>

          <ThemeToggle />

          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "h-9 gap-1.5 px-3.5 font-medium"
            )}
          >
            <LogIn className="h-4 w-4 text-primary" />
            <span>Portal Staf</span>
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-border bg-background/95 backdrop-blur-md md:hidden">
          <nav
            aria-label="Navigasi seluler"
            className="mx-auto flex max-w-7xl flex-col gap-1.5 px-4 py-4"
          >
            <div className="mb-2 flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span className="font-medium text-foreground">Buka</span>
              <span>&bull;</span>
              <span className="tabular-nums">Senin–Sabtu, 09.00–17.00 WIB</span>
            </div>

            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "lg" }),
                  "w-full justify-start text-sm font-medium"
                )}
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-2 border-t border-border pt-3">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "w-full justify-start gap-2"
                )}
              >
                <LogIn className="h-4 w-4 text-primary" />
                <span>Portal Staf</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
