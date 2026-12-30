"use client";

/**
 * MediaCarousel — touch-swipeable media gallery (photos + videos).
 *
 * - Mobile: finger swipe / drag with momentum
 * - Desktop: mouse drag, arrow buttons, keyboard arrows
 * - Dots + "n / total" counter pill
 * - Thumbnails underneath as a secondary control
 * - Adjacent images preload (eager) so the first swipe never shows a blank
 */

import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { SmartImage } from "@/components/smart-image";
import { cn } from "@/lib/utils";

export interface CarouselMedia {
  id: string;
  url: string;
  type: string; // "IMAGE" | "VIDEO"
}

export function MediaCarousel({
  media,
  alt,
  sizes = "(max-width: 768px) 100vw, 45vw",
  onExpand,
  onActiveChange,
  overlays,
  className,
}: {
  media: CarouselMedia[];
  alt: string;
  sizes?: string;
  onExpand?: (index: number) => void;
  onActiveChange?: (media: CarouselMedia | undefined) => void;
  /** Absolutely-positioned badge layer rendered on top of the main viewport */
  overlays?: React.ReactNode;
  className?: string;
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: media.length > 1 });
  const [idx, setIdx] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const idxRef = useRef(0);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      const i = emblaApi.selectedScrollSnap();
      idxRef.current = i;
      setIdx(i);
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    onSelect();
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi]);

  useEffect(() => {
    onActiveChange?.(media[idxRef.current]);
     
  }, [idx, media]);

  const scrollTo = useCallback(
    (i: number) => emblaApi?.scrollTo(i),
    [emblaApi]
  );

  const onKeydown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") emblaApi?.scrollPrev();
    if (e.key === "ArrowRight") emblaApi?.scrollNext();
  };

  if (!media.length) {
    return (
      <div className={cn("relative aspect-square w-full overflow-hidden rounded-2xl bg-muted", className)}>
        <div className="flex h-full items-center justify-center text-muted-foreground/40">No photos yet</div>
      </div>
    );
  }

  return (
    <div className={cn("flex w-full flex-col", className)}>
      {/* Main viewport */}
      <div
        className="relative aspect-square w-full overflow-hidden rounded-2xl bg-muted shadow-inner"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label={`${alt} photos`}
        onKeyDown={onKeydown}
      >
        {/* Badge overlays (adopt / featured / discount …) */}
        {overlays && (
          <div className="pointer-events-none absolute inset-0 z-10">{overlays}</div>
        )}
        <div ref={emblaRef} className="h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing">
          <div className="flex h-full">
            {media.map((m, i) => (
              <div key={m.id} className="relative h-full min-w-0 flex-[0_0_100%]">
                {m.type === "VIDEO" ? (
                  <video src={m.url} controls playsInline preload="metadata" className="h-full w-full bg-black object-contain" />
                ) : (
                  <button
                    type="button"
                    className="group/zoom absolute inset-0 block h-full w-full"
                    onClick={() => onExpand?.(i)}
                    aria-label={`Open photo ${i + 1} fullscreen`}
                  >
                    <SmartImage
                      src={m.url}
                      alt={`${alt} — photo ${i + 1}`}
                      sizes={sizes}
                      priority={i === 0}
                      // Preload the neighbors so the first swipe is instant
                      loading={Math.abs(i - idx) <= 1 ? "eager" : "lazy"}
                      className="pointer-events-none h-full w-full object-cover"
                    />
                    {onExpand && (
                      <span className="pointer-events-none absolute bottom-2 right-2 hidden items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-sm transition-opacity group-hover/zoom:opacity-100 sm:flex">
                        <Play className="h-3 w-3" /> View fullscreen
                      </span>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Counter pill */}
        {media.length > 1 && (
          <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-white shadow-sm backdrop-blur-sm">
            {idx + 1} / {media.length}
          </span>
        )}

        {/* Arrows — desktop only (swipe on mobile) */}
        {media.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              disabled={!canPrev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md backdrop-blur transition hover:bg-background disabled:pointer-events-none disabled:opacity-30 sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              disabled={!canNext}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md backdrop-blur transition hover:bg-background disabled:pointer-events-none disabled:opacity-30 sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Dots */}
        {media.length > 1 && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {media.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => scrollTo(i)}
                aria-label={`Go to photo ${i + 1}`}
                className={cn(
                  "pointer-events-auto h-1.5 rounded-full bg-white/60 shadow transition-all duration-200",
                  i === idx ? "w-5 bg-white" : "w-1.5 hover:bg-white/90"
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnails */}
      {media.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {media.map((m, i) => (
            <button
              key={m.id}
              onClick={() => scrollTo(i)}
              className={cn(
                "relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-muted transition-all active:scale-95 sm:h-16 sm:w-16",
                i === idx ? "border-primary shadow-sm" : "border-transparent opacity-60 hover:opacity-100"
              )}
              aria-label={`View photo ${i + 1}`}
            >
              {m.type === "VIDEO" ? (
                <video src={m.url} muted preload="metadata" className="h-full w-full object-cover" />
              ) : (
                <SmartImage
                  src={m.url}
                  alt=""
                  sizes="64px"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              )}
              {m.type === "VIDEO" && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                  <Play className="h-4 w-4" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
