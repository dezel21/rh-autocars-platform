"use client";

import * as React from "react";
import {
  CornerDownRight,
  Download,
  FileImage,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  buildWatermarkedFilename,
  drawShowroomWatermark,
  EXPORT_FORMAT_OPTIONS,
  exportCanvasToBlob,
  loadImageElement,
  loadShowroomLogo,
  WATERMARK_POSITION_OPTIONS,
  type ExportImageFormat,
  type WatermarkPosition,
} from "@/lib/watermark";
import { cn } from "@/lib/utils";

interface WatermarkedPhoto {
  id: string;
  sourceFile: File;
  originalName: string;
  downloadName: string;
  previewUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

async function renderPhotoFileWithWatermark(
  file: File,
  position: WatermarkPosition,
  format: ExportImageFormat
): Promise<{
  previewUrl: string;
  downloadName: string;
  width: number;
  height: number;
  sizeBytes: number;
}> {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const [photoImg, logoImg] = await Promise.all([
      loadImageElement(sourceUrl),
      loadShowroomLogo(),
    ]);

    const width = photoImg.naturalWidth;
    const height = photoImg.naturalHeight;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser tidak mendukung HTML5 Canvas 2D.");
    }

    ctx.drawImage(photoImg, 0, 0, width, height);
    drawShowroomWatermark(ctx, width, height, logoImg, position);

    const blob = await exportCanvasToBlob(canvas, format, 0.92);
    const previewUrl = URL.createObjectURL(blob);

