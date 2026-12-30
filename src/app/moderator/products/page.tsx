import { getCategories } from "@/lib/cache";
import { ProductsManager } from "@/components/panel/products-manager";

export default async function ModeratorProducts() {
  const categories = await getCategories();
  return <ProductsManager categories={categories} />;
}
