"use client";

import { Heart, ShoppingCart, PawPrint, Mars, Venus, Clock, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/lib/cart-store";
import type { ProductWithMedia } from "@/lib/types";
import { toast } from "sonner";
import { useState } from "react";
import { SmartImage } from "@/components/smart-image";

export function ProductCard({
  product,
  onOpen,
}: {
  product: ProductWithMedia;
  onOpen: () => void;
}) {
  const add = useCart((s) => s.add);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const isPet = product.type === "PET";
  const main = product.media.find((m) => m.isMain) || product.media[0];
  // Second photo for the hover crossfade (Chewy-style)
  const hover =
    product.media.find((m) => m.type === "IMAGE" && m.url !== main?.url) || null;
  const photoCount = product.media.filter((m) => m.type === "IMAGE").length;
  const genderIcon =
    product.gender === "Male" ? <Mars className="h-3.5 w-3.5 text-blue-500" />
    : product.gender === "Female" ? <Venus className="h-3.5 w-3.5 text-pink-500" />
    : null;
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0;

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow duration-200 hover:shadow-lg focus-within:shadow-lg">
      {/* Image */}
      <button
        onClick={onOpen}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-muted"
        aria-label={`View ${product.name}`}
      >
        {/* Skeleton while loading */}
        {!imgLoaded && !imgError && (
          <div className="absolute inset-0 animate-pulse bg-muted" />
        )}
        {main && !imgError ? (
          <SmartImage
            src={main.url}
            alt={product.name}
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        ) : imgError || !main ? (
          <div className="flex h-full items-center justify-center text-muted-foreground/50">
            <PawPrint className="h-12 w-12" />
          </div>
        ) : null}

        {/* Hover crossfade to second photo (desktop) */}
        {hover && (
          <SmartImage
            src={hover.url}
            alt=""
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}

        {/* Badges */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {isPet && (
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-sm">
              Adopt
            </span>
          )}
          {!isPet && (
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground shadow-sm">
              Supply
            </span>
          )}
          {product.featured && (
            <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              ★ Featured
            </span>
          )}
        </div>
        {discount > 0 && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
            -{discount}%
          </span>
        )}

        {/* Photo count badge */}
        {photoCount > 1 && (
          <span className="absolute bottom-2 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white shadow-sm backdrop-blur-sm">
            <Camera className="h-3 w-3" /> {photoCount}
          </span>
        )}

        {product.stock <= 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
            <span className="rounded-full bg-destructive px-3 py-1 text-xs font-semibold text-white">
              Sold / Adopted
            </span>
          </div>
        )}
      </button>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <button onClick={onOpen} className="text-left focus:outline-none">
          <h3 className="line-clamp-1 text-[15px] font-bold leading-tight transition-colors group-hover:text-primary sm:text-base">
            {product.name}
          </h3>
        </button>

        {/* Pet meta: breed · gender · age */}
        {isPet ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {product.breed && (
              <span className="max-w-full truncate">{product.breed}</span>
            )}
            {genderIcon && <span className="flex items-center gap-0.5">{genderIcon}</span>}
            {product.age && (
              <span className="flex items-center gap-0.5">
                <Clock className="h-3 w-3" /> {product.age}
              </span>
            )}
          </div>
        ) : product.brand ? (
          <p className="mt-1.5 text-xs text-muted-foreground">{product.brand}</p>
        ) : null}

        {!isPet && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {product.description}
          </p>
        )}

        {/* Price + CTA — stacked on mobile (2-col cards are too narrow for
            price + "Meet Me" side by side; the row used to overflow and the
            card's overflow-hidden clipped the button to "♥ Mee") */}
        <div className="mt-auto flex w-full flex-col gap-2 pt-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col">
            <span className="text-base font-bold leading-none sm:text-lg">
              {formatCurrency(product.price)}
            </span>
            {discount > 0 && (
              <span className="mt-1 text-[11px] text-muted-foreground line-through">
                {formatCurrency(product.compareAtPrice!)}
              </span>
            )}
          </div>
          <Button
            size="sm"
            variant={isPet ? "default" : "secondary"}
            className="h-9 w-full rounded-full px-4 text-xs font-semibold shadow-sm transition-transform active:scale-95 sm:h-9 sm:w-auto"
            disabled={product.stock <= 0}
            onClick={(e) => {
              if (isPet) {
                onOpen();
              } else {
                add({
                  id: product.id,
                  name: product.name,
                  price: product.price,
                  image: main?.url,
                  type: product.type,
                  stock: product.stock,
                });
                toast.success(`${product.name} added to cart`);
              }
            }}
          >
            {isPet ? (
              <>
                <Heart className="h-3.5 w-3.5 shrink-0" /> Meet Me
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5 shrink-0" /> Add
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