    return {
      previewUrl,
      downloadName: buildWatermarkedFilename(file.name, format),
      width,
      height,
      sizeBytes: blob.size,
    };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

export function WatermarkStudio() {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [position, setPosition] =
    React.useState<WatermarkPosition>("bottom-right");
  const [outputFormat, setOutputFormat] =
    React.useState<ExportImageFormat>("image/jpeg");
  const [photos, setPhotos] = React.useState<WatermarkedPhoto[]>([]);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const photosRef = React.useRef<WatermarkedPhoto[]>([]);
  photosRef.current = photos;

  React.useEffect(() => {
    return () => {
      for (const item of photosRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  // Re-render existing previews in real time when position or output format changes
  const rerenderAll = React.useCallback(
    async (nextPosition: WatermarkPosition, nextFormat: ExportImageFormat) => {
      const currentList = photosRef.current;
      if (currentList.length === 0) return;

      setIsProcessing(true);
      try {
        const updated: WatermarkedPhoto[] = [];
        for (const item of currentList) {
          const rendered = await renderPhotoFileWithWatermark(
            item.sourceFile,
            nextPosition,
            nextFormat
          );
          updated.push({
            ...item,
            ...rendered,
          });
        }

        // Revoke previous object URLs cleanly after swap
        for (const oldItem of currentList) {
          URL.revokeObjectURL(oldItem.previewUrl);
        }
        setPhotos(updated);
      } catch (error) {
        toast.error("Gagal memperbarui preview watermark", {
          description:
            error instanceof Error ? error.message : "Silakan coba kembali.",
        });
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  const handlePositionChange = (nextPosition: WatermarkPosition) => {
    if (nextPosition === position) return;
    setPosition(nextPosition);
    void rerenderAll(nextPosition, outputFormat);
  };

  const handleFormatChange = (nextFormat: ExportImageFormat) => {
    if (nextFormat === outputFormat) return;
    setOutputFormat(nextFormat);
    void rerenderAll(position, nextFormat);
  };

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setIsProcessing(true);

    try {
      const processed: WatermarkedPhoto[] = [];

      for (const file of files) {
        if (!ALLOWED_TYPES.has(file.type)) {
          toast.error(`Format ${file.name} tidak didukung`, {
            description: "Pilih file gambar berformat JPG, PNG, atau WEBP.",
          });
          continue;
        }

        const rendered = await renderPhotoFileWithWatermark(
          file,
          position,
          outputFormat
        );

        processed.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          sourceFile: file,
          originalName: file.name,
          ...rendered,
        });
      }

      if (processed.length > 0) {
        setPhotos((prev) => [...processed, ...prev]);
        toast.success(
          `${processed.length} foto berhasil diberi watermark RH Autocars Solo.`
        );
      }
    } catch (error) {
      toast.error("Gagal memproses watermark", {
        description:
          error instanceof Error ? error.message : "Silakan coba kembali.",
      });
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    void processFiles(selected);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const dropped = Array.from(event.dataTransfer.files ?? []);
    void processFiles(dropped);
  };

  const handleDownloadOne = (item: WatermarkedPhoto) => {
    const link = document.createElement("a");
    link.href = item.previewUrl;
    link.download = item.downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAll = () => {
    for (const item of photos) {
      handleDownloadOne(item);
    }
    toast.success(`Mengunduh ${photos.length} foto hasil watermark.`);
  };

  const handleRemoveOne = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleClearAll = () => {
    for (const item of photos) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setPhotos([]);
  };

  return (
    <Card className="rh-card-surface">
      <CardHeader className="border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <ShieldCheck className="h-4 w-4" />
            <span>Proses Lokal di Browser (Tanpa Upload Server)</span>
          </div>
          <CardTitle className="text-lg font-semibold tracking-tight">
            Studio Watermark Logo Showroom
          </CardTitle>
          <CardDescription className="text-xs">
            Pilih foto mentah unit mobil, atur sudut penempatan badge{" "}
            <span className="font-semibold text-foreground">
              RH AUTOCARS SOLO
            </span>
            , dan unduh dalam format JPG, PNG, atau WEBP siap posting.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Controls Row: 4-Corner Position + Output Format */}
        <div className="grid gap-3 lg:grid-cols-12">
          <div className="rh-panel-recessed space-y-2 rounded-xl p-3.5 lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <CornerDownRight className="h-3.5 w-3.5 text-primary" />
              <span>Posisi Watermark (Live Preview)</span>
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {WATERMARK_POSITION_OPTIONS.map((opt) => {
                const selected = position === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handlePositionChange(opt.value)}
                    className={cn(
                      "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-60",
                      selected
                        ? "border-primary bg-primary/15 text-primary font-semibold"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rh-panel-recessed space-y-2 rounded-xl p-3.5 lg:col-span-5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <FileImage className="h-3.5 w-3.5 text-primary" />
              <span>Format File Unduhan</span>
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {EXPORT_FORMAT_OPTIONS.map((opt) => {
                const selected = outputFormat === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleFormatChange(opt.value)}
                    className={cn(
                      "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-60",
                      selected
                        ? "border-primary bg-primary text-primary-foreground font-semibold"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dropzone & File Trigger */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="rh-panel-recessed flex flex-col items-center justify-center rounded-xl border-dashed px-6 py-8 text-center"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileChange}
            className="sr-only"
            id="watermark-photo-input"
          />

          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card">
            {isProcessing ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <ImagePlus className="h-5 w-5 text-primary" />
            )}
          </div>

          <p className="mt-3 text-sm font-semibold text-foreground">
            {isProcessing
              ? "Memproses watermark pada foto..."
              : "Tarik foto ke sini atau pilih dari perangkat"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Mendukung banyak foto sekaligus (JPG, PNG, WEBP). Mengubah sudut
            atau format akan langsung memperbarui seluruh preview.
          </p>

          <Button
            type="button"
            variant="default"
            size="default"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 gap-2 font-semibold"
          >
            <Upload className="h-4 w-4" />
            <span>Pilih Foto Mobil</span>
          </Button>
        </div>

        {/* Processed Previews */}
        {photos.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Hasil Watermark Siap Posting
                </span>
                <Badge variant="outline" className="text-[11px] tabular-nums">
                  {photos.length} Foto
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                {photos.length > 1 && (
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={handleDownloadAll}
                    className="h-8 gap-1.5 text-xs font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh Semua</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearAll}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Bersihkan</span>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-border bg-background"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={`Hasil watermark ${item.originalName}`}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="space-y-2.5 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {item.downloadName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {item.width} &times; {item.height} px &bull;{" "}
                        {formatFileSize(item.sizeBytes)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => handleDownloadOne(item)}
                        className="h-8 flex-1 justify-center gap-1.5 text-xs font-semibold"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Unduh Foto Watermark</span>
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Hapus preview ${item.originalName}`}
                        onClick={() => handleRemoveOne(item.id)}
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
