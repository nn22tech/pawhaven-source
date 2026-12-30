"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { Heart, PawPrint, Search, Sparkles, ShieldCheck, Stethoscope, Home } from "lucide-react";
import { Header } from "./header";
import { Hero } from "./hero";
import { Footer } from "./footer";
import { ProductCard } from "./product-card";
import { ProductDetailDialog } from "./product-detail-dialog";
import { CartDrawer } from "./cart-drawer";
import { ContactForm } from "./contact-form";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-store";
import type { SiteSettings, Category } from "@prisma/client";
import type { ProductWithMedia } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  settings: SiteSettings;
  categories: Category[];
  products: ProductWithMedia[];
}

export function StorefrontApp({ settings, categories, products }: Props) {
  const [cartOpen, setCartOpen] = useState(false);
  const [selected, setSelected] = useState<ProductWithMedia | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  // Tracks whether WE pushed the ?pet= history entry (vs. a deep-linked load)
  const didPushPetParam = useRef(false);

  const cartCount = useCart((s) => s.count());

  const filtered = useMemo(() => {
    let list = products;
    if (activeCategory) {
      const cat = categories.find((c) => c.slug === activeCategory);
      if (cat) list = list.filter((p) => p.categoryId === cat.id);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.breed || "").toLowerCase().includes(q) ||
          (p.brand || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [products, activeCategory, categories, search]);

  const featured = useMemo(
    () => products.filter((p) => p.featured).slice(0, 4),
    [products]
  );

  const petsAvailable = products.filter((p) => p.type === "PET" && p.status === "ACTIVE").length;

  function scrollToGrid() {
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /** Deep links: /?pet=slug opens that product's detail view (shareable). */
  useEffect(() => {
    const applyPetFromUrl = () => {
      const slug = new URLSearchParams(window.location.search).get("pet");
      if (slug) {
        const p = products.find((x) => x.slug === slug);
        if (p) {
          setSelected(p);
          setDetailOpen(true);
          return;
        }
      }
      // No pet in the URL anymore (e.g. browser Back) → close the dialog
      didPushPetParam.current = false;
      setDetailOpen(false);
    };
    applyPetFromUrl(); // handles deep-linked loads
    window.addEventListener("popstate", applyPetFromUrl);
    return () => window.removeEventListener("popstate", applyPetFromUrl);
  }, [products]);

  function openProduct(p: ProductWithMedia) {
    setSelected(p);
    setDetailOpen(true);
    if (p.slug) {
      didPushPetParam.current = true;
      window.history.pushState(null, "", `/?pet=${encodeURIComponent(p.slug)}`);
    }
  }

  function handleDetailChange(open: boolean) {
    setDetailOpen(open);
    if (!open) {
      const url = new URL(window.location.href);
      if (url.searchParams.has("pet")) {
        if (didPushPetParam.current) {
          // Undo the entry we pushed → triggers popstate → closes cleanly
          didPushPetParam.current = false;
          window.history.back();
        } else {
          // Deep-linked load: just strip the param without leaving the page
          url.searchParams.delete("pet");
          window.history.replaceState(null, "", url.pathname + url.search + url.hash);
        }
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        settings={settings}
        categories={categories}
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
        search={search}
        onSearch={setSearch}
        activeCategory={activeCategory}
        onCategory={setActiveCategory}
      />

      <main className="flex-1">
        <Hero settings={settings} onBrowse={scrollToGrid} petsAvailable={petsAvailable} />

        {/* Trust strip */}
        <section className="border-b bg-muted/40">
          <div className="container mx-auto grid grid-cols-3 divide-x px-4 py-4 text-center">
            <div className="flex flex-col items-center gap-1 px-1">
              <Stethoscope className="h-5 w-5 text-primary" />
              <span className="text-xs font-medium sm:text-sm">Vet Checked</span>
            </div>
            <div className="flex flex-col items-center gap-1 px-1">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <span className="text-xs font-medium sm:text-sm">Health Guarantee</span>
            </div>
            <div className="flex flex-col items-center gap-1 px-1">
              <Home className="h-5 w-5 text-primary" />
              <span className="text-xs font-medium sm:text-sm">Loving Homes</span>
            </div>
          </div>
        </section>

        {/* Featured */}
        {settings.showFeatured && featured.length > 0 && (
          <section className="container mx-auto px-4 py-10 sm:py-12">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                <h2 className="text-xl font-bold sm:text-2xl" style={{ fontFamily: "var(--font-heading)" }}>
                  Featured Friends
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">Hand-picked for you</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={() => openProduct(p)} />
              ))}
            </div>
          </section>
        )}

        {/* Browse section with scrollable category chips */}
        <section ref={gridRef} className="scroll-mt-20 border-t bg-muted/20">
          <div className="container mx-auto px-4 py-8 sm:py-10">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="text-xl font-bold sm:text-2xl" style={{ fontFamily: "var(--font-heading)" }}>
                  Browse Our Pets & Supplies
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                  {filtered.length} {filtered.length === 1 ? "listing" : "listings"} available
                </p>
              </div>
            </div>

            {/* Horizontal scrollable category chips */}
            <div className="relative -mx-4 mb-6 overflow-x-auto px-4 pb-1 [scrollbar-width:thin]">
              <div className="flex w-max gap-2">
                <CategoryChip
                  label="All"
                  active={!activeCategory}
                  onClick={() => setActiveCategory(null)}
                  icon={<PawPrint className="h-3.5 w-3.5" />}
                />
                {categories.map((c) => (
                  <CategoryChip
                    key={c.id}
                    label={c.name}
                    active={activeCategory === c.slug}
                    onClick={() => setActiveCategory(c.slug)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Product grid — plain div (no layout animation: it froze on mobile) */}
          <div className="container mx-auto px-4 pb-14">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed py-16 text-muted-foreground">
                <Search className="h-10 w-10" />
                <p className="text-sm">No matches found. Try a different search or category.</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-1"
                  onClick={() => {
                    setSearch("");
                    setActiveCategory(null);
                  }}
                >
                  Clear filters
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {filtered.map((p) => (
                  <ProductCard key={p.id} product={p} onOpen={() => openProduct(p)} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Adoption CTA */}
        <section className="border-t bg-gradient-to-b from-primary/5 to-transparent">
          <div className="container mx-auto flex flex-col items-center gap-4 px-4 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
              <PawPrint className="h-7 w-7" />
            </span>
            <h2 className="text-2xl font-bold sm:text-3xl" style={{ fontFamily: "var(--font-heading)" }}>
              Looking for a specific companion?
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
              Tell us the type, color, age and your experience — we&apos;ll help match you with your perfect friend.
            </p>
            <Button
              size="lg"
              className="gap-2 rounded-full shadow-md transition-transform active:scale-95"
              asChild
            >
              <Link href="/adopt">
                <Heart className="h-4 w-4" /> Submit an Adoption Request
              </Link>
            </Button>
          </div>
        </section>

        {/* Contact / Info Request */}
        <section className="container mx-auto px-4 py-14">
          <ContactForm settings={settings} />
        </section>
      </main>

      <Footer settings={settings} />

      <ProductDetailDialog
        product={selected}
        open={detailOpen}
        onOpenChange={handleDetailChange}
      />
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </div>
  );
}

function CategoryChip({
  label,
  active,
  onClick,
  icon,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors active:scale-95",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm"
          : "border-border bg-background hover:bg-accent"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
