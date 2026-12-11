"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { CarFront, LogIn, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
          aria-label="RH Autocars Solo — Beranda"
        >
          <span className="inline-flex items-center rounded-lg bg-zinc-950 px-3 py-1.5 dark:rounded-none dark:bg-transparent dark:px-0 dark:py-0">
            <Image
              src="/images/logo-rh-autocars.webp"
              alt="RH Autocars Solo"
              width={132}
              height={36}
              priority
              className="h-8 w-auto object-contain"
            />
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-2 md:flex"
        >
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "ghost", size: "default" }),
              "text-foreground"
            )}
          >
            <CarFront className="h-4 w-4 text-primary" />
            <span>Katalog Unit</span>
          </Link>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "outline", size: "default" })
            )}
          >
            <LogIn className="h-4 w-4" />
            <span>Masuk Staf</span>
          </Link>
          <ThemeToggle />
        </nav>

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
        <div className="border-t border-border bg-background md:hidden">
          <nav
            aria-label="Navigasi seluler"
            className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4"
          >
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "w-full justify-start"
              )}
            >
              <CarFront className="h-4 w-4 text-primary" />
              <span>Katalog Unit</span>
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full justify-start"
              )}
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk Staf</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
