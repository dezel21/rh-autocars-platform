"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Link2,
  Loader2,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  createCarAction,
  updateCarAction,
} from "@/app/dashboard/cars/actions";
import { ImageCropModal } from "@/components/image-crop-modal";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CarFormValues } from "@/lib/car-validation";
import {
  WATERMARK_POSITION_OPTIONS,
  type WatermarkPosition,
} from "@/lib/watermark";
import { cn } from "@/lib/utils";

interface AdminCarFormProps {
  mode: "create" | "edit";
  carId?: string;
  initialData?: CarFormValues;
}

const DEFAULT_FORM_VALUES: CarFormValues = {
  title: "",
  brand: "Toyota",
  model: "",
  variant: "",
  year: 2023,
  price: 350_000_000,
  mileageKm: 25_000,
  transmission: "AUTOMATIC",
  fuelType: "PETROL",
  engineCc: 1500,
  color: "",
  plateCode: "AD 1011 XX",
  taxStatus: "Pajak Hidup (08/2027)",
  locationCity: "Solo",
  status: "AVAILABLE",
  isFeatured: false,
  description: "",
  images: [],
  engineHealthy: true,
  undercarriageHealthy: true,
  accidentFree: true,
  floodFree: true,
  documentsComplete: true,
  inspectorNotes:
    "Mesin halus dan responsif, kaki-kaki senyap, interior bersih terawat, STNK dan BPKB asli siap dicek langsung di showroom.",
};

const TRANSMISSION_LABELS: Record<CarFormValues["transmission"], string> = {
  AUTOMATIC: "Otomatis (AT)",
  MANUAL: "Manual (MT)",
};

const FUEL_LABELS: Record<CarFormValues["fuelType"], string> = {
  PETROL: "Bensin",
  DIESEL: "Diesel",
  HYBRID: "Hybrid",
};

const STATUS_LABELS: Record<CarFormValues["status"], string> = {
  AVAILABLE: "Ready Stock (Tersedia)",
  BOOKED: "Internal Booked",
  SOLD: "Terjual (Sold)",
};

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // Pre-crop raw photo limit; exported 16:10 webp is < 500 KB
const MAX_CAR_PHOTOS = 20;

