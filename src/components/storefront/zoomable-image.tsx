"use client";

/**
 * ZoomableImage — Instagram-style gestures for a single image:
 * - Pinch to zoom (1x–4x) with two fingers
 * - Pan with one finger while zoomed (clamped to edges)
 * - Double-tap to zoom into the tapped point / zoom back out
 * - Desktop: double-click to toggle zoom, drag to pan while zoomed
 *
 * When zoomed it reports up via onZoomChange so the parent carousel can
 * disable swiping (watchDrag) until the image is zoomed back out.
 */

import { useRef, useState } from "react";
import { SmartImage } from "@/components/smart-image";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

export function ZoomableImage({
  src,
  alt,
  onZoomChange,
}: {
  src: string;
  alt: string;
  onZoomChange?: (zoomed: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  // True while a finger-drag / pinch / mouse-drag is actively moving the image
  // (disables the snap-back transition so the gesture feels 1:1)
  const [gesturing, setGesturing] = useState(false);

  const g = useRef({
    pinching: false,
    panning: false,
    startDist: 0,
    startScale: 1,
    startX: 0,
    startY: 0,
    originTx: 0,
    originTy: 0,
    moved: false,
    lastTap: 0,
    lastTapX: 0,
    lastTapY: 0,
  }).current;

  // NOTE: zoom resets naturally because the Lightbox unmounts on close, and
  // swiping is impossible while zoomed (watchDrag: false), so a zoomed slide
  // can never become inactive.

  const clampTx = (v: number) => {
    const el = ref.current;
    if (!el) return 0;
    const maxX = (el.clientWidth * (scale - 1)) / 2;
    return Math.max(-maxX, Math.min(maxX, v));
  };
  const clampTy = (v: number) => {
    const el = ref.current;
    if (!el) return 0;
    const maxY = (el.clientHeight * (scale - 1)) / 2;
    return Math.max(-maxY, Math.min(maxY, v));
  };

  const dist = (t1: React.Touch, t2: React.Touch) =>
    Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

  const toggleZoom = (clientX: number, clientY: number) => {
    if (scale > 1) {
      setScale(1);
      setTx(0);
      setTy(0);
      onZoomChange?.(false);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Zoom centered on the tapped point (as fraction of container)
    const fx = (clientX - rect.left) / rect.width - 0.5;
    const fy = (clientY - rect.top) / rect.height - 0.5;
    const s = DOUBLE_TAP_SCALE;
    setScale(s);
    setTx(-fx * rect.width * (s - 1));
    setTy(-fy * rect.height * (s - 1));
    onZoomChange?.(true);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      g.pinching = true;
      g.panning = false;
      g.startDist = dist(e.touches[0], e.touches[1]);
      g.startScale = scale;
      setGesturing(true);
    } else if (e.touches.length === 1) {
      g.moved = false;
      if (scale > 1) {
        g.panning = true;
        g.startX = e.touches[0].clientX;
        g.startY = e.touches[0].clientY;
        g.originTx = tx;
        g.originTy = ty;
        setGesturing(true);
      }
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (g.pinching && e.touches.length === 2) {
      g.moved = true;
      const d = dist(e.touches[0], e.touches[1]);
      const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, (g.startScale * d) / g.startDist));
      if (next <= MIN_SCALE + 0.01) {
        setScale(1);
        setTx(0);
        setTy(0);
        onZoomChange?.(false);
      } else {
        setScale(next);
        setTx(clampTx(tx));
        setTy(clampTy(ty));
        onZoomChange?.(true);
      }
    } else if (g.panning && e.touches.length === 1) {
      g.moved = true;
      setTx(clampTx(g.originTx + (e.touches[0].clientX - g.startX)));
      setTy(clampTy(g.originTy + (e.touches[0].clientY - g.startY)));
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      g.pinching = false;
      g.panning = false;
      setGesturing(false);
      // Double-tap detection (only when the gesture wasn't a drag)
      if (!g.moved && scale <= 1) {
        const t = e.changedTouches[0];
        const now = Date.now();
        const isDoubleTap =
          now - g.lastTap < 300 &&
          Math.hypot(t.clientX - g.lastTapX, t.clientY - g.lastTapY) < 40;
        g.lastTap = now;
        g.lastTapX = t.clientX;
        g.lastTapY = t.clientY;
        if (isDoubleTap) {
          g.lastTap = 0;
          toggleZoom(t.clientX, t.clientY);
        }
      }
      // Snap home if barely zoomed
      if (scale > 1 && scale < 1.15) {
        setScale(1);
        setTx(0);
        setTy(0);
        onZoomChange?.(false);
      }
    }
  };

  // Desktop: double-click + drag-pan
  const mDown = useRef({ down: false, x: 0, y: 0 }).current;
  const onMouseDown = (e: React.MouseEvent) => {
    if (scale > 1) {
      mDown.down = true;
      mDown.x = e.clientX;
      mDown.y = e.clientY;
      setGesturing(true);
    }
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (mDown.down && scale > 1) {
      setTx(clampTx(tx + (e.clientX - mDown.x)));
      setTy(clampTy(ty + (e.clientY - mDown.y)));
      mDown.x = e.clientX;
      mDown.y = e.clientY;
    }
  };
  const onMouseUp = () => {
    mDown.down = false;
    setGesturing(false);
  };

  return (
    <div
      ref={ref}
      className="relative h-full w-full overflow-hidden"
      style={{ touchAction: scale > 1 ? "none" : "pan-y", cursor: scale > 1 ? "grab" : undefined }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onDoubleClick={(e) => toggleZoom(e.clientX, e.clientY)}
    >
      <div
        className="h-full w-full will-change-transform"
        style={{
          transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
          transition: gesturing ? "none" : "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <SmartImage
          src={src}
          alt={alt}
          sizes="100vw"
          loading="eager"
          className="h-full w-full object-contain"
        />
      </div>
      {scale <= 1 && (
        <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-2.5 py-1 text-[11px] text-white/90 backdrop-blur-sm sm:hidden">
          Pinch or double-tap to zoom
        </span>
      )}
    </div>
  );
}
