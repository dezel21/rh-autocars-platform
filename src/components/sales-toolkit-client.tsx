"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Link2,
  Megaphone,
  MessageSquareText,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { WatermarkStudio } from "@/components/watermark-studio";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  buildPersonalReferralUrl,
  generateFullDescriptionCaption,
  generateMarketplaceCaption,
  generateTikTokCaption,
  type CaptionCarInput,
} from "@/lib/captions";
import { cn, formatIDR } from "@/lib/utils";

export interface ToolkitCarOption extends CaptionCarInput {
  id: string;
  plateCode: string;
}

interface SalesToolkitClientProps {
  cars: ToolkitCarOption[];
  referralCode: string;
  defaultOrigin: string;
}

const TEN_PHOTO_ANGLES = [
  {
    number: "01",
    title: "Serong Depan Kanan (Foto Utama)",
    detail:
      "Ambil sudut 45 derajat dengan roda depan sedikit dibelokkan ke arah kamera agar profil bodi dan velg terlihat tegas.",
  },
  {
    number: "02",
    title: "Serong Belakang Kiri",
    detail:
      "Tunjukkan garis bodi samping kiri dan lampu belakang dalam pencahayaan merata tanpa bayangan keras.",
  },
  {
    number: "03",
    title: "Tampak Depan Penuh",
    detail:
      "Posisikan kamera sejajar gril depan untuk memperlihatkan kesimetrisan lampu utama, bumper, dan kap mesin.",
  },
  {
    number: "04",
    title: "Tampak Belakang Penuh",
    detail:
      "Pastikan emblem varian, sensor parkir, dan kamera mundur terbaca jelas. Samarkan plat asli bila diperlukan.",
  },
  {
    number: "05",
    title: "Dasbor, Setir & Panel Odometer",
    detail:
      "Nyalakan kontak mesin (ACC/ON) agar angka kilometer dan indikator panel instrumen terlihat menyala normal.",
  },
  {
    number: "06",
    title: "Baris Jok Depan & Konsol Tengah",
    detail:
      "Foto dari pintu penumpang depan untuk memperlihatkan kondisi jok, tuas transmisi, dan layar head unit.",
  },
  {
    number: "07",
    title: "Baris Jok Tengah & Belakang",
    detail:
      "Tunjukkan kebersihan plafon, karpet lantai, serta kelapangan kabin penumpang (terutama captain seat bila ada).",
  },
  {
    number: "08",
    title: "Ruang Bagasi & Ban Serep",
    detail:
      "Buka pintu bagasi penuh; pastikan ruang penyimpanan rapi serta tool kit atau ban serep dalam kondisi lengkap.",
  },
  {
    number: "09",
    title: "Ruang Mesin & Apron Depan",
    detail:
      "Buka kap mesin dan foto secara menyeluruh untuk memperlihatkan kerapian tulang apron dan kondisi mesin kering.",
  },
  {
    number: "10",
    title: "Ban, Velg & Kelengkapan Dokumen",
    detail:
      "Foto ketebalan alur ban/velg serta fisik buku servis, kunci cadangan, dan sampul STNK/BPKB (tutup data pribadi).",
  },
] as const;

