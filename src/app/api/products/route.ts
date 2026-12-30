import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { slugify } from "@/lib/format";
import { bustProductsCache, bustCategoriesCache } from "@/lib/cache";
import { revalidatePath } from "next/cache";

// NOTE: the storefront is server-rendered (ISR) and never fetches products
// over HTTP, so there is intentionally no public GET handler on this route.
// Staff listing/search lives at GET /api/products/admin.

/** POST /api/products — staff only (admin + moderator) */
export async function POST(req: NextRequest) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const slug = body.slug ? slugify(body.slug) : slugify(body.name) + "-" + Date.now().toString(36);
  const product = await db.product.create({
    data: {
      name: body.name,
      slug,
      description: body.description || "",
      price: Number(body.price),
      compareAtPrice: body.compareAtPrice ? Number(body.compareAtPrice) : null,
      type: body.type || "SUPPLY",
      breed: body.breed || null,
      age: body.age || null,
      color: body.color || null,
      gender: body.gender || null,
      vaccinated: body.vaccinated ?? null,
      neutered: body.neutered ?? null,
      temperament: body.temperament || null,
      goodWithKids: body.goodWithKids ?? null,
      goodWithDogs: body.goodWithDogs ?? null,
      goodWithCats: body.goodWithCats ?? null,
      sizeWhenGrown: body.sizeWhenGrown || null,
      brand: body.brand || null,
      stock: Number(body.stock) || 1,
      categoryId: body.categoryId,
      featured: Boolean(body.featured),
      status: body.status || "ACTIVE",
      media: body.media?.length
        ? { create: body.media.map((m: any, i: number) => ({
            url: m.url,
            type: m.type,
            order: i,
            isMain: i === 0,
          })) }
        : undefined,
    },
    include: { media: true, category: true },
  });
  bustProductsCache();
  bustCategoriesCache(); // category product counts changed
  revalidatePath("/", "layout"); // instantly refresh storefront
  return NextResponse.json({ product });
}
