import { describe, expect, it } from "vitest";
import type { ExtractedProduct } from "@/domain/extraction";
import type { Product } from "@/domain/product";
import { toProductInput, toProductUpdate } from "./drafts";
import { mergeShelf, resolveMatches, toKnownProducts } from "./merge";

const product = (id: string, name: string, extra: Partial<Product> = {}): Product => ({
  id,
  name,
  price: 1,
  inStock: true,
  position: 0,
  createdAt: 0,
  updatedAt: 0,
  ...extra,
});

const seen = (name: string, extra: Partial<ExtractedProduct> = {}): ExtractedProduct => ({
  name,
  localName: null,
  price: null,
  category: null,
  localCategory: null,
  seenAtSeconds: 1,
  box: null,
  priceSaidAt: null,
  confidence: 0.9,
  matchId: null,
  note: null,
  ...extra,
});

const shelf = [
  product("coke", "Coke 1.5L", { price: 1.5 }),
  product("fanta", "Fanta", { inStock: false }),
  product("sprite", "Sprite", { localName: "สไปรท์" }),
  product("water", "Water", { price: 0.5 }),
];

const video = [
  seen("Coca-Cola", { matchId: "coke", price: 1.75 }), // AI match with a new price
  seen("fanta "), // name match, was sold out
  seen("Lemon soda", { localName: "สไปรท์" }), // label-name match, no price said
  seen("Coke 1.5L"), // same name as a product the AI already matched
  seen("Chips", { matchId: "not-on-this-shelf", price: 2 }),
];

describe("resolveMatches", () => {
  it("uses the AI's matchId first, then name or label name, each product once", () => {
    expect(resolveMatches(video, shelf).map((match) => match?.id ?? null)).toEqual([
      "coke",
      "fanta",
      "sprite",
      null,
      null,
    ]);
  });

  it("matches nothing on a new shelf", () => {
    expect(resolveMatches(video, [])).toEqual([null, null, null, null, null]);
  });
});

describe("mergeShelf", () => {
  const restock = mergeShelf(video, shelf, { restock: true, markMissingSoldOut: true });

  it("groups products by what saving will do", () => {
    expect(restock.drafts.map((draft) => draft.group)).toEqual(["update", "update", "same", "new", "new"]);
  });

  it("keeps a known product's name, and its price when none was said", () => {
    expect(restock.drafts[0].name).toBe("Coke 1.5L");
    expect(restock.drafts[2].price).toBe("1");
  });

  it("offers the shelf's unseen in-stock products, preset from the setting", () => {
    expect(restock.missing.map(({ product: p, soldOut }) => [p.id, soldOut])).toEqual([["water", true]]);
    const keep = mergeShelf(video, shelf, { restock: true, markMissingSoldOut: false });
    expect(keep.missing.map((item) => item.soldOut)).toEqual([false]);
  });

  it("never suggests sold out when only adding products", () => {
    expect(mergeShelf(video, shelf, { restock: false, markMissingSoldOut: true }).missing).toEqual([]);
  });

  it("skips products that are already sold out", () => {
    const withSoldOut = [product("milo", "Milo", { inStock: false }), product("tea", "Tea")];
    expect(mergeShelf([seen("Tea")], withSoldOut, { restock: true, markMissingSoldOut: true }).missing).toEqual([]);
  });

  it("offers nothing as sold out when the video matches nothing on the shelf", () => {
    const options = { restock: true, markMissingSoldOut: true };
    // A clip where the AI found nothing, e.g. a cartoon or a dark room.
    expect(mergeShelf([], shelf, options)).toEqual({ drafts: [], missing: [] });
    // Only products this shelf doesn't sell: the wrong shelf, or made-up items.
    const strangers = mergeShelf([seen("Maggi noodles", { price: 110 })], shelf, options);
    expect(strangers.drafts.map((draft) => draft.group)).toEqual(["new"]);
    expect(strangers.missing).toEqual([]);
  });
});

describe("units", () => {
  it("gives a new product the AI's unit, else the shop's, else each", () => {
    const [rice, mint, cola] = mergeShelf([seen("Rice", { unit: "kg" }), seen("Mint"), seen("Cola", { unit: "each" })], [], {
      restock: false,
      markMissingSoldOut: false,
      shopUnit: "bunch",
    }).drafts;
    expect([rice.unit, mint.unit, cola.unit]).toEqual(["kg", "bunch", "each"]);
    expect(mergeShelf([seen("Mint")], [], { restock: false, markMissingSoldOut: false }).drafts[0].unit).toBe("each");
  });

  it("keeps a known product's own unit, whatever the AI says", () => {
    const known = [product("rice", "Rice", { unit: "kg" }), product("eggs", "Eggs")];
    const drafts = mergeShelf([seen("Rice", { unit: "each" }), seen("Eggs", { unit: "pack" })], known, {
      restock: true,
      markMissingSoldOut: false,
    }).drafts;
    expect(drafts.map((draft) => draft.unit)).toEqual(["kg", "each"]);
  });

  it("saves a new product with its unit", () => {
    const [rice] = mergeShelf([seen("Rice", { unit: "kg", price: 45 })], [], { restock: false, markMissingSoldOut: false }).drafts;
    expect(toProductInput(rice, undefined, "")).toMatchObject({ name: "Rice", price: 45, unit: "kg" });
  });
});

describe("toProductUpdate", () => {
  const [coke, fanta, sprite] = mergeShelf(video, shelf, { restock: true, markMissingSoldOut: true }).drafts;

  it("writes only what changed", () => {
    expect(toProductUpdate(coke, shelf[0])).toEqual({ id: "coke", patch: { price: 1.75 } });
    expect(toProductUpdate(fanta, shelf[1])).toEqual({ id: "fanta", patch: { inStock: true } });
    expect(toProductUpdate(sprite, shelf[2])).toBeNull();
  });

  it("clears the price when the seller empties it", () => {
    expect(toProductUpdate({ ...sprite, price: "" }, shelf[2])).toEqual({ id: "sprite", patch: { price: null } });
  });
});

describe("toKnownProducts", () => {
  it("sends only what the AI needs", () => {
    expect(toKnownProducts([product("tea", "Tea", { localName: "ชา", shelf: "Drinks", imageUrl: "https://x/y.webp" })])).toEqual([
      { id: "tea", name: "Tea", localName: "ชา", price: 1 },
    ]);
  });
});

describe("names in the shop's language", () => {
  it("saves a new product's name and category in both languages", () => {
    const [bracelet] = mergeShelf(
      [seen("Beaded Bracelet", { localName: "පබළු වළල්ල", category: "Jewellery", localCategory: "ආභරණ", price: 350 })],
      [],
      { restock: false, markMissingSoldOut: false },
    ).drafts;
    expect(toProductInput(bracelet, undefined, "")).toMatchObject({
      name: "Beaded Bracelet",
      localName: "පබළු වළල්ල",
      category: "Jewellery",
      localCategory: "ආභරණ",
    });
  });
});
