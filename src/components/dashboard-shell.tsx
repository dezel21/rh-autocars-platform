"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CarFront,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  Tag,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SessionPayload } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  user: SessionPayload;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const DASHBOARD_NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Ringkasan",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/cars",
    label: "Kelola Unit",
    icon: CarFront,
    adminOnly: true,
  },
  {
    href: "/dashboard/leads",
    label: "Pipeline Lead",
    icon: Users,
  },
  {
    href: "/dashboard/toolkit",
    label: "Toolkit Promosi",
    icon: Megaphone,
  },
];

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const navItems = React.useMemo(
    () =>
      DASHBOARD_NAV_ITEMS.filter(
        (item) => !item.adminOnly || user.role === "ADMIN"
      ),
    [user.role]
  );

  const isNavItemActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Anda telah keluar dari portal staf.");
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Gagal mengakhiri sesi. Silakan coba lagi.");
      setIsLoggingOut(false);
    }
  };

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-border px-5 py-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1">
            <span className="relative flex h-7 w-[92px] items-center justify-center overflow-hidden">
              <Image
                src="/images/logo-rh-new.png"
                alt="Logo RH Autocars Solo"
                width={116}
                height={116}
                priority
                className="h-[112px] w-[112px] max-w-none object-contain"
              />
            </span>
          </span>
          <div className="flex flex-col">
            <span className="text-xs font-bold leading-none tracking-tight text-foreground">
              RH AUTOCARS
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase leading-none tracking-[0.15em] text-muted-foreground">
              PORTAL STAF
            </span>
          </div>
        </Link>
      </div>

      {/* Active Staff Identity Box */}
      <div className="border-b border-border p-4">
        <div className="rh-panel-recessed space-y-2.5 rounded-xl p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            </div>
            <Badge
              variant={user.role === "ADMIN" ? "default" : "outline"}
              className="shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            >
              {user.role}
            </Badge>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Tag className="h-3.5 w-3.5 text-primary" />
              <span>Kode Ref</span>
            </span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {user.referralCode}
            </span>
          </div>
        </div>
      </div>

      {/* Role-Based Navigation */}
      <nav
        aria-label="Navigasi dashboard"
        className="flex-1 space-y-1 overflow-y-auto p-3"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors duration-200",
                active
                  ? "border-primary/30 bg-primary/12 text-primary font-semibold"
                  : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="space-y-2 border-t border-border p-3.5">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-lg border border-border bg-background/80 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <span>Lihat Katalog Publik</span>
          <ExternalLink className="h-3.5 w-3.5 text-primary" />
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
            className="h-9 flex-1 justify-center gap-2 text-xs font-medium"
          >
            {isLoggingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5 text-primary" />
            )}
            <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F4F5] text-foreground dark:bg-[#09090B]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:flex-col dark:border-zinc-800 dark:bg-[#111114]">
        {renderSidebarContent()}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-zinc-200 bg-white/90 px-4 backdrop-blur-md lg:hidden dark:border-zinc-800 dark:bg-[#09090B]/90">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="flex shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1">
              <span className="relative flex h-6 w-[82px] items-center justify-center overflow-hidden">
                <Image
                  src="/images/logo-rh-new.png"
                  alt="Logo RH Autocars Solo"
                  width={104}
                  height={104}
                  priority
                  className="h-[100px] w-[100px] max-w-none object-contain"
                />
              </span>
            </span>
            <Badge
              variant={user.role === "ADMIN" ? "default" : "outline"}
              className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase"
            >
              {user.role}
            </Badge>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? "Tutup menu dashboard" : "Buka menu dashboard"}
              aria-expanded={mobileNavOpen}
              className="h-9 w-9 border border-zinc-300 bg-white dark:border-zinc-800 dark:bg-[#121216]"
            >
              {mobileNavOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </Button>
          </div>
        </header>

        {/* Mobile Drawer Overlay */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-[#111114]">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Tutup menu"
                className="absolute top-3.5 right-3.5 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebarContent(() => setMobileNavOpen(false))}
            </aside>
          </div>
        )}

        {/* Page Outlet */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
