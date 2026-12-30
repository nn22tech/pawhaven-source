import { Suspense } from "react";
import { getSiteSettings } from "@/lib/site-settings";
import { getActiveProducts } from "@/lib/cache";
import { AdoptPageClient } from "@/components/storefront/adopt-page-client";

/**
 * /adopt — the canonical, shareable adoption application page.
 * Deep links: /adopt?pet=<slug> prefills the form with that pet's details.
 *
 * The page keeps ISR (revalidate 300) + the in-memory caches: reading the
 * ?pet= query happens client-side inside AdoptPageClient (wrapped in
 * Suspense), so the static shell stays cacheable and Neon-friendly.
 */
export const revalidate = 300;

export async function generateMetadata() {
  const settings = await getSiteSettings();
  return {
    title: `Adopt a Pet — ${settings.siteName}`,
    description:
      "Submit an adoption application — tell us about yourself and the companion you're looking for. A counselor responds within 24 hours.",
    openGraph: {
      title: `Adopt a Pet — ${settings.siteName}`,
      description:
        "Submit an adoption application — tell us about yourself and the companion you're looking for.",
      ...(settings.heroImageUrl ? { images: [settings.heroImageUrl] } : {}),
    },
  };
}

export default async function AdoptPage() {
  const [settings, products] = await Promise.all([getSiteSettings(), getActiveProducts()]);
  const pets = products.filter((p) => p.type === "PET" && p.status === "ACTIVE");

  return (
    <Suspense fallback={<div className="min-h-screen bg-muted/20" />}>
      <AdoptPageClient settings={settings} pets={pets} />
    </Suspense>
  );
}
