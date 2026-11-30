import type { Product } from "@/domain/product";
import type { LabelLanguage } from "@/domain/store";

// Categories come from the AI or the seller, so "Fruit", "fruits" and
// "Fruits " are one category. A plural "s" is dropped from words of 4+
// letters (so "Gas" stays "gas").
export function categoryKey(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase()
    .replace(/(?<=\p{L}{3})s$/u, "");
}

export type Category = {
  key: string;
  // Spelled as first seen.
  name: string;
  // The first name given for it in the shop's language, when there is one.
  localName?: string;
};

// The store's categories in the order they first appear, one per key.
export function categoriesOf(products: readonly Pick<Product, "category" | "localCategory">[]): Category[] {
  const seen = new Map<string, Category>();
  for (const { category, localCategory } of products) {
    const name = category?.trim();
    if (!name) continue;
    const key = categoryKey(name);
    const local = localCategory?.trim() || undefined;
    const known = seen.get(key);
    if (!known) seen.set(key, { key, name, localName: local });
    else if (!known.localName && local) known.localName = local;
  }
  return [...seen.values()];
}

// A chip's label: the shop's own words when the customer reads the shop's
// language, else the English one.
export function categoryLabel(category: Category, language: LabelLanguage, shopLanguage: LabelLanguage): string {
  return category.localName && language === shopLanguage && language !== "en" ? category.localName : category.name;
}
