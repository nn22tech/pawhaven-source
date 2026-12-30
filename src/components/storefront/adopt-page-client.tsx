"use client";

/**
 * AdoptPageClient — the shareable /adopt page.
 * Deep links: /adopt?pet=slug prefills the form with that pet's details.
 */

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft, PawPrint, Heart, Clock, Mars, Venus, Camera, ShieldCheck, Stethoscope,
  Syringe, Scissors, Baby, Dog, Cat, Ruler, Smile,
} from "lucide-react";
import { AdoptionForm } from "./adoption-form";
import { SmartImage } from "@/components/smart-image";
import { ThemeToggle } from "./theme-toggle";
import { formatCurrency } from "@/lib/format";
import type { SiteSettings } from "@prisma/client";
import type { ProductWithMedia } from "@/lib/types";

export function AdoptPageClient({ settings, pets }: { settings: SiteSettings; pets: ProductWithMedia[] }) {
  const params = useSearchParams();
  const slug = params.get("pet");
  const pet = useMemo(() => pets.find((p) => p.slug === slug) || null, [pets, slug]);
  const others = pet ? pets.filter((p) => p.id !== pet.id).slice(0, 8) : pets.slice(0, 8);

  const petMain = pet ? pet.media.find((m) => m.isMain) || pet.media[0] : null;
  const petPhotoCount = pet ? pet.media.filter((m) => m.type === "IMAGE").length : 0;

  return (
    <div className="flex min-h-screen flex-col bg-muted/20">
      {/* Slim top bar */}
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <div className="container mx-auto flex h-14 items-center gap-3 px-4 sm:h-16">
          <Link href="/" className="flex items-center gap-2" aria-label={`Back to ${settings.siteName}`}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <PawPrint className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
              {settings.siteName}
            </span>
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border bg-background px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back to store
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto flex-1 px-4 py-8 sm:py-12">
        {/* Page header */}
        <div className="mx-auto mb-8 max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Heart className="h-3.5 w-3.5" /> Adoption Application
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl" style={{ fontFamily: "var(--font-heading)" }}>
            {pet ? `Adopt ${pet.name.split("—")[0].trim()}` : "Bring Home a New Best Friend"}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {pet
              ? `Tell us about yourself and why your home is perfect for ${pet.name.split("—")[0].trim()}.`
              : "Tell us about the companion you're looking for — we'll help match you with your perfect friend."}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Bookmark or share this page: <span className="rounded-md bg-muted px-2 py-1 font-mono">/adopt</span>
            {pet && (
              <>
                {" "}· this pet&apos;s link:{" "}
                <span className="rounded-md bg-muted px-2 py-1 font-mono">/adopt?pet={pet.slug}</span>
              </>
            )}
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_1.2fr]">
          {/* Left: selected pet card / info column */}
          <div className="space-y-6">
            {pet ? (
              <motion.div
                key={pet.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="overflow-hidden rounded-3xl border bg-card shadow-sm"
              >
                <div className="relative aspect-[4/3] bg-muted">
                  {petMain ? (
                    <SmartImage
                      src={petMain.url}
                      alt={pet.name}
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      priority
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground/50">
                      <PawPrint className="h-16 w-16" />
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow">
                    Available for Adoption
                  </span>
                  {petPhotoCount > 1 && (
                    <Link
                      href={`/?pet=${encodeURIComponent(pet.slug)}`}
                      className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-black/70"
                    >
                      <Camera className="h-3 w-3" /> {petPhotoCount} photos — view & swipe
                    </Link>
                  )}
                </div>
                <div className="space-y-3 p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>
                      {pet.name}
                    </h2>
                    <span className="text-lg font-bold">{formatCurrency(pet.price)}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                    {pet.breed && <span>{pet.breed}</span>}
                    {pet.gender && (
                      <span className="flex items-center gap-0.5">
                        {pet.gender === "Male" ? <Mars className="h-3.5 w-3.5 text-blue-500" /> : <Venus className="h-3.5 w-3.5 text-pink-500" />}
                        {pet.gender}
                      </span>
                    )}
                    {pet.age && (
                      <span className="flex items-center gap-0.5">
                        <Clock className="h-3 w-3" /> {pet.age}
                      </span>
                    )}
                  </div>
                  {pet.description && (
                    <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">{pet.description}</p>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {pet.vaccinated && <Chip icon={<Syringe className="h-3.5 w-3.5" />} label="Vaccinated" />}
                    {pet.neutered && <Chip icon={<Scissors className="h-3.5 w-3.5" />} label="Neutered" />}
                    {pet.temperament && <Chip icon={<Smile className="h-3.5 w-3.5" />} label={pet.temperament} />}
                    {pet.sizeWhenGrown && <Chip icon={<Ruler className="h-3.5 w-3.5" />} label={`Grows to ${pet.sizeWhenGrown}`} />}
                    {pet.goodWithKids && <Chip icon={<Baby className="h-3.5 w-3.5" />} label="Kids ok" />}
                    {pet.goodWithDogs && <Chip icon={<Dog className="h-3.5 w-3.5" />} label="Dogs ok" />}
                    {pet.goodWithCats && <Chip icon={<Cat className="h-3.5 w-3.5" />} label="Cats ok" />}
                  </div>
                  <Link
                    href={`/?pet=${encodeURIComponent(pet.slug)}`}
                    className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    View full profile & photos <ArrowLeft className="h-4 w-4 rotate-180" />
                  </Link>
                </div>
              </motion.div>
            ) : (
              <div className="rounded-3xl border bg-card p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-lg font-bold" style={{ fontFamily: "var(--font-heading)" }}>
                  <ShieldCheck className="h-5 w-5 text-primary" /> How Adoption Works
                </h2>
                <ol className="mt-4 space-y-4">
                  {[
                    {
                      icon: <PawPrint className="h-4 w-4" />,
                      t: "Submit your application",
                      d: "Fill in the form — it takes about 3 minutes. Your answers save automatically.",
                    },
                    {
                      icon: <Stethoscope className="h-4 w-4" />,
                      t: "We review within 24 hours",
                      d: "Every pet is vet-checked and vaccinated before meeting applicants.",
                    },
                    {
                      icon: <Heart className="h-4 w-4" />,
                      t: "Meet your new friend",
                      d: "An adoption counselor arranges a meet & greet. If it's a match, the pet goes home with you!",
                    },
                  ].map((s, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        {s.icon}
                      </span>
                      <div>
                        <p className="text-sm font-semibold">
                          {i + 1}. {s.t}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{s.d}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-2 rounded-2xl border bg-card p-3 text-center shadow-sm">
              <div className="flex flex-col items-center gap-1 py-1">
                <Stethoscope className="h-5 w-5 text-primary" />
                <span className="text-[11px] font-medium">Vet Checked</span>
              </div>
              <div className="flex flex-col items-center gap-1 py-1">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <span className="text-[11px] font-medium">Health Guarantee</span>
              </div>
              <div className="flex flex-col items-center gap-1 py-1">
                <Heart className="h-5 w-5 text-primary" />
                <span className="text-[11px] font-medium">24h Response</span>
              </div>
            </div>
          </div>

          {/* Right: the form */}
          <AdoptionForm pet={pet} />
        </div>

        {/* Other pets */}
        {others.length > 0 && (
          <section className="mx-auto mt-14 max-w-5xl">
            <div className="mb-4 flex items-end justify-between">
              <h2 className="flex items-center gap-2 text-xl font-bold sm:text-2xl" style={{ fontFamily: "var(--font-heading)" }}>
                <PawPrint className="h-5 w-5 text-primary" />
                {pet ? "Or Meet Another Friend" : "Pets Waiting for Homes"}
              </h2>
              <span className="text-xs text-muted-foreground">{pets.length} available</span>
            </div>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
              {others.map((p) => {
                const m = p.media.find((x) => x.isMain) || p.media[0];
                return (
                  <Link
                    key={p.id}
                    href={`/adopt?pet=${encodeURIComponent(p.slug)}`}
                    className="group flex w-40 shrink-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md sm:w-44"
                  >
                    <div className="relative aspect-square bg-muted">
                      {m ? (
                        <SmartImage
                          src={m.url}
                          alt={p.name}
                          sizes="176px"
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground/50">
                          <PawPrint className="h-8 w-8" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <p className="line-clamp-1 text-sm font-bold leading-tight group-hover:text-primary">{p.name}</p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                        {[p.breed, p.age].filter(Boolean).join(" · ")}
                      </p>
                      <span className="mt-auto pt-2 text-xs font-semibold text-primary">Apply now →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t bg-background py-6">
        <p className="text-center text-sm text-muted-foreground">{settings.footerText}</p>
      </footer>
    </div>
  );
}

function Chip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground/90">
      <span className="text-primary">{icon}</span>
      {label}
    </span>
  );
}
