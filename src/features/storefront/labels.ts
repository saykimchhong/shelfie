import type { OpenState } from "@/domain/hours";
import type { PriceUnit, Product, Variant } from "@/domain/product";
import type { LabelLanguage } from "@/domain/store";
import type { Words } from "@/lib/words";

// Shop-language names that more than one product has ("පබළු මුද්ද" for a
// green and a purple ring): those need the English name to tell them apart.
export function sharedLocalNames(products: readonly Pick<Product, "name" | "localName">[]): Set<string> {
  const seen = new Set<string>();
  const shared = new Set<string>();
  for (const { localName } of products) {
    const local = localName?.trim();
    if (!local) continue;
    if (seen.has(local)) shared.add(local);
    seen.add(local);
  }
  return shared;
}

// A product's name in the language the customer reads: the shop's own name
// when they read the shop's language, else the English one. other is the
// English name, only when the shop's name alone is shared by several products.
export function productNames(
  product: Pick<Product, "name" | "localName">,
  language: LabelLanguage,
  shopLanguage: LabelLanguage,
  shared: ReadonlySet<string> = new Set(),
): { name: string; other?: string } {
  const local = product.localName?.trim();
  if (local && language === shopLanguage && language !== "en") {
    return { name: local, other: shared.has(local) ? product.name : undefined };
  }
  return { name: product.name };
}

// One line: "පබළු මුද්ද (Beaded Flower Ring Green)" when the name is shared.
export function productTitle(names: { name: string; other?: string }): string {
  return names.other ? `${names.name} (${names.other})` : names.name;
}

// What a customer can read a shop in: its own language and English.
export function readableIn(shopLanguage: LabelLanguage): LabelLanguage[] {
  return shopLanguage === "en" ? ["en"] : [shopLanguage, "en"];
}

// The customer's saved choice when this shop offers it, else the shop's own.
// The choice is kept for every shop, so it may be another shop's language.
export function openingLanguage(saved: LabelLanguage | null, shopLanguage: LabelLanguage): LabelLanguage {
  return saved && readableIn(shopLanguage).includes(saved) ? saved : shopLanguage;
}

// "Open · until 21:00", "Closed · opens tomorrow 07:00", in the page's language.
export function hoursLabel(state: OpenState, words: Words): string {
  if (state.open) return state.allDay || !state.time ? words.open24 : words.openUntil(state.time);
  if (!state.time) return words.closed;
  const day = state.day === "tomorrow" ? words.tomorrow : typeof state.day === "number" ? words.weekdays[state.day] : "";
  return words.closedOpens(day ? `${day} ${state.time}` : state.time);
}

// "Size M, Black"
export function variantText(variant: Variant | undefined, words: Pick<Words, "sizeOf">): string {
  return [variant?.size ? words.sizeOf(variant.size) : null, variant?.color].filter(Boolean).join(", ");
}

// After a price: "" for each, " / kg", " / กำ".
export function perUnitText(unit: PriceUnit, words: Words): string {
  return unit === "each" ? "" : ` / ${words.per[unit]}`;
}
