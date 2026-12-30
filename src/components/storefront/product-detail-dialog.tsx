"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Heart, ShoppingCart, Shield, X, PawPrint, Clock, Syringe, Scissors,
  Mars, Venus, ChevronLeft, Share2, Baby, Dog, Cat, Ruler, Smile,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/lib/cart-store";
import type { ProductWithMedia } from "@/lib/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MediaCarousel, type CarouselMedia } from "./media-carousel";
import { Lightbox } from "./lightbox";

interface Props {
  product: ProductWithMedia | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ProductDetailDialog({ product, open, onOpenChange }: Props) {
  const router = useRouter();
  const [activeMedia, setActiveMedia] = useState<CarouselMedia | undefined>(undefined);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const add = useCart((s) => s.add);

  if (!product) return null;

  const isPet = product.type === "PET";
  const media: CarouselMedia[] = product.media;
  const main = product.media.find((m) => m.isMain) || product.media[0];
  const cartImage = activeMedia?.type === "IMAGE" ? activeMedia.url : main?.url;
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0;

  const adoptUrl = product.slug ? `/adopt?pet=${encodeURIComponent(product.slug)}` : "/adopt";

  function shareProduct() {
    const url = `${window.location.origin}/?pet=${encodeURIComponent(product!.slug)}`;
    const shareData = {
      title: product!.name,
      text: isPet
        ? `Meet ${product!.name} — looking for a forever home!`
        : `Check out ${product!.name}`,
      url,
    };
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share(shareData).catch(() => {
        /* user cancelled — no error toast needed */
      });
    } else {
      navigator.clipboard
        .writeText(url)
        .then(() => toast.success("Link copied to clipboard"))
        .catch(() => toast.error("Couldn't copy the link"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl gap-0 overflow-hidden p-0 sm:rounded-3xl max-h-[100dvh] h-[100dvh] sm:h-auto sm:max-h-[90vh] flex flex-col">
        <DialogHeader className="sr-only">
          <DialogTitle>{product.name}</DialogTitle>
          <DialogDescription>{product.description}</DialogDescription>
        </DialogHeader>

        {/* Top bar — visible back/close/share, always reachable */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b bg-background/95 px-3 py-2 backdrop-blur">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 rounded-full"
            onClick={() => onOpenChange(false)}
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={shareProduct}
              aria-label="Share this pet's link"
            >
              <Share2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={() => onOpenChange(false)}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <div className="grid md:grid-cols-2">
            {/* Media gallery — swipe, drag, zoom */}
            <div className="flex flex-col bg-muted/40 p-3 sm:p-4">
              <MediaCarousel
                media={media}
                alt={product.name}
                onActiveChange={setActiveMedia}
                onExpand={(i) => {
                  setLightboxIndex(i);
                  setLightboxOpen(true);
                }}
                overlays={
                  <>
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      {isPet && (
                        <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow">
                          Available for Adoption
                        </span>
                      )}
                      {product.featured && (
                        <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
                          ★ Featured
                        </span>
                      )}
                      {discount > 0 && (
                        <span className="rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
                          -{discount}%
                        </span>
                      )}
                    </div>
                  </>
                }
              />
              {media.length > 1 && (
                <p className="mt-2 hidden text-center text-[11px] text-muted-foreground sm:block">
                  Swipe or drag to see all {media.length} photos
                </p>
              )}
            </div>

            {/* Details */}
            <div className="space-y-5 p-5 pb-28 sm:p-6 md:pb-6">
              {/* Title + price */}
              <div>
                <h2 className="text-2xl font-bold leading-tight sm:text-3xl" style={{ fontFamily: "var(--font-heading)" }}>
                  {product.name}
                </h2>
                {(product.breed || product.brand) && (
                  <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                    {product.breed || product.brand}
                  </p>
                )}
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="text-3xl font-bold">{formatCurrency(product.price)}</span>
                  {discount > 0 && (
                    <span className="text-lg text-muted-foreground line-through">
                      {formatCurrency(product.compareAtPrice!)}
                    </span>
                  )}
                </div>
              </div>

              {/* Pet quick stats — icon cards like real pet sites */}
              {isPet && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {product.age && (
                    <Stat icon={<Clock className="h-4 w-4 text-primary" />} label="Age" value={product.age} />
                  )}
                  {product.gender && (
                    <Stat
                      icon={
                        product.gender === "Male" ? (
                          <Mars className="h-4 w-4 text-blue-500" />
                        ) : product.gender === "Female" ? (
                          <Venus className="h-4 w-4 text-pink-500" />
                        ) : null
                      }
                      label="Sex"
                      value={product.gender}
                    />
                  )}
                  {product.vaccinated !== null && (
                    <Stat
                      icon={<Syringe className="h-4 w-4 text-primary" />}
                      label="Vaccinated"
                      value={product.vaccinated ? "Yes" : "No"}
                    />
                  )}
                  {product.neutered !== null && (
                    <Stat
                      icon={<Scissors className="h-4 w-4 text-primary" />}
                      label="Neutered"
                      value={product.neutered ? "Yes" : "No"}
                    />
                  )}
                </div>
              )}

              {/* Pet bio chips — temperament & lifestyle */}
              {isPet && (
                (product.temperament ||
                  product.sizeWhenGrown ||
                  product.goodWithKids ||
                  product.goodWithDogs ||
                  product.goodWithCats) && (
                  <div className="flex flex-wrap gap-1.5">
                    {product.temperament && (
                      <BioChip icon={<Smile className="h-3.5 w-3.5" />} label={product.temperament} />
                    )}
                    {product.sizeWhenGrown && (
                      <BioChip icon={<Ruler className="h-3.5 w-3.5" />} label={`Full grown: ${product.sizeWhenGrown}`} />
                    )}
                    {product.goodWithKids && <BioChip icon={<Baby className="h-3.5 w-3.5" />} label="Good with kids" />}
                    {product.goodWithDogs && <BioChip icon={<Dog className="h-3.5 w-3.5" />} label="Good with dogs" />}
                    {product.goodWithCats && <BioChip icon={<Cat className="h-3.5 w-3.5" />} label="Good with cats" />}
                  </div>
                )
              )}

              {/* Description */}
              <div>
                <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  About {isPet ? product.name.split("—")[0].trim() : "this product"}
                </h4>
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90 sm:text-[15px]">
                  {product.description}
                </p>
              </div>

              {/* Trust note for pets */}
              {isPet && (
                <div className="flex items-start gap-2.5 rounded-xl bg-primary/5 p-3.5 text-xs leading-relaxed text-muted-foreground">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Every adoption includes a health check, up-to-date vaccinations, and a care guide.
                    An adoption counselor will contact you within 24 hours of your application.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sticky action bar — always visible */}
        <div className="sticky bottom-0 z-20 border-t bg-background/95 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur">
          <div className="mx-auto flex max-w-4xl gap-2">
            <Button
              size="lg"
              variant="outline"
              className="rounded-full px-4 shadow-sm transition-transform active:scale-95"
              onClick={shareProduct}
              aria-label="Share"
            >
              <Share2 className="h-5 w-5" />
            </Button>
            {isPet ? (
              <Button
                size="lg"
                className="flex-1 gap-2 rounded-full text-base shadow-md transition-transform active:scale-95"
                onClick={() => router.push(adoptUrl)}
              >
                <Heart className="h-5 w-5" /> Apply to Adopt
              </Button>
            ) : (
              <Button
                size="lg"
                className="flex-1 gap-2 rounded-full text-base shadow-md transition-transform active:scale-95"
                disabled={product.stock <= 0}
                onClick={() => {
                  add({
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    image: cartImage,
                    type: product.type,
                    stock: product.stock,
                  });
                  toast.success(`${product.name} added to cart`);
                }}
              >
                <ShoppingCart className="h-5 w-5" /> Add to Cart
              </Button>
            )}
          </div>
        </div>
      </DialogContent>

      {/* Fullscreen photo viewer (mounted only while open, so state resets naturally) */}
      {lightboxOpen && (
        <Lightbox
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
          media={media}
          startIndex={lightboxIndex}
          alt={product.name}
        />
      )}
    </Dialog>
  );
}

function Stat({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-muted/30 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}

function BioChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-foreground/90">
      <span className="text-primary">{icon}</span>
      {label}
    </span>
  );
}