const WHATSAPP_REPLY_SCRIPTS = [
  {
    id: "ready-location",
    scenario: "Tanya Unit Masih Ready / Lokasi Showroom",
    reply:
      "Halo Kak, terima kasih sudah menghubungi RH Autocars Solo. Alhamdulillah unitnya saat ini masih ready di showroom kami ya Kak.\n\nKalau Kakak mau cek fisik langsung atau sekalian test drive, showroom kami ada di Jl. Adi Sucipto, Colomadu (dekat Bandara Adi Soemarmo / Exit Tol Colomadu). Kami buka Senin sampai Sabtu jam 09.00–17.00 WIB, dan hari Minggu tetap bisa dilayani dengan janjian dulu.\n\nKira-kira Kakak rencana mau mampir hari apa ya? Nanti saya bantu siapkan unitnya supaya tinggal cek santai di lokasi.",
  },
  {
    id: "credit-dp",
    scenario: "Tanya Simulasi DP & Angsuran",
    reply:
      "Siap Kak, untuk pembelian kredit sangat bisa kami bantu, tersedia pilihan leasing Konvensional maupun Syariah dengan tenor 1 sampai 5 tahun.\n\nUntuk kisaran DP ringan biasanya mulai 20%–25% ya Kak. Kalau berkenan, boleh info rencana budget DP di angka berapa dan mau ambil tenor berapa tahun? Nanti langsung saya bantu hitungkan rincian TDP dan angsuran bulanannya, plus bisa kami sesuaikan dengan domisili Kakak di area Solo Raya.",
  },
  {
    id: "condition-check",
    scenario: "Tanya Kondisi Unit / Bekas Tabrak & Banjir",
    reply:
      "Tenang Kak, untuk kualitas unit di RH Autocars Solo memang kami pilihkan yang siap pakai saja. Unit ini sudah dicek menyeluruh: mesin halus kering, kaki-kaki senyap, rangka utuh bebas bekas tabrak maupun banjir, serta STNK, BPKB, dan fakturnya lengkap asli.\n\nSupaya Kakak makin mantap, saat cek unit di showroom sangat kami persilakan kalau mau mengajak mekanik kepercayaan atau jasa inspeksi independen. Surat-surat dan nomor rangka juga bisa langsung dicocokkan di tempat.",
  },
  {
    id: "trade-in",
    scenario: "Tanya Tukar Tambah (Trade-In)",
    reply:
      "Bisa sekali Kak, kami melayani tukar tambah dengan mobil lama asalkan kondisi mesin sehat dan surat-suratnya lengkap.\n\nBoleh bantu kirim foto mobil lamanya (tampak luar, interior, sama foto odometer) beserta info tipe, tahun, dan status pajaknya lewat chat ini ya Kak? Nanti tim kami bantu berikan estimasi harga terbaik, atau kalau sempat bisa langsung dibawa sekalian pas cek unit di Showroom Colomadu biar enak ngobrolnya.",
  },
] as const;

