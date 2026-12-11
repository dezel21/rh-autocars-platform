import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card text-card-foreground">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <Link href="/" className="inline-block">
              <span className="inline-flex items-center rounded-lg bg-zinc-950 px-3 py-1.5 dark:rounded-none dark:bg-transparent dark:px-0 dark:py-0">
                <Image
                  src="/images/logo-rh-autocars.webp"
                  alt="RH Autocars Solo"
                  width={120}
                  height={32}
                  className="h-7 w-auto object-contain"
                />
              </span>
            </Link>
            <p className="max-w-xs text-sm text-muted-foreground">
              Specialist Premium Cars Dealership. Unit siap pakai, lulus
              inspeksi 6 sektor, dokumen STNK dan BPKB lengkap.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h2 className="font-semibold text-foreground">Showroom Solo</h2>
            <p className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                Jl. Adi Sucipto, Surakarta (Solo), Jawa Tengah
              </span>
            </p>
            <p className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4 shrink-0 text-primary" />
              <span className="tabular-nums">
                Senin – Sabtu, 09.00 – 17.00 WIB
              </span>
            </p>
            <p className="flex items-center gap-2 text-muted-foreground">
              <Phone className="h-4 w-4 shrink-0 text-primary" />
              <span className="tabular-nums">+62 812-0000-0000</span>
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h2 className="font-semibold text-foreground">Tautan Cepat</h2>
            <ul className="space-y-1.5 text-muted-foreground">
              <li>
                <Link
                  href="/"
                  className="transition-colors hover:text-foreground"
                >
                  Katalog Unit Tersedia
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="transition-colors hover:text-foreground"
                >
                  Portal Staf &amp; Promotor
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6 text-xs text-muted-foreground">
          <p className="tabular-nums">
            &copy; {new Date().getFullYear()} RH Autocars Solo. Seluruh hak
            cipta dilindungi.
          </p>
        </div>
      </div>
    </footer>
  );
}
