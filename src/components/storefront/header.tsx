"use client";

import { ShoppingCart, Search, Menu, X, PawPrint, Home, Heart } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { ThemeToggle } from "./theme-toggle";
import type { SiteSettings, Category } from "@prisma/client";
import { cn } from "@/lib/utils";

interface HeaderProps {
  settings: SiteSettings;
  categories: Category[];
  cartCount: number;
  onCartClick: () => void;
  search: string;
  onSearch: (v: string) => void;
  activeCategory: string | null;
  onCategory: (slug: string | null) => void;
}

export function Header({
  settings,
  categories,
  cartCount,
  onCartClick,
  search,
  onSearch,
  activeCategory,
  onCategory,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      {/* Top row */}
      <div className="container mx-auto flex h-14 items-center gap-2 px-4 sm:h-16 sm:gap-3">
        {/* Mobile menu trigger */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 md:hidden" aria-label="Menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <div className="flex items-center justify-between border-b px-4 py-4">
              <div className="flex items-center gap-2">
                {settings.logoUrl ? (
                   
                  <img src={settings.logoUrl} alt="" className="h-7 w-7 rounded object-contain" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <PawPrint className="h-4 w-4" />
                  </span>
                )}
                <span className="font-bold" style={{ fontFamily: "var(--font-heading)" }}>
                  {settings.siteName}
                </span>
              </div>
              <SheetClose asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Close">
                  <X className="h-5 w-5" />
                </Button>
              </SheetClose>
            </div>

            {/* Mobile menu search */}
            <div className="border-b p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => onSearch(e.target.value)}
                  placeholder="Search pets & supplies…"
                  className="h-9 border rounded-full pl-8"
                />
              </div>
            </div>

            <nav className="flex flex-col gap-0.5 p-3">
              <MobileNavItem
                icon={<Heart className="h-4 w-4 fill-primary text-primary" />}
                label="Adopt a Pet"
                highlight
                onClick={() => {
                  setMobileOpen(false);
                  router.push("/adopt");
                }}
              />
              <span className="mb-1 mt-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Shop
              </span>
              <MobileNavItem
                icon={<Home className="h-4 w-4" />}
                label="All Products"
                active={!activeCategory}
                onClick={() => {
                  onCategory(null);
                  setMobileOpen(false);
                }}
              />
              {categories.map((c) => (
                <MobileNavItem
                  key={c.id}
                  icon={<PawPrint className="h-4 w-4" />}
                  label={c.name}
                  active={activeCategory === c.slug}
                  onClick={() => {
                    onCategory(c.slug);
                    setMobileOpen(false);
                  }}
                />
              ))}
            </nav>
          </SheetContent>
        </Sheet>

        {/* Logo + site name */}
        <a href="/" className="flex items-center gap-2 shrink-0" aria-label={settings.siteName}>
          {settings.logoUrl ? (
             
            <img src={settings.logoUrl} alt={settings.siteName} className="h-8 w-8 rounded-full object-contain" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <PawPrint className="h-5 w-5" />
            </span>
          )}
          <span className="max-w-[120px] truncate text-base font-bold tracking-tight sm:max-w-none sm:text-lg" style={{ fontFamily: "var(--font-heading)" }}>
            {settings.siteName}
          </span>
        </a>

        {/* Desktop category nav */}
        <nav className="hidden items-center gap-0.5 md:flex">
          <button
            className={cn(
              "rounded-full px-3 py-1.5 text-sm transition-colors hover:bg-accent",
              !activeCategory && "bg-accent font-medium"
            )}
            onClick={() => onCategory(null)}
          >
            All
          </button>
          {categories.slice(0, 6).map((c) => (
            <button
              key={c.id}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm transition-colors hover:bg-accent",
                activeCategory === c.slug && "bg-accent font-medium"
              )}
              onClick={() => onCategory(c.slug)}
            >
              {c.name}
            </button>
          ))}
          <a
            href="/adopt"
            className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-semibold text-primary-foreground shadow-sm transition-transform hover:scale-[1.03] active:scale-95"
          >
            <Heart className="h-3.5 w-3.5 fill-current" /> Adopt
          </a>
        </nav>

        {/* Desktop search */}
        <div className="relative ml-auto hidden items-center sm:flex">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search pets & supplies…"
            className="h-9 w-40 rounded-full border pl-9 lg:w-64"
          />
        </div>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-0.5 sm:ml-2">
          {/* Mobile search toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 sm:hidden"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Search"
          >
            <Search className="h-5 w-5" />
          </Button>
          <ThemeToggle />
          <Button variant="ghost" size="icon" className="relative h-9 w-9" onClick={onCartClick} aria-label="Cart">
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <Badge className="absolute -right-0.5 -top-0.5 h-5 min-w-5 justify-center rounded-full px-1 text-[10px] font-bold shadow-sm">
                {cartCount}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* Mobile search bar (expandable) */}
      {mobileSearchOpen && (
        <div className="border-t bg-background px-4 py-2.5 sm:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search pets & supplies…"
              className="h-10 rounded-full border pl-9"
            />
          </div>
        </div>
      )}

          {/* Mobile quick category strip */}
      <div className="border-t bg-background/95 md:hidden">
        <div className="flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <a
            href="/adopt"
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-0 bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-sm active:scale-95"
          >
            <Heart className="h-3 w-3 fill-current" /> Adopt a Pet
          </a>
          <button
            onClick={() => onCategory(null)}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors active:scale-95",
              !activeCategory ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"
            )}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => onCategory(c.slug)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors active:scale-95",
                activeCategory === c.slug
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background"
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

function MobileNavItem({
  icon,
  label,
  active,
  highlight,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  highlight?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent",
        active && "bg-accent font-medium",
        highlight && "bg-primary/10 font-semibold text-primary hover:bg-primary/15"
      )}
    >
      <span className={highlight ? "" : "text-muted-foreground"}>{icon}</span>
      {label}
    </button>
  );
}
