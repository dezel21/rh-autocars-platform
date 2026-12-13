"use client";

import * as React from "react";
import Image from "next/image";
import { CarStatus } from "@prisma/client";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface GalleryImageItem {
  id: string;
  url: string;
  isPrimary: boolean;
}

interface CarGalleryProps {
  images: GalleryImageItem[];
  title: string;
  status: CarStatus;
}

const FALLBACK_IMAGE: GalleryImageItem = {
  id: "fallback",
  url: "/images/cars/showroom-interior.svg",
  isPrimary: true,
};

export function CarGallery({ images, title, status }: CarGalleryProps) {
  const galleryItems = images.length > 0 ? images : [FALLBACK_IMAGE];
  const [activeIndex, setActiveIndex] = React.useState(0);

  const safeIndex = activeIndex < galleryItems.length ? activeIndex : 0;
  const activeImage = galleryItems[safeIndex];
  const hasMultiple = galleryItems.length > 1;
  const isSold = status === CarStatus.SOLD;

  const handlePrev = () => {
    setActiveIndex((prev) =>
      prev === 0 ? galleryItems.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setActiveIndex((prev) =>
      prev === galleryItems.length - 1 ? 0 : prev + 1
    );
  };

  return (
    <div className="space-y-3">
      {/* Main Image Stage */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-zinc-100 dark:bg-zinc-950">
        <Image
          src={activeImage.url}
          alt={`${title} — Foto ${safeIndex + 1}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
          className={cn(
            "object-cover transition-opacity duration-200",
            isSold && "grayscale-[30%]"
          )}
        />

        {/* Navigation Arrows (only when multiple photos exist) */}
        {hasMultiple && (
          <>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handlePrev}
              aria-label="Foto sebelumnya"
              className="absolute top-1/2 left-3 -translate-y-1/2 border-zinc-700 bg-zinc-950/85 text-zinc-100 hover:bg-zinc-900 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleNext}
              aria-label="Foto berikutnya"
              className="absolute top-1/2 right-3 -translate-y-1/2 border-zinc-700 bg-zinc-950/85 text-zinc-100 hover:bg-zinc-900 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </>
        )}

        {/* Photo Counter Pill */}
        <div className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950/90 px-2.5 py-1 text-xs font-medium text-zinc-100 tabular-nums">
          <ImageIcon className="h-3.5 w-3.5 text-amber-500" />
          <span>
            {safeIndex + 1} / {galleryItems.length}
          </span>
        </div>
      </div>

      {/* Thumbnail Strip */}
      {hasMultiple && (
        <div
          role="tablist"
          aria-label="Daftar foto unit"
          className="grid grid-cols-4 gap-2.5 sm:grid-cols-5 md:grid-cols-6"
        >
          {galleryItems.map((img, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={img.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Tampilkan foto ${index + 1} dari ${galleryItems.length}`}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "relative aspect-[16/10] overflow-hidden rounded-lg border bg-zinc-100 dark:bg-zinc-950 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border opacity-70 hover:opacity-100"
                )}
              >
                <Image
                  src={img.url}
                  alt={`${title} thumbnail ${index + 1}`}
                  fill
                  sizes="(max-width: 640px) 25vw, 140px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
