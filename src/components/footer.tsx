import Image from "next/image";
import Link from "next/link";
import { Clock, Info, MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200/90 bg-white/90 text-foreground dark:border-zinc-800/90 dark:bg-[#0C0C0F]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Column 1: Brand Identity & Showroom Summary (Fixed Zero-Shift Logo Pill) */}
          <div className="space-y-4 md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5">
                <span className="relative flex h-8 w-[104px] items-center justify-center overflow-hidden">
                  <Image
                    src="/images/logo-rh-new.png"
                    alt="Logo RH Autocars Solo"
                    width={128}
                    height={128}
                    className="h-[126px] w-[126px] max-w-none object-contain"
                  />
                </span>
              </span>
              <div className="flex flex-col border-l border-zinc-200 pl-3 dark:border-zinc-800">
                <span className="text-sm font-bold leading-none tracking-tight text-foreground">
                  RH AUTOCARS SOLO
                </span>
                <span className="mt-1 text-[10px] font-semibold uppercase leading-none tracking-[0.16em] text-muted-foreground">
                  Specialist Premium Cars
                </span>
              </div>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Showroom mobil bekas kelas atas di Solo dan Karanganyar. Setiap
              unit ready stock telah melalui pengecekan menyeluruh, dokumen STNK
              dan BPKB terverifikasi, serta simulasi kredit transparan.
            </p>
          </div>

          {/* Column 2: Quick Navigation & Staff Portal */}
          <div className="space-y-3 text-sm md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Navigasi Cepat
            </h2>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <Link
                  href="/#katalog"
                  className="transition-colors duration-200 hover:text-foreground"
                >
                  Katalog Ready Stock
                </Link>
              </li>
              <li>
                <Link
                  href="/#arsip-terjual"
                  className="transition-colors duration-200 hover:text-foreground"
                >
                  Dokumentasi Serah Terima
                </Link>
              </li>
              <li>
                <Link
                  href="/#lokasi"
                  className="transition-colors duration-200 hover:text-foreground"
                >
                  Lokasi Showroom
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="transition-colors duration-200 hover:text-primary"
                >
                  Portal Staf
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Solo Operational Address & Demo Disclaimer */}
          <div className="space-y-3 text-sm md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Alamat Operasional Solo
            </h2>
            <div className="space-y-2.5 text-muted-foreground">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  Jl. Adi Sucipto, Colomadu, Karanganyar / Solo, Jawa Tengah
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-primary" />
                <span className="tabular-nums">
                  Senin – Sabtu, 09.00 – 17.00 WIB
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-primary" />
                <span className="tabular-nums">+62 812-0000-0000</span>
              </p>
            </div>

            <div className="rh-panel-recessed flex items-start gap-2 rounded-lg p-3 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                Catatan demo: Data unit, plat nomor fiktif (AD 1001 XX–AD 1099
                XX), dan nomor kontak pada aplikasi ini menggunakan data
                simulasi.
              </span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-zinc-200/90 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800/90">
          <p className="tabular-nums">
            &copy; {new Date().getFullYear()} RH Autocars Solo. Specialist
            Premium Cars Dealership.
          </p>
          <p>Surakarta &amp; Karanganyar, Jawa Tengah</p>
        </div>
      </div>
    </footer>
  );
}
