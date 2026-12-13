"use client";

import * as React from "react";
import {
  Crop,
  Loader2,
  Move,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Upload,
  ZoomIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import {
  drawShowroomWatermark,
  exportCanvasToBlob,
  loadImageElement,
  loadShowroomLogo,
  WATERMARK_POSITION_OPTIONS,
  type WatermarkPosition,
} from "@/lib/watermark";
import { cn } from "@/lib/utils";

interface ImageCropModalProps {
  open: boolean;
  file: File | null;
  queueIndex: number;
  queueTotal: number;
  applyWatermark: boolean;
  watermarkPosition: WatermarkPosition;
  onApplyWatermarkChange: (next: boolean) => void;
  onWatermarkPositionChange: (next: WatermarkPosition) => void;
  onConfirmCroppedFile: (croppedFile: File) => Promise<void>;
  onSkipCurrent: () => void;
  onCancelAll: () => void;
}

const OUTPUT_WIDTH = 1600;
const OUTPUT_HEIGHT = 1000; // Exact 16:10 ratio

const PREVIEW_BADGE_POSITION_CLASSES: Record<WatermarkPosition, string> = {
  "bottom-right": "right-3 bottom-3",
  "bottom-left": "left-3 bottom-3",
  "top-right": "right-3 top-3",
  "top-left": "left-3 top-3",
};

export function ImageCropModal({
  open,
  file,
  queueIndex,
  queueTotal,
  applyWatermark,
  watermarkPosition,
  onApplyWatermarkChange,
  onWatermarkPositionChange,
  onConfirmCroppedFile,
  onSkipCurrent,
  onCancelAll,
}: ImageCropModalProps) {
  const viewportRef = React.useRef<HTMLDivElement | null>(null);
  const dragStateRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  } | null>(null);

  const [sourceUrl, setSourceUrl] = React.useState<string | null>(null);
  const [naturalSize, setNaturalSize] = React.useState<{
    w: number;
    h: number;
  } | null>(null);
  const [viewportSize, setViewportSize] = React.useState<{
    w: number;
    h: number;
  }>({ w: 560, h: 350 });
  const [zoom, setZoom] = React.useState<number>(1);
  const [offset, setOffset] = React.useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isDragging, setIsDragging] = React.useState(false);
  const [isProcessing, setIsProcessing] = React.useState(false);

  // Load new file into object URL and reset framing
  React.useEffect(() => {
    if (!file) {
      setSourceUrl(null);
      setNaturalSize(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize(null);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Track responsive viewport width/height accurately
  React.useEffect(() => {
    const el = viewportRef.current;
    if (!el || !open) return;

    const updateRect = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
      }
    };

    updateRect();
    const observer = new ResizeObserver(updateRect);
    observer.observe(el);

    return () => observer.disconnect();
  }, [open, sourceUrl]);

  // Compute displayed image dimensions and pan clamp bounds
  const geometry = React.useMemo(() => {
    if (!naturalSize) {
      return { dispW: viewportSize.w, dispH: viewportSize.h, maxX: 0, maxY: 0 };
    }
    const baseScale = Math.max(
      viewportSize.w / naturalSize.w,
      viewportSize.h / naturalSize.h
    );
    const dispW = naturalSize.w * baseScale * zoom;
    const dispH = naturalSize.h * baseScale * zoom;
    const maxX = Math.max(0, (dispW - viewportSize.w) / 2);
    const maxY = Math.max(0, (dispH - viewportSize.h) / 2);
    return { dispW, dispH, maxX, maxY };
  }, [naturalSize, viewportSize, zoom]);

  const clampedOffset = React.useMemo(
    () => ({
      x: Math.max(-geometry.maxX, Math.min(geometry.maxX, offset.x)),
      y: Math.max(-geometry.maxY, Math.min(geometry.maxY, offset.y)),
    }),
    [geometry.maxX, geometry.maxY, offset.x, offset.y]
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isProcessing) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origOffsetX: clampedOffset.x,
      origOffsetY: clampedOffset.y,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    setOffset({
      x: Math.max(
        -geometry.maxX,
        Math.min(geometry.maxX, drag.origOffsetX + dx)
      ),
      y: Math.max(
        -geometry.maxY,
        Math.min(geometry.maxY, drag.origOffsetY + dy)
      ),
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === event.pointerId) {
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  const handleResetFraming = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleConfirm = async () => {
    if (!file || !sourceUrl || !naturalSize || isProcessing) return;

    setIsProcessing(true);
    try {
      const photoImg = await loadImageElement(sourceUrl);
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_WIDTH;
      canvas.height = OUTPUT_HEIGHT;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Browser tidak mendukung HTML5 Canvas 2D.");
      }

      // Exact WYSIWYG projection from viewport to 1600x1000 canvas
      const ratio = OUTPUT_WIDTH / viewportSize.w;
      const drawW = geometry.dispW * ratio;
      const drawH = geometry.dispH * ratio;
      const drawX = (OUTPUT_WIDTH - drawW) / 2 + clampedOffset.x * ratio;
      const drawY = (OUTPUT_HEIGHT - drawH) / 2 + clampedOffset.y * ratio;

      ctx.fillStyle = "#09090B";
      ctx.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
      ctx.drawImage(photoImg, drawX, drawY, drawW, drawH);

      if (applyWatermark) {
        const logoImg = await loadShowroomLogo();
        drawShowroomWatermark(
          ctx,
          OUTPUT_WIDTH,
          OUTPUT_HEIGHT,
          logoImg,
          watermarkPosition
        );
      }

      const blob = await exportCanvasToBlob(canvas, "image/webp", 0.9);
      const baseName = file.name.replace(/\.[^.]+$/, "") || "unit-photo";
      const croppedFile = new File([blob], `${baseName}.webp`, {
        type: "image/webp",
      });

      await onConfirmCroppedFile(croppedFile);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog
      open={open && Boolean(file)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isProcessing) {
          onCancelAll();
        }
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-6">
            <DialogTitle className="flex items-center gap-2">
              <Crop className="h-4 w-4 text-primary" />
              <span>Atur Framing Foto (Rasio 16:10)</span>
            </DialogTitle>
            {queueTotal > 1 && (
              <span className="rh-panel-recessed rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-foreground">
                Foto {queueIndex + 1} / {queueTotal}
              </span>
            )}
          </div>
          <DialogDescription className="text-xs">
            Geser posisi mobil dan atur zoom agar pas dengan rasio kartu katalog
            showroom (16:10) sebelum diunggah.
          </DialogDescription>
        </DialogHeader>

        {/* Interactive 16:10 Crop Viewport */}
        <div className="space-y-4">
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={cn(
              "relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950 select-none touch-none",
              isDragging ? "cursor-grabbing" : "cursor-grab"
            )}
          >
            {sourceUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={sourceUrl}
                alt="Preview crop foto unit"
                draggable={false}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  setNaturalSize({
                    w: img.naturalWidth,
                    h: img.naturalHeight,
                  });
                }}
                style={{
                  width: `${geometry.dispW}px`,
                  height: `${geometry.dispH}px`,
                  transform: `translate(calc(-50% + ${clampedOffset.x}px), calc(-50% + ${clampedOffset.y}px))`,
                }}
                className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
              />
            )}

            {/* Subtle Rule-of-Thirds Grid Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
            >
              <div className="border-r border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-b border-white/15" />
              <div className="border-r border-white/15" />
              <div className="border-r border-white/15" />
              <div />
            </div>

            {/* Live Watermark Position Preview */}
            {applyWatermark && (
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute z-10 flex items-center gap-2 overflow-hidden rounded-md border border-white/15 bg-zinc-950/85 px-2.5 py-1.5 text-[10px] text-zinc-100",
                  PREVIEW_BADGE_POSITION_CLASSES[watermarkPosition]
                )}
              >
                <span className="h-5 w-1 rounded-full bg-amber-500" />
                <div className="leading-tight">
                  <p className="font-bold tracking-wide text-zinc-50">
                    RH AUTOCARS SOLO
                  </p>
                  <p className="text-[8px] font-semibold tracking-wider text-amber-500">
                    WATERMARK AKTIF
                  </p>
                </div>
              </div>
            )}

            <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-zinc-950/75 px-2.5 py-0.5 text-[10px] font-medium text-zinc-200">
              <span className="inline-flex items-center gap-1">
                <Move className="h-3 w-3 text-amber-500" />
                <span>Geser foto untuk atur posisi</span>
              </span>
            </div>
          </div>

          {/* Zoom Slider & Reset */}
          <div className="rh-panel-recessed space-y-2.5 rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <ZoomIn className="h-3.5 w-3.5 text-primary" />
                <span>Pembesaran (Zoom)</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold tabular-nums text-primary">
                  {zoom.toFixed(2)}x
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFraming}
                  className="h-6 px-2 text-[11px]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </Button>
              </div>
            </div>

            <Slider
              value={[Math.round(zoom * 100)]}
              min={100}
              max={250}
              step={5}
              onValueChange={(val) => {
                const next = Array.isArray(val) ? val[0] : val;
                if (typeof next === "number") {
                  setZoom(next / 100);
                }
              }}
              aria-label="Zoom framing foto"
            />
          </div>

          {/* Auto-Watermark Toggle & 4-Corner Selector */}
          <div className="rh-panel-recessed space-y-3 rounded-xl p-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Tempel Watermark RH Autocars Otomatis
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Diproses di browser sebelum dikirim ke Supabase Storage.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={applyWatermark}
                onChange={(e) => onApplyWatermarkChange(e.target.checked)}
                className="h-4 w-4 shrink-0 accent-amber-500"
              />
            </label>

            {applyWatermark && (
              <div className="space-y-1.5 border-t border-border pt-2.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Posisi Sudut Watermark
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {WATERMARK_POSITION_OPTIONS.map((opt) => {
                    const selected = watermarkPosition === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onWatermarkPositionChange(opt.value)}
                        className={cn(
                          "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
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
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            disabled={isProcessing}
            onClick={onCancelAll}
          >
            Batal
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {queueTotal > 1 && (
              <Button
                type="button"
                variant="outline"
                disabled={isProcessing}
                onClick={onSkipCurrent}
                className="gap-1.5"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>Lewati</span>
              </Button>
            )}

            <Button
              type="button"
              disabled={isProcessing || !naturalSize}
              onClick={() => void handleConfirm()}
              className="gap-1.5 font-semibold"
            >
              {isProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>
                {isProcessing
                  ? "Mengunggah..."
                  : queueIndex + 1 < queueTotal
                    ? "Crop & Lanjut"
                    : "Crop & Unggah Foto"}
              </span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
