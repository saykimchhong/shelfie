import { describe, expect, it } from "vitest";
import { categoriesOf, categoryKey, categoryLabel } from "./categories";

const names = (products: Parameters<typeof categoriesOf>[0]) => categoriesOf(products).map((category) => category.name);

describe("categoriesOf", () => {
  it("merges categories that differ only in case, spaces or a plural s", () => {
    expect(names([{ category: "Fruit" }, { category: "fruits" }, { category: " Fruits " }, { category: "Vegetables" }])).toEqual([
      "Fruit",
      "Vegetables",
    ]);
  });

  it("skips products without a category and keeps first-seen order", () => {
    expect(names([{ category: "Drinks" }, {}, { category: "Snacks" }, { category: "drink" }])).toEqual(["Drinks", "Snacks"]);
  });

  it("keeps the first name in the shop's language, even from a later product", () => {
    expect(
      categoriesOf([{ category: "Jewellery" }, { category: "jewellery", localCategory: "ආභරණ" }, { category: "Jewellery", localCategory: "ස්වර්ණාභරණ" }]),
    ).toEqual([{ key: "jewellery", name: "Jewellery", localName: "ආභරණ" }]);
  });
});

describe("categoryLabel", () => {
  const jewellery = { key: "jewellery", name: "Jewellery", localName: "ආභරණ" };

  it("is in the shop's language for customers reading it", () => {
    expect(categoryLabel(jewellery, "si", "si")).toBe("ආභරණ");
  });

  it("is English for customers reading another language, or with no local name", () => {
    expect(categoryLabel(jewellery, "en", "si")).toBe("Jewellery");
    expect(categoryLabel(jewellery, "th", "si")).toBe("Jewellery");
    expect(categoryLabel({ key: "drink", name: "Drinks" }, "si", "si")).toBe("Drinks");
  });
});

describe("categoryKey", () => {
  it("leaves short words and non-Latin scripts alone", () => {
    expect(categoryKey("Gas")).toBe("gas");
    expect(categoryKey("ผลไม้")).toBe("ผลไม้");
    expect(categoryKey("පලතුරු")).toBe("පලතුරු");
  });
});
