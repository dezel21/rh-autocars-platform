import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RH Autocars Solo — Specialist Premium Cars Dealership",
    template: "%s | RH Autocars Solo",
  },
  description:
    "Showroom mobil bekas berkualitas di Solo. Unit siap pakai yang telah melalui pengecekan menyeluruh, dokumen STNK & BPKB lengkap, serta simulasi kredit transparan.",
  icons: {
    icon: [{ url: "/images/logo-rh-new.png", type: "image/png" }],
    shortcut: "/images/logo-rh-new.png",
    apple: "/images/logo-rh-new.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={plusJakartaSans.variable}
    >
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <ThemeProvider>
          {children}
          <Toaster position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
