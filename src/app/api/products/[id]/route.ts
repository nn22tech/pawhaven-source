import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { slugify } from "@/lib/format";
import { bustProductsCache, bustCategoriesCache } from "@/lib/cache";
import { revalidatePath } from "next/cache";

// NOTE: staff-only route. The public storefront never fetches products by
// id over HTTP (deep links resolve against the server-rendered list), so no
// public GET is exposed here — that also keeps drafts/SOLD items private.

/** PUT — staff only */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();

  try {
    // Replace media if provided
    if (Array.isArray(body.media)) {
      await db.productMedia.deleteMany({ where: { productId: id } });
      if (body.media.length) {
        await db.productMedia.createMany({
          data: body.media.map((m: any, i: number) => ({
            productId: id,
            url: m.url,
            type: m.type,
            order: i,
            isMain: i === 0,
          })),
        });
      }
    }

    const product = await db.product.update({
      where: { id },
      data: {
        name: body.name,
        slug: body.slug ? slugify(body.slug) : undefined,
        description: body.description,
        price: body.price !== undefined ? Number(body.price) : undefined,
        compareAtPrice: body.compareAtPrice === null ? null : body.compareAtPrice ? Number(body.compareAtPrice) : undefined,
        type: body.type,
        breed: body.breed ?? undefined,
        age: body.age ?? undefined,
        color: body.color ?? undefined,
        gender: body.gender ?? undefined,
        vaccinated: body.vaccinated ?? undefined,
        neutered: body.neutered ?? undefined,
        // New bio fields: present (even null) → update, absent → leave unchanged
        temperament: body.temperament !== undefined ? (body.temperament || null) : undefined,
        goodWithKids: body.goodWithKids !== undefined ? body.goodWithKids : undefined,
        goodWithDogs: body.goodWithDogs !== undefined ? body.goodWithDogs : undefined,
        goodWithCats: body.goodWithCats !== undefined ? body.goodWithCats : undefined,
        sizeWhenGrown: body.sizeWhenGrown !== undefined ? (body.sizeWhenGrown || null) : undefined,
        brand: body.brand ?? undefined,
        stock: body.stock !== undefined ? Number(body.stock) : undefined,
        categoryId: body.categoryId ?? undefined,
        featured: body.featured ?? undefined,
        status: body.status ?? undefined,
      },
      include: { media: { orderBy: { order: "asc" } }, category: true },
    });
    bustProductsCache();
    bustCategoriesCache(); // category product counts may have changed
    revalidatePath("/", "layout"); // instantly refresh storefront
    return NextResponse.json({ product });
  } catch (e: any) {
    console.error("Product update failed:", e);
    return NextResponse.json({ error: e.message || "Update failed" }, { status: 500 });
  }
}

/** DELETE — staff only */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    // Explicitly delete related media first (avoids FK constraint errors)
    await db.productMedia.deleteMany({ where: { productId: id } });
    await db.product.delete({ where: { id } });
    bustProductsCache();
    bustCategoriesCache(); // category product counts changed
    revalidatePath("/", "layout"); // instantly refresh storefront
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("Product delete failed:", e);
    return NextResponse.json({ error: e.message || "Delete failed" }, { status: 500 });
  }
}