export function AdminCarForm({
  mode,
  carId,
  initialData,
}: AdminCarFormProps) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [form, setForm] = React.useState<CarFormValues>(
    initialData ?? DEFAULT_FORM_VALUES
  );
  const [manualImageUrl, setManualImageUrl] = React.useState("");
  const [applyWatermarkOnUpload, setApplyWatermarkOnUpload] =
    React.useState(true);
  const [watermarkPosition, setWatermarkPosition] =
    React.useState<WatermarkPosition>("bottom-right");
  const [cropQueue, setCropQueue] = React.useState<File[]>([]);
  const [cropQueueIndex, setCropQueueIndex] = React.useState(0);
  const [isUploading, setIsUploading] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [errorSummary, setErrorSummary] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<
    Record<string, string[] | undefined>
  >({});

  const updateField = <K extends keyof CarFormValues>(
    key: K,
    value: CarFormValues[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleFileSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    if (selectedFiles.length === 0) return;

    const remainingSlots = MAX_CAR_PHOTOS - form.images.length;
    if (remainingSlots <= 0) {
      toast.error(`Batas maksimal ${MAX_CAR_PHOTOS} foto per unit telah tercapai.`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const validFiles: File[] = [];
    for (const file of selectedFiles.slice(0, remainingSlots)) {
      if (!ALLOWED_TYPES.has(file.type)) {
        toast.error(`Format ${file.name} tidak didukung`, {
          description: "Gunakan gambar berformat JPG, PNG, atau WEBP.",
        });
        continue;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error(`Ukuran ${file.name} terlalu besar`, {
          description: "Pilih file foto sumber di bawah 12 MB.",
        });
        continue;
      }
      validFiles.push(file);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (validFiles.length > 0) {
      setCropQueue(validFiles);
      setCropQueueIndex(0);
    }
  };

  const advanceCropQueue = () => {
    setCropQueueIndex((prevIdx) => {
      const nextIdx = prevIdx + 1;
      if (nextIdx >= cropQueue.length) {
        setCropQueue([]);
        return 0;
      }
      return nextIdx;
    });
  };

  const handleConfirmCroppedUpload = async (croppedFile: File) => {
    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("file", croppedFile);

      const res = await fetch("/api/upload", {
        method: "POST",
        body,
      });

      const payload = (await res.json()) as { url?: string; error?: string };

      if (!res.ok || !payload.url) {
        toast.error("Gagal mengunggah foto ke storage", {
          description: payload.error || "Periksa koneksi storage Supabase.",
        });
        return;
      }

      setForm((prev) => {
        if (prev.images.length >= MAX_CAR_PHOTOS) return prev;
        const hasExistingPrimary = prev.images.some((img) => img.isPrimary);
        return {
          ...prev,
          images: [
            ...prev.images,
            {
              url: payload.url!,
              isPrimary: !hasExistingPrimary,
            },
          ],
        };
      });
      setFieldErrors((prev) => ({ ...prev, images: undefined }));
      toast.success("Foto 16:10 berhasil diunggah.");
      advanceCropQueue();
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddManualUrl = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith("/") && !/^https?:\/\//i.test(trimmed)) {
      toast.error("URL foto tidak valid", {
        description: "Gunakan URL diawali https:// atau /images/.",
      });
      return;
    }
    if (form.images.length >= MAX_CAR_PHOTOS) {
      toast.error(`Maksimal ${MAX_CAR_PHOTOS} foto per unit.`);
      return;
    }

    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          url: trimmed,
          isPrimary: prev.images.length === 0,
        },
      ],
    }));
    setManualImageUrl("");
    setFieldErrors((prev) => ({ ...prev, images: undefined }));
  };

  const handleSetPrimary = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, idx) => ({
        ...img,
        isPrimary: idx === index,
      })),
    }));
  };

  const handleRemoveImage = (index: number) => {
    setForm((prev) => {
      const next = prev.images.filter((_, idx) => idx !== index);
      if (next.length > 0 && !next.some((img) => img.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return { ...prev, images: next };
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving || isUploading) return;

    setErrorSummary(null);
    setFieldErrors({});
    setIsSaving(true);

    try {
      const result =
        mode === "edit" && carId
          ? await updateCarAction(carId, form)
          : await createCarAction(form);

      if (!result.ok) {
        setErrorSummary(result.error);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        toast.error("Gagal menyimpan unit", { description: result.error });
        return;
      }

      toast.success(
        mode === "edit"
          ? "Perubahan unit berhasil disimpan."
          : "Unit baru berhasil ditambahkan ke inventaris."
      );
      router.push("/dashboard/cars");
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const conditionCheckItems = [
    {
      key: "engineHealthy" as const,
      title: "Mesin & Transmisi",
      subtitle: "Responsif, kering tanpa rembesan, dan terawat berkala.",
    },
    {
      key: "undercarriageHealthy" as const,
      title: "Kaki-Kaki & Suspensi",
      subtitle: "Stabil, senyap, dan layak pakai perjalanan luar kota.",
    },
    {
      key: "accidentFree" as const,
      title: "Struktur Rangka & Bodi (Bebas Bekas Tabrak)",
      subtitle: "Tulang sasis dan pilar utuh tanpa riwayat benturan berat.",
    },
    {
      key: "floodFree" as const,
      title: "Interior & Kelistrikan (Bebas Bekas Banjir)",
      subtitle: "Kabin bersih, kelistrikan normal, bebas bekas rendaman air.",
    },
    {
      key: "documentsComplete" as const,
      title: "Kelengkapan Dokumen (STNK, BPKB & Faktur)",
      subtitle: "STNK, BPKB, faktur kendaraan, dan kunci cadangan lengkap.",
    },
  ];

  const renderFieldError = (field: keyof CarFormValues) => {
    const messages = fieldErrors[field];
    if (!messages || messages.length === 0) return null;
    return <p className="mt-1 text-xs text-destructive">{messages[0]}</p>;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errorSummary && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorSummary}</span>
        </div>
      )}

      {/* Section 1: Vehicle Identity & Core Specifications */}
      <Card className="rh-card-surface">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-base font-semibold">
            Identitas &amp; Spesifikasi Unit
          </CardTitle>
          <CardDescription className="text-xs">
            Gunakan kode plat fiktif (AD 1001 XX – AD 1099 XX) dan data harga
            pasar sintetis untuk keamanan portofolio publik.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="car-title"
                className="text-xs font-medium text-muted-foreground"
              >
                Judul Lengkap Unit
              </label>
              <Input
                id="car-title"
                required
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Contoh: Toyota Innova Reborn 2.4 V Diesel"
                className="mt-1.5 h-10"
              />
              {renderFieldError("title")}
            </div>

            <div>
              <label
                htmlFor="car-brand"
                className="text-xs font-medium text-muted-foreground"
              >
                Merek
              </label>
              <Input
                id="car-brand"
                required
                value={form.brand}
                onChange={(e) => updateField("brand", e.target.value)}
                placeholder="Toyota / Honda / Mitsubishi / Hyundai"
                className="mt-1.5 h-10"
              />
              {renderFieldError("brand")}
            </div>

            <div>
              <label
                htmlFor="car-model"
                className="text-xs font-medium text-muted-foreground"
              >
                Model
              </label>
              <Input
                id="car-model"
                required
                value={form.model}
                onChange={(e) => updateField("model", e.target.value)}
                placeholder="Contoh: Innova Reborn"
                className="mt-1.5 h-10"
              />
              {renderFieldError("model")}
            </div>

            <div>
              <label
                htmlFor="car-variant"
                className="text-xs font-medium text-muted-foreground"
              >
                Varian / Tipe
              </label>
              <Input
                id="car-variant"
                required
                value={form.variant}
                onChange={(e) => updateField("variant", e.target.value)}
                placeholder="Contoh: 2.4 V Diesel"
                className="mt-1.5 h-10"
              />
              {renderFieldError("variant")}
            </div>

            <div>
              <label
                htmlFor="car-color"
                className="text-xs font-medium text-muted-foreground"
              >
                Warna Eksterior
              </label>
              <Input
                id="car-color"
                required
                value={form.color}
                onChange={(e) => updateField("color", e.target.value)}
                placeholder="Contoh: Attitude Black"
                className="mt-1.5 h-10"
              />
              {renderFieldError("color")}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="car-year"
                className="text-xs font-medium text-muted-foreground"
              >
                Tahun
              </label>
              <Input
                id="car-year"
                type="number"
                required
                min={1995}
                max={2030}
                value={form.year}
                onChange={(e) => updateField("year", Number(e.target.value))}
                className="mt-1.5 h-10 tabular-nums"
              />
              {renderFieldError("year")}
            </div>

            <div>
              <label
                htmlFor="car-price"
                className="text-xs font-medium text-muted-foreground"
              >
                Harga Tunai (Rp)
              </label>
              <Input
                id="car-price"
                type="number"
                required
                min={10_000_000}
                step={500_000}
                value={form.price}
                onChange={(e) => updateField("price", Number(e.target.value))}
                className="mt-1.5 h-10 tabular-nums"
              />
              {renderFieldError("price")}
            </div>

            <div>
              <label
                htmlFor="car-mileage"
                className="text-xs font-medium text-muted-foreground"
              >
                Kilometer (km)
              </label>
              <Input
                id="car-mileage"
                type="number"
                required
                min={0}
                value={form.mileageKm}
                onChange={(e) =>
                  updateField("mileageKm", Number(e.target.value))
                }
                className="mt-1.5 h-10 tabular-nums"
              />
              {renderFieldError("mileageKm")}
            </div>

            <div>
              <label
                htmlFor="car-engine-cc"
                className="text-xs font-medium text-muted-foreground"
              >
                Kapasitas Mesin (cc)
              </label>
              <Input
                id="car-engine-cc"
                type="number"
                required
                min={600}
                max={8000}
                value={form.engineCc}
                onChange={(e) =>
                  updateField("engineCc", Number(e.target.value))
                }
                className="mt-1.5 h-10 tabular-nums"
              />
              {renderFieldError("engineCc")}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="car-transmission"
                className="text-xs font-medium text-muted-foreground"
              >
                Transmisi
              </label>
              <Select
                value={form.transmission}
                onValueChange={(value) => {
                  if (value === "AUTOMATIC" || value === "MANUAL") {
                    updateField("transmission", value);
                  }
                }}
              >
                <SelectTrigger id="car-transmission" className="mt-1.5 h-10 w-full">
                  <SelectValue>
                    {TRANSMISSION_LABELS[form.transmission]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AUTOMATIC">Otomatis (AT)</SelectItem>
                  <SelectItem value="MANUAL">Manual (MT)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label
                htmlFor="car-fuel"
                className="text-xs font-medium text-muted-foreground"
              >
                Bahan Bakar
              </label>
              <Select
                value={form.fuelType}
                onValueChange={(value) => {
                  if (
                    value === "PETROL" ||
                    value === "DIESEL" ||
                    value === "HYBRID"
                  ) {
                    updateField("fuelType", value);
                  }
                }}
              >
                <SelectTrigger id="car-fuel" className="mt-1.5 h-10 w-full">
                  <SelectValue>{FUEL_LABELS[form.fuelType]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PETROL">Bensin</SelectItem>
                  <SelectItem value="DIESEL">Diesel</SelectItem>
                  <SelectItem value="HYBRID">Hybrid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label
                htmlFor="car-status"
                className="text-xs font-medium text-muted-foreground"
              >
                Status Unit
              </label>
              <Select
                value={form.status}
                onValueChange={(value) => {
                  if (
                    value === "AVAILABLE" ||
                    value === "BOOKED" ||
                    value === "SOLD"
                  ) {
                    updateField("status", value);
                  }
                }}
              >
                <SelectTrigger id="car-status" className="mt-1.5 h-10 w-full">
                  <SelectValue>{STATUS_LABELS[form.status]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVAILABLE">
                    Ready Stock (Tersedia)
                  </SelectItem>
                  <SelectItem value="BOOKED">Internal Booked</SelectItem>
                  <SelectItem value="SOLD">Terjual (Sold)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="car-plate"
                className="text-xs font-medium text-muted-foreground"
              >
                Kode Plat Sintetis
              </label>
              <Input
                id="car-plate"
                required
                value={form.plateCode}
                onChange={(e) =>
                  updateField("plateCode", e.target.value.toUpperCase())
                }
                placeholder="AD 1011 XX"
                className="mt-1.5 h-10 font-mono uppercase tabular-nums"
              />
              {renderFieldError("plateCode")}
            </div>

            <div>
              <label
                htmlFor="car-tax"
                className="text-xs font-medium text-muted-foreground"
              >
                Status Pajak
              </label>
              <Input
                id="car-tax"
                required
                value={form.taxStatus}
                onChange={(e) => updateField("taxStatus", e.target.value)}
                placeholder="Pajak Hidup (08/2027)"
                className="mt-1.5 h-10 tabular-nums"
              />
              {renderFieldError("taxStatus")}
            </div>

            <div>
              <label
                htmlFor="car-city"
                className="text-xs font-medium text-muted-foreground"
              >
                Kota Lokasi Unit
              </label>
              <Input
                id="car-city"
                required
                value={form.locationCity}
                onChange={(e) => updateField("locationCity", e.target.value)}
                placeholder="Solo"
                className="mt-1.5 h-10"
              />
              {renderFieldError("locationCity")}
            </div>
          </div>

          <div>
            <label
              htmlFor="car-description"
              className="text-xs font-medium text-muted-foreground"
            >
              Deskripsi Unit
            </label>
            <textarea
              id="car-description"
              rows={4}
              required
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Tuliskan riwayat pemakaian, keunggulan fitur utama, dan catatan perawatan berkala secara faktual."
              className="mt-1.5 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
            {renderFieldError("description")}
          </div>

          <label className="rh-panel-recessed flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm">
            <div>
              <p className="font-medium text-foreground">
                Tandai sebagai Unit Unggulan
              </p>
              <p className="text-xs text-muted-foreground">
                Unit unggulan diprioritaskan di urutan atas Katalog Ready Stock.
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => updateField("isFeatured", e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
          </label>
        </CardContent>
      </Card>

      {/* Section 2: Multi-Photo Manager (Supabase Storage Upload + URL) */}
      <Card className="rh-card-surface">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <ImagePlus className="h-4 w-4 text-primary" />
                <span>Galeri Foto Unit</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Pilih foto JPG, PNG, atau WEBP untuk diatur framing 16:10 dan
                opsi watermark otomatis sebelum diunggah ke Supabase Storage
                (maks. 20 foto).
              </CardDescription>
            </div>
            <Badge variant="outline" className="self-start text-xs tabular-nums">
              {form.images.length} / {MAX_CAR_PHOTOS} foto
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {/* Auto-Watermark Preference Strip */}
          <div className="rh-panel-recessed flex flex-col gap-3 rounded-xl p-3.5 lg:flex-row lg:items-center lg:justify-between">
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={applyWatermarkOnUpload}
                onChange={(e) => setApplyWatermarkOnUpload(e.target.checked)}
                className="h-4 w-4 shrink-0 accent-amber-500"
              />
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Tempel Watermark RH Autocars Otomatis
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Otomatis menempelkan badge showroom di sudut pilihan setelah
                  tahap crop 16:10.
                </p>
              </div>
            </label>

            {applyWatermarkOnUpload && (
              <div className="flex flex-wrap items-center gap-1.5">
                {WATERMARK_POSITION_OPTIONS.map((opt) => {
                  const active = watermarkPosition === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setWatermarkPosition(opt.value)}
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "border-primary bg-primary/15 text-primary font-semibold"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upload Trigger & Manual URL Input */}
          <div className="grid gap-3 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileSelection}
                className="sr-only"
                id="car-photo-upload-input"
              />
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={isUploading || form.images.length >= MAX_CAR_PHOTOS}
                onClick={() => fileInputRef.current?.click()}
                className="h-10 w-full justify-center gap-2 border-dashed"
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <Upload className="h-4 w-4 text-primary" />
                )}
                <span>
                  {isUploading
                    ? "Mengunggah ke Supabase..."
                    : "Pilih & Crop Foto (16:10)"}
                </span>
              </Button>
            </div>

            <div className="flex items-center gap-2 lg:col-span-7">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  value={manualImageUrl}
                  onChange={(e) => setManualImageUrl(e.target.value)}
                  placeholder="Atau tempel URL foto (/images/cars/... atau https://...)"
                  aria-label="Tambah foto dari URL"
                  className="h-10 pl-9"
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={handleAddManualUrl}
                className="h-10 shrink-0 px-4"
              >
                Tambah URL
              </Button>
            </div>
          </div>

          {renderFieldError("images")}

          {/* Uploaded Photo Grid */}
          {form.images.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {form.images.map((img, index) => (
                <div
                  key={`${img.url}-${index}`}
                  className={cn(
                    "overflow-hidden rounded-xl border bg-background",
                    img.isPrimary
                      ? "border-primary ring-2 ring-primary/25"
                      : "border-border"
                  )}
                >
                  <div className="relative aspect-[16/10] w-full bg-zinc-100 dark:bg-zinc-950">
                    <Image
                      src={img.url}
                      alt={`Foto unit ${index + 1}`}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover"
                    />
                    {img.isPrimary && (
                      <div className="absolute top-2.5 left-2.5">
                        <Badge className="gap-1 rounded px-2 py-0.5 text-[11px] font-semibold">
                          <Star className="h-3 w-3 fill-current" />
                          <span>Foto Utama</span>
                        </Badge>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 p-2.5">
                    <Button
                      type="button"
                      variant={img.isPrimary ? "secondary" : "outline"}
                      size="sm"
                      disabled={img.isPrimary}
                      onClick={() => handleSetPrimary(index)}
                      className="h-7 text-xs"
                    >
                      {img.isPrimary ? "Cover Aktif" : "Jadikan Utama"}
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus foto ${index + 1}`}
                      onClick={() => handleRemoveImage(index)}
                      className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rh-panel-recessed rounded-xl px-4 py-8 text-center text-xs text-muted-foreground">
              Belum ada foto dipilih. Unggah minimal 1 foto unit melalui
              Supabase Storage atau tambahkan URL gambar di atas.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section 3: Qualitative Vehicle Condition Checkpoints */}
      <Card className="rh-card-surface">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Kelayakan &amp; Kondisi Unit</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Status pengecekan ini langsung ditampilkan pada kartu Kelayakan &amp;
            Kondisi Unit di halaman detail kendaraan publik.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {conditionCheckItems.map((item) => {
              const checked = form[item.key];
              return (
                <label
                  key={item.key}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                    checked
                      ? "border-primary/40 bg-primary/5"
                      : "border-border bg-background"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updateField(item.key, e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-amber-500"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {item.title}
                      </span>
                      {checked && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.subtitle}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="car-condition-notes"
              className="text-xs font-medium text-muted-foreground"
            >
              Catatan Kondisi Unit
            </label>
            <textarea
              id="car-condition-notes"
              rows={3}
              required
              value={form.inspectorNotes}
              onChange={(e) => updateField("inspectorNotes", e.target.value)}
              placeholder="Ringkasan kondisi aktual mesin, bodi, interior, dan kelengkapan dokumen unit."
              className="mt-1.5 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
            {renderFieldError("inspectorNotes")}
          </div>
        </CardContent>
      </Card>

      {/* Form Footer Actions */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/dashboard/cars"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-10 justify-center gap-1.5"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Unit</span>
        </Link>

        <Button
          type="submit"
          size="lg"
          disabled={isSaving || isUploading}
          className="h-10 justify-center gap-2 px-6 font-semibold"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>
            {isSaving
              ? "Menyimpan..."
              : mode === "edit"
                ? "Simpan Perubahan Unit"
                : "Simpan Unit Baru"}
          </span>
        </Button>
      </div>
      {/* Interactive 16:10 Crop & Auto-Watermark Modal */}
      <ImageCropModal
        open={cropQueue.length > 0}
        file={cropQueue[cropQueueIndex] ?? null}
        queueIndex={cropQueueIndex}
        queueTotal={cropQueue.length}
        applyWatermark={applyWatermarkOnUpload}
        watermarkPosition={watermarkPosition}
        onApplyWatermarkChange={setApplyWatermarkOnUpload}
        onWatermarkPositionChange={setWatermarkPosition}
        onConfirmCroppedFile={handleConfirmCroppedUpload}
        onSkipCurrent={advanceCropQueue}
        onCancelAll={() => {
          setCropQueue([]);
          setCropQueueIndex(0);
        }}
      />
    </form>
  );
}
