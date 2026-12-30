"use client";

import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, Stethoscope, PawPrint, Heart } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/smart-image";
import type { SiteSettings } from "@prisma/client";

export function Hero({
  settings,
  onBrowse,
  petsAvailable,
}: {
  settings: SiteSettings;
  onBrowse: () => void;
  petsAvailable: number;
}) {
  return (
    <section className="relative overflow-hidden border-b">
      <div className="container mx-auto grid items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="space-y-4 sm:space-y-5"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary sm:text-sm">
            <PawPrint className="h-3.5 w-3.5" /> {settings.siteTagline}
          </span>
          <h1
            className="text-3xl font-bold leading-[1.15] tracking-tight sm:text-4xl md:text-5xl"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            {settings.heroTitle}
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {settings.heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              size="lg"
              onClick={onBrowse}
              className="gap-2 rounded-full px-7 shadow-md transition-transform hover:shadow-lg active:scale-95"
            >
              {settings.heroCtaText} <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="gap-2 rounded-full bg-background/80 px-6 shadow-sm transition-transform active:scale-95"
            >
              <Link href="/adopt">
                <Heart className="h-4 w-4 text-primary" /> Apply to Adopt
              </Link>
            </Button>
            {petsAvailable > 0 && (
              <span className="rounded-full bg-muted px-4 py-2 text-sm font-medium text-muted-foreground">
                {petsAvailable} pets ready to meet you
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-3 text-xs text-muted-foreground sm:text-sm">
            <span className="flex items-center gap-1.5">
              <Stethoscope className="h-4 w-4 text-primary" /> Vet checked
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-primary" /> Vaccinated & healthy
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
          className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted shadow-xl sm:aspect-[16/11]"
        >
          {settings.heroImageUrl ? (
            <SmartImage
              src={settings.heroImageUrl}
              alt={settings.siteName}
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
              className="h-full w-full object-cover"
              fallback={<div className="flex h-full items-center justify-center text-muted-foreground">Hero image</div>}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              Hero image
            </div>
          )}
          {/* Soft gradient for depth */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent" />
        </motion.div>
      </div>
    </section>
  );
}
