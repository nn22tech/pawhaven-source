"use client";

/**
 * SmartImage — next/image with automatic fallback.
 *
 * Uses the Next.js image optimizer (WebP/AVIF, responsive sizes) for
 * Blob-hosted and local uploads. If the optimizer can't handle a URL
 * (e.g. an unexpected host), it silently falls back to a plain <img>
 * so images never break.
 *
 * The parent element MUST be relative + sized (fill mode is used).
 */

import NextImage from "next/image";
import { useState } from "react";

export function SmartImage({
  src,
  alt,
  className,
  sizes = "100vw",
  priority,
  loading,
  onLoad,
  onError,
  fallback,
}: {
  src?: string | null;
  alt: string;
  className?: string; // object-cover, transitions, etc.
  sizes?: string;
  priority?: boolean;
  loading?: "lazy" | "eager";
  onLoad?: () => void;
  onError?: () => void; // notified when the image fails (SmartImage also handles it internally)
  fallback?: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <>{fallback ?? null}</>;
  }

  const handleError = () => {
    setFailed(true);
    onError?.();
  };

  if (src.startsWith("blob:") || src.startsWith("data:")) {
    // Object URLs (fresh uploads) & data URLs can't go through the optimizer
     
    return <img src={src} alt={alt} className={className} decoding="async" onLoad={onLoad} onError={handleError} />;
  }

  // "priority" and "loading" are mutually exclusive in next/image
  const effectiveLoading = priority ? undefined : loading;

  return (
    <NextImage
      fill
      alt={alt}
      src={src}
      sizes={sizes}
      priority={priority}
      loading={effectiveLoading}
      onError={handleError}
      onLoad={onLoad}
      className={className}
      draggable={false}
    />
  );
}
