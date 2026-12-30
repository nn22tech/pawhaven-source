"use client";

/**
 * Lightbox — fullscreen media viewer.
 * - Swipe between photos (looping)
 * - Pinch / double-tap zoom via ZoomableImage
 * - "n / total" counter, close button, desktop arrows
 * - Zoomed images don't swipe the carousel (watchDrag disabled)
 */

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import useEmblaCarousel from "embla-carousel-react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { ZoomableImage } from "./zoomable-image";
import { SmartImage } from "@/components/smart-image";
import type { CarouselMedia } from "./media-carousel";

export function Lightbox({
  open,
  onOpenChange,
  media,
  startIndex,
  alt,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  media: CarouselMedia[];
  startIndex: number;
  alt: string;
}) {
  const [zoomed, setZoomed] = useState(false);
  const [idx, setIdx] = useState(startIndex);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: media.length > 1,
    watchDrag: !zoomed, // disable swiping while an image is zoomed
  });

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      setIdx(emblaApi.selectedScrollSnap());
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    emblaApi.scrollTo(startIndex, true);
    onSelect();
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
     
  }, [emblaApi, open]);

  // Escape closes (lightbox only, not the parent dialog)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onOpenChange(false);
      }
      if (!zoomed) {
        if (e.key === "ArrowLeft") emblaApi?.scrollPrev();
        if (e.key === "ArrowRight") emblaApi?.scrollNext();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, zoomed, emblaApi, onOpenChange]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} fullscreen photo viewer`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      {/* Close */}
      <button
        type="button"
        onClick={() => onOpenChange(false)}
        aria-label="Close fullscreen view"
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Counter */}
      {media.length > 1 && (
        <span className="absolute left-1/2 top-5 z-10 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tabular-nums text-white">
          {idx + 1} / {media.length}
        </span>
      )}

      {/* Carousel */}
      <div className="h-full w-full" onClick={(e) => e.stopPropagation()}>
        <div ref={emblaRef} className="h-full w-full overflow-hidden">
          <div className="flex h-full">
            {media.map((m, i) => (
              <div key={m.id} className="relative h-full min-w-0 flex-[0_0_100%]">
                {m.type === "VIDEO" ? (
                  <video src={m.url} controls autoPlay playsInline className="h-full w-full bg-black object-contain" />
                ) : (
                  <ZoomableImage src={m.url} alt={`${alt} — photo ${i + 1}`} onZoomChange={setZoomed} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Arrows — desktop */}
      {media.length > 1 && !zoomed && (
        <>
          <button
            type="button"
            onClick={() => emblaApi?.scrollPrev()}
            disabled={!canPrev}
            aria-label="Previous photo"
            className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-20 sm:flex"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => emblaApi?.scrollNext()}
            disabled={!canNext}
            aria-label="Next photo"
            className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-20 sm:flex"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      {/* Thumbnails (desktop) */}
      {media.length > 1 && !zoomed && (
        <div className="absolute bottom-4 left-1/2 hidden max-w-[80vw] -translate-x-1/2 gap-2 overflow-x-auto sm:flex">
          {media.map((m, i) => (
            <button
              key={m.id}
              onClick={() => emblaApi?.scrollTo(i)}
              aria-label={`Photo ${i + 1}`}
              className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-md border-2 transition ${
                i === idx ? "border-white" : "border-transparent opacity-50 hover:opacity-90"
              }`}
            >
              {m.type === "VIDEO" ? (
                <video src={m.url} muted preload="metadata" className="h-full w-full object-cover" />
              ) : (
                <SmartImage src={m.url} alt="" sizes="48px" loading="lazy" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}
