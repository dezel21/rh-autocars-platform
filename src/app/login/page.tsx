import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { getServerSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portal Staf & Promotor",
  description:
    "Halaman masuk internal untuk Admin Showroom dan Sales/Promotor RH Autocars Solo.",
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getServerSession();
  if (session) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath =
    rawNext && rawNext.startsWith("/dashboard") ? rawNext : "/dashboard";

  return (
    <div className="relative min-h-screen text-foreground">
      {/* Subtle Full-Page Blurred Logo Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <Image
          src="/images/logo-rh-new.png"
          alt=""
          width={920}
          height={920}
          priority
          className="h-auto w-[680px] max-w-[90vw] object-contain opacity-[0.065] blur-[4px] brightness-0 select-none md:w-[920px] dark:opacity-[0.08] dark:brightness-100"
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Top Utility Bar */}
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "h-9 gap-1.5 border border-zinc-300 bg-white/90 px-3.5 text-zinc-900 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-[#131316]/90 dark:text-zinc-100 dark:hover:bg-zinc-800"
            )}
          >
            <ArrowLeft className="h-4 w-4 text-primary" />
            <span>Kembali ke Katalog Publik</span>
          </Link>

          <ThemeToggle />
        </header>

        {/* Centered Login Card */}
        <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
          <div className="rh-card-surface w-full max-w-md rounded-2xl p-6 sm:p-8">
            <div className="mb-6 flex flex-col items-start gap-4 border-b border-border pb-5">
              <Link
                href="/"
                className="flex shrink-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5">
                  <span className="relative flex h-8 w-[108px] items-center justify-center overflow-hidden">
                    <Image
                      src="/images/logo-rh-new.png"
                      alt="Logo RH Autocars Solo"
                      width={136}
                      height={136}
                      priority
                      className="h-[130px] w-[130px] max-w-none object-contain"
                    />
                  </span>
                </span>
                <div className="flex flex-col border-l border-border pl-3">
                  <span className="text-sm font-bold leading-none tracking-tight text-foreground">
                    RH AUTOCARS
                  </span>
                  <span className="mt-1 text-[10px] font-semibold uppercase leading-none tracking-[0.18em] text-muted-foreground">
                    PORTAL STAF
                  </span>
                </div>
              </Link>

              <div className="space-y-1">
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                  Masuk ke Portal Operasional
                </h1>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Kelola stok unit showroom, pantau pipeline lead WhatsApp, dan
                  akses perangkat promosi sales.
                </p>
              </div>
            </div>

            <LoginForm nextPath={nextPath} />
          </div>
        </main>
      </div>
    </div>
  );
}
