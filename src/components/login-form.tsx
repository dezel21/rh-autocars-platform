"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface LoginFormProps {
  nextPath: string;
}

interface LoginResponse {
  user?: {
    name: string;
    role: "ADMIN" | "SALES";
    referralCode: string;
  };
  error?: string;
}

const DEMO_ACCOUNTS = [
  {
    label: "Admin Showroom",
    role: "ADMIN",
    email: "admin@rhautocars.demo",
    password: "DemoRH2026!",
    description: "Akses penuh inventaris unit, inspeksi, dan seluruh lead.",
    icon: ShieldCheck,
  },
  {
    label: "Sales / Promotor",
    role: "SALES",
    email: "masdul@rhautocars.demo",
    password: "DemoRH2026!",
    description: "Akses lead kode MASDUL, link referral, dan toolkit promosi.",
    icon: UserCheck,
  },
] as const;

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleAutofill = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrorMessage(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const payload = (await response.json()) as LoginResponse;

      if (!response.ok || !payload.user) {
        setErrorMessage(
          payload.error || "Email atau kata sandi tidak sesuai."
        );
        return;
      }

      toast.success(`Masuk sebagai ${payload.user.name}`, {
        description: `Peran ${payload.user.role} • Kode Ref: ${payload.user.referralCode}`,
      });

      const safeTarget = nextPath.startsWith("/dashboard")
        ? nextPath
        : "/dashboard";
      router.replace(safeTarget);
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kendala jaringan. Silakan coba kembali.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="text-xs font-medium text-muted-foreground"
          >
            Email Staf
          </label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@rhautocars.demo"
            className="h-10"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="login-password"
            className="text-xs font-medium text-muted-foreground"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="h-10 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
              }
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="h-11 w-full justify-center gap-2 font-semibold"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          <span>{isSubmitting ? "Memverifikasi..." : "Masuk ke Dashboard"}</span>
        </Button>
      </form>

      {/* Portfolio Demo Accounts Quick-Fill Box */}
      <div className="rh-panel-recessed space-y-3 rounded-xl p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground">
          <KeyRound className="h-3.5 w-3.5 text-primary" />
          <span>Akun Demo Portofolio</span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Pilih salah satu peran di bawah untuk mengisi kredensial demo secara
          otomatis.
        </p>

        <div className="grid gap-2.5">
          {DEMO_ACCOUNTS.map((account) => {
            const Icon = account.icon;
            return (
              <div
                key={account.email}
                className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="text-xs font-semibold text-foreground">
                      {account.label}
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {account.email} &bull; {account.password}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {account.description}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleAutofill(account.email, account.password)
                  }
                  className="shrink-0 text-xs"
                >
                  Isi Otomatis
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