export function SalesToolkitClient({
  cars,
  referralCode,
  defaultOrigin,
}: SalesToolkitClientProps) {
  const [origin, setOrigin] = React.useState(defaultOrigin);
  const [selectedCarId, setSelectedCarId] = React.useState<string>(
    cars[0]?.id ?? ""
  );
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = React.useState<string>(
    WHATSAPP_REPLY_SCRIPTS[0].id
  );

  // Adopt live browser origin (localhost or production Vercel domain)
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const selectedCar = React.useMemo(
    () => cars.find((c) => c.id === selectedCarId) ?? cars[0] ?? null,
    [cars, selectedCarId]
  );

  const referralUrl = React.useMemo(() => {
    if (!selectedCar) return "";
    return buildPersonalReferralUrl(origin, selectedCar.slug, referralCode);
  }, [origin, selectedCar, referralCode]);

  const fbCaption = React.useMemo(() => {
    if (!selectedCar || !referralUrl) return "";
    return generateMarketplaceCaption(selectedCar, referralUrl);
  }, [selectedCar, referralUrl]);

  const tiktokCaption = React.useMemo(() => {
    if (!selectedCar || !referralUrl) return "";
    return generateTikTokCaption(selectedCar, referralUrl);
  }, [selectedCar, referralUrl]);

  const generatedFullDescription = React.useMemo(() => {
    if (!selectedCar || !referralUrl) return "";
    return generateFullDescriptionCaption(selectedCar, referralUrl);
  }, [selectedCar, referralUrl]);

  // Editable state for the 3rd tab ("Deskripsi Lengkap (Salin Bebas)")
  const [customFullText, setCustomFullText] = React.useState(
    generatedFullDescription
  );

  React.useEffect(() => {
    setCustomFullText(generatedFullDescription);
  }, [generatedFullDescription]);

  const copyToClipboard = async (text: string, key: string, label: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(`${label} berhasil disalin.`);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      toast.error("Gagal menyalin ke clipboard. Salin teks secara manual.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Referral Link & Dynamic Social Caption Generator */}
      <Card className="rh-card-surface">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Megaphone className="h-4 w-4" />
                <span>Promosi Teratribusi</span>
              </div>
              <CardTitle className="text-lg font-semibold tracking-tight">
                Generator Link Referral &amp; Caption Otomatis
              </CardTitle>
              <CardDescription className="text-xs">
                Otomatis menyisipkan deskripsi asli dan catatan kondisi tiap
                unit Ready Stock beserta tautan referral pribadi Anda.
              </CardDescription>
            </div>

            <Badge
              variant="outline"
              className="self-start rounded-md border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-xs font-semibold text-primary tabular-nums"
            >
              Ref: {referralCode}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {selectedCar ? (
            <>
              {/* Unit Selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="toolkit-car-select"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Pilih Unit Ready Stock
                </label>
                <Select
                  value={selectedCar.id}
                  onValueChange={(value) => {
                    if (value) setSelectedCarId(value);
                  }}
                >
                  <SelectTrigger
                    id="toolkit-car-select"
                    className="h-10 w-full"
                  >
                    <SelectValue>
                      {selectedCar.title} ({selectedCar.year}) —{" "}
                      {formatIDR(selectedCar.price)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {cars.map((car) => (
                      <SelectItem key={car.id} value={car.id}>
                        {car.title} ({car.year}) — {formatIDR(car.price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Personal Referral URL Box */}
              <div className="rh-panel-recessed space-y-2.5 rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Link2 className="h-3.5 w-3.5 text-primary" />
                    <span>Tautan Referral Pribadi Anda</span>
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    Cookie aktif 7 hari &bull; {selectedCar.plateCode}
                  </span>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-border bg-card px-3 py-2 font-mono text-xs text-foreground">
                    {referralUrl}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="default"
                      onClick={() =>
                        void copyToClipboard(
                          referralUrl,
                          "ref-link",
                          "Tautan referral"
                        )
                      }
                      className="h-9 gap-1.5 px-3.5 font-semibold"
                    >
                      {copiedKey === "ref-link" ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedKey === "ref-link" ? "Tersalin" : "Salin Link"}
                      </span>
                    </Button>

                    <Link
                      href={`/cars/${selectedCar.slug}?ref=${referralCode}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Buka halaman unit dengan kode referral"
                      aria-label="Buka halaman unit dengan kode referral"
                      className={cn(
                        buttonVariants({ variant: "outline", size: "icon" }),
                        "h-9 w-9"
                      )}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* 3 Caption Tabs: FB Marketplace, TikTok, and Editable Full Description */}
              <Tabs defaultValue="facebook" className="w-full">
                <TabsList className="grid h-auto w-full grid-cols-1 gap-1 sm:inline-flex sm:w-auto">
                  <TabsTrigger value="facebook">
                    Caption Facebook Marketplace
                  </TabsTrigger>
                  <TabsTrigger value="tiktok">
                    Caption TikTok / Photo Mode
                  </TabsTrigger>
                  <TabsTrigger value="full">
                    Deskripsi Lengkap (Salin Bebas)
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="facebook" className="mt-4 space-y-3">
                  <textarea
                    readOnly
                    rows={15}
                    value={fbCaption}
                    aria-label="Template caption Facebook Marketplace"
                    className="w-full rounded-xl border border-border bg-background p-4 font-sans text-xs leading-relaxed text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() =>
                        void copyToClipboard(
                          fbCaption,
                          "fb-caption",
                          "Caption Facebook Marketplace"
                        )
                      }
                      className="gap-1.5 font-semibold"
                    >
                      {copiedKey === "fb-caption" ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      <span>
                        {copiedKey === "fb-caption"
                          ? "Teks Tersalin"
                          : "Salin Teks FB Marketplace"}
                      </span>
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="tiktok" className="mt-4 space-y-3">
                  <textarea
                    readOnly
                    rows={11}
                    value={tiktokCaption}
                    aria-label="Template caption TikTok"
                    className="w-full rounded-xl border border-border bg-background p-4 font-sans text-xs leading-relaxed text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() =>
                        void copyToClipboard(
                          tiktokCaption,
                          "tt-caption",
                          "Caption TikTok"
                        )
                      }
                      className="gap-1.5 font-semibold"
                    >
                      {copiedKey === "tt-caption" ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      <span>
                        {copiedKey === "tt-caption"
                          ? "Teks Tersalin"
                          : "Salin Teks TikTok"}
                      </span>
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="full" className="mt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      Anda dapat langsung mengedit teks di bawah ini sebelum
                      menyalin untuk Instagram, OLX, atau broadcast WhatsApp.
                    </span>
                    {customFullText !== generatedFullDescription && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setCustomFullText(generatedFullDescription)
                        }
                        className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset Template</span>
                      </Button>
                    )}
                  </div>

                  <textarea
                    rows={18}
                    value={customFullText}
                    onChange={(e) => setCustomFullText(e.target.value)}
                    aria-label="Deskripsi lengkap unit yang dapat diedit"
                    className="w-full rounded-xl border border-border bg-background p-4 font-sans text-xs leading-relaxed text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                  />

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() =>
                        void copyToClipboard(
                          customFullText,
                          "full-caption",
                          "Deskripsi lengkap unit"
                        )
                      }
                      className="gap-1.5 font-semibold"
                    >
                      {copiedKey === "full-caption" ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      <span>
                        {copiedKey === "full-caption"
                          ? "Teks Tersalin"
                          : "Salin Deskripsi Lengkap"}
                      </span>
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </>
          ) : (
            <div className="rh-panel-recessed rounded-xl px-4 py-8 text-center text-sm text-muted-foreground">
              Saat ini belum ada unit berstatus Ready Stock untuk dibuatkan
              tautan promosi.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section 2: Client-Side Auto-Watermark Studio (4-Corner + JPG/PNG/WEBP) */}
      <WatermarkStudio />

      {/* Section 3: 2-Column Field Playbook (Left: 10-Angle Photo Guide, Right: WhatsApp Reply Scripts) */}
      <Card className="rh-card-surface">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <BookOpen className="h-4 w-4" />
            <span>Panduan Lapangan Sales</span>
          </div>
          <CardTitle className="text-lg font-semibold tracking-tight">
            Panduan Foto &amp; Skrip Balas Chat WhatsApp
          </CardTitle>
          <CardDescription className="text-xs">
            Standar 10 sudut pengambilan foto unit showroom di kolom kiri dan
            contoh balasan WhatsApp siap salin untuk calon pembeli di kolom
            kanan.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left Column: 10-Angle Photo Checklist */}
            <div className="space-y-3 lg:col-span-6">
              <div className="flex items-center gap-2 border-b border-border pb-2.5">
                <Camera className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Daftar 10 Sudut Foto Standar Unit
                </h3>
              </div>

              <ol className="space-y-2.5">
                {TEN_PHOTO_ANGLES.map((angle) => (
                  <li
                    key={angle.number}
                    className="rh-panel-recessed flex items-start gap-3 rounded-xl p-3"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10 font-mono text-[11px] font-bold tabular-nums text-primary">
                      {angle.number}
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-foreground">
                        {angle.title}
                      </p>
                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        {angle.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Right Column: Human WhatsApp Reply Scripts */}
            <div className="space-y-3 lg:col-span-6">
              <div className="flex items-center gap-2 border-b border-border pb-2.5">
                <MessageSquareText className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Skrip Balas Chat WhatsApp
                </h3>
              </div>

              <div className="space-y-2.5">
                {WHATSAPP_REPLY_SCRIPTS.map((item) => {
                  const isOpen = openFaqId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rh-panel-recessed overflow-hidden rounded-xl"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? "" : item.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-semibold text-foreground transition-colors hover:text-primary sm:text-sm"
                      >
                        <span>{item.scenario}</span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                            isOpen && "rotate-180 text-primary"
                          )}
                        />
                      </button>

                      {isOpen && (
                        <div className="border-t border-border bg-card/80 px-4 py-4 text-xs leading-relaxed text-foreground/90">
                          <p className="whitespace-pre-line">{item.reply}</p>
                          <div className="mt-3.5 flex justify-end">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void copyToClipboard(
                                  item.reply,
                                  `wa-reply-${item.id}`,
                                  "Skrip balasan WhatsApp"
                                )
                              }
                              className="h-8 gap-1.5 px-3 text-xs font-medium"
                            >
                              {copiedKey === `wa-reply-${item.id}` ? (
                                <Check className="h-3.5 w-3.5 text-primary" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 text-primary" />
                              )}
                              <span>
                                {copiedKey === `wa-reply-${item.id}`
                                  ? "Balasan Tersalin"
                                  : "Salin Balasan"}
                              </span>
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
