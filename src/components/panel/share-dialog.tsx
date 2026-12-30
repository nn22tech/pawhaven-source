"use client";

/**
 * ShareDialog — per-product sharing helper for staff.
 * - QR code (printable / scannable) for posters & business cards
 * - One-click copy of the adoption form link (/adopt?pet=slug)
 * - Product deep link (/?pet=slug) as a secondary option
 */

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Copy, Check, Download, Link2, Heart, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface ShareProduct {
  id: string;
  name: string;
  slug: string;
  type: string;
}

export function ShareDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  product: ShareProduct | null;
}) {
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  // Safe to read at render time: the dialog content only mounts client-side
  // (when `open` is true), so there is no SSR/hydration mismatch.
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    if (!open || !product || !origin) return;
    let cancelled = false;
    const link = product.type === "PET"
      ? `${origin}/adopt?pet=${encodeURIComponent(product.slug)}`
      : `${origin}/?pet=${encodeURIComponent(product.slug)}`;
    QRCode.toDataURL(link, {
      width: 260,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQr(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, product, origin]);

  if (!product) return null;
  const isPet = product.type === "PET";
  const adoptLink = `${origin}/adopt?pet=${encodeURIComponent(product.slug)}`;
  const productLink = `${origin}/?pet=${encodeURIComponent(product.slug)}`;
  const primaryLink = isPet ? adoptLink : productLink;

  function copy(link: string, label: string) {
    navigator.clipboard
      .writeText(link)
      .then(() => {
        setCopied(label);
        toast.success(`${label} copied to clipboard`);
        setTimeout(() => setCopied(null), 2000);
      })
      .catch(() => toast.error("Couldn't copy — long-press the link instead"));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="pr-8">Share “{product.name.split("—")[0].trim()}”</DialogTitle>
          <DialogDescription>
            {isPet
              ? "Copy the adoption form link or print the QR code — applicants land directly on a pre-filled form."
              : "Copy this product's link or print its QR code."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4">
          {/* QR */}
          <div className="rounded-2xl border bg-white p-3 shadow-sm">
            {qr ? (
              <img src={qr} alt={`QR code for ${product.name}`} className="h-52 w-52" />
            ) : (
              <div className="flex h-52 w-52 items-center justify-center text-sm text-muted-foreground">
                Generating QR…
              </div>
            )}
          </div>
          {qr && (
            <a
              href={qr}
              download={`qr-${product.slug}.png`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Download className="h-3.5 w-3.5" /> Download QR image (for posters / business cards)
            </a>
          )}

          {/* Links */}
          <div className="w-full space-y-2">
            {isPet && (
              <LinkRow
                icon={<Heart className="h-4 w-4 text-primary" />}
                label="Adoption form link (pre-filled)"
                link={adoptLink}
                copied={copied === "Adoption form link"}
                onCopy={() => copy(adoptLink, "Adoption form link")}
              />
            )}
            <LinkRow
              icon={<Link2 className="h-4 w-4 text-primary" />}
              label={isPet ? "Product page link (photo gallery)" : "Product link"}
              link={productLink}
              copied={copied === "Product link"}
              onCopy={() => copy(productLink, "Product link")}
            />
          </div>

          <a
            href={primaryLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Open link to preview
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LinkRow({
  icon,
  label,
  link,
  copied,
  onCopy,
}: {
  icon: React.ReactNode;
  label: string;
  link: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl border bg-muted/30 p-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background border">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold">{label}</p>
        <p className="truncate font-mono text-[11px] text-muted-foreground">{link}</p>
      </div>
      <Button size="sm" variant={copied ? "default" : "outline"} className="h-8 shrink-0 gap-1" onClick={onCopy}>
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
