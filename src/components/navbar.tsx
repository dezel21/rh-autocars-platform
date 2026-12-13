"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { LogIn, Menu, X } from "lucide-react";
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
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/90 bg-white/85 backdrop-blur-md dark:border-zinc-800/90 dark:bg-[#09090B]/85">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Identity: Fixed-Dimension Dark Emblem Badge (Zero Layout Shift) */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="RH Autocars Solo — Beranda"
        >
          <span className="flex shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 transition-colors duration-300 ease-out group-hover:border-amber-500/50">
            <span className="relative flex h-8 w-[108px] items-center justify-center overflow-hidden sm:h-9 sm:w-[118px]">
              <Image
                src="/images/logo-rh-new.png"
                alt="Logo RH Autocars Solo"
                width={144}
                height={144}
                priority
                className="h-[130px] w-[130px] max-w-none object-contain sm:h-[144px] sm:w-[144px]"
              />
            </span>
          </span>
          <div className="flex flex-col border-l border-zinc-200 pl-3 dark:border-zinc-800">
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
              className="relative px-4 py-2 text-sm font-medium text-muted-foreground transition-colors duration-300 ease-out hover:text-foreground after:absolute after:right-4 after:bottom-0.5 after:left-4 after:h-[2px] after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls (Desktop — Fixed Heights & Borders Across Themes) */}
        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />

          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "h-9 gap-1.5 border border-zinc-300 bg-white px-3.5 font-medium text-zinc-900 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-[#121216] dark:text-zinc-100 dark:hover:bg-zinc-800"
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
            className="h-9 w-9 border border-zinc-300 bg-white dark:border-zinc-800 dark:bg-[#121216]"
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
        <div className="border-t border-zinc-200/90 bg-white/95 backdrop-blur-md md:hidden dark:border-zinc-800/90 dark:bg-[#09090B]/95">
          <nav
            aria-label="Navigasi seluler"
            className="mx-auto flex max-w-7xl flex-col gap-1.5 px-4 py-4"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "lg" }),
                  "h-10 w-full justify-start text-sm font-medium"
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
                  "h-10 w-full justify-start gap-2"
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
