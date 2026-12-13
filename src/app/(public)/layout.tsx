import Image from "next/image";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative min-h-screen text-foreground">
      {/* Full-Page Fixed Blurred Logo Backdrop */}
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

      {/* Main Content Layer Above Watermark */}
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
