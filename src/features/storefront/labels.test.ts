import { describe, expect, it } from "vitest";
import { openState, type OpeningHours } from "@/domain/hours";
import { wordsFor } from "@/lib/words";
import {
  hoursLabel,
  openingLanguage,
  perUnitText,
  productNames,
  productTitle,
  readableIn,
  sharedLocalNames,
  variantText,
} from "./labels";

describe("productNames", () => {
  const rice = { name: "Jasmine Rice", localName: "ข้าวหอมมะลิ" };

  it("shows only the shop's name when the customer reads the shop's language", () => {
    expect(productNames(rice, "th", "th")).toEqual({ name: "ข้าวหอมมะลิ", other: undefined });
  });

  it("shows only the English name for everyone else", () => {
    expect(productNames(rice, "en", "th")).toEqual({ name: "Jasmine Rice" });
  });

  it("adds the English name when several products share the shop's name", () => {
    const green = { name: "Beaded Flower Ring Green", localName: "පබළු මුද්ද" };
    const purple = { name: "Beaded Flower Ring Purple", localName: "පබළු මුද්ද" };
    const shared = sharedLocalNames([green, purple, { name: "Bookmark", localName: "පොත් සලකුණ" }, { name: "Pen" }]);
    expect([...shared]).toEqual(["පබළු මුද්ද"]);
    expect(productNames(green, "si", "si", shared)).toEqual({ name: "පබළු මුද්ද", other: "Beaded Flower Ring Green" });
    expect(productTitle(productNames(purple, "si", "si", shared))).toBe("පබළු මුද්ද (Beaded Flower Ring Purple)");
    expect(productNames(green, "en", "si", shared)).toEqual({ name: "Beaded Flower Ring Green" });
  });

  it("has one name when there's no label name", () => {
    expect(productNames({ name: "Coke 1.5L" }, "th", "th")).toEqual({ name: "Coke 1.5L" });
    expect(productNames({ name: "Coke 1.5L", localName: "  " }, "th", "th")).toEqual({ name: "Coke 1.5L" });
  });
});

describe("hoursLabel", () => {
  const daily: OpeningHours = { open: "07:00", close: "21:00", closedDays: [] };
  // Wednesday 12 Nov 2025 in Bangkok.
  const at = (hours: OpeningHours, time: string) => openState(hours, new Date(`2025-11-12T${time}:00+07:00`), "Asia/Bangkok");

  it("says in English exactly what the shop's own label says", () => {
    const english = wordsFor("en");
    const closedThursFri = { ...daily, closedDays: [4, 5] };
    const cases = [
      at(daily, "12:00"),
      at(daily, "06:15"),
      at(daily, "22:00"),
      at(closedThursFri, "22:00"),
      at({ open: "00:00", close: "00:00", closedDays: [] }, "03:00"),
      at({ ...daily, closedDays: [0, 1, 2, 3, 4, 5, 6] }, "12:00"),
    ];
    for (const state of cases) expect(hoursLabel(state, english)).toBe(state.label);
  });

  it("says it in the customer's language", () => {
    const thai = wordsFor("th");
    expect(hoursLabel(at(daily, "12:00"), thai)).toBe("เปิดอยู่ · ถึง 21:00");
    expect(hoursLabel(at(daily, "22:00"), thai)).toBe("ปิดอยู่ · เปิด พรุ่งนี้ 07:00");
    expect(hoursLabel(at({ ...daily, closedDays: [4, 5] }, "22:00"), thai)).toBe("ปิดอยู่ · เปิด ส. 07:00");
  });
});

describe("variantText and perUnitText", () => {
  it("names a size and colour", () => {
    expect(variantText({ size: "M", color: "Black" }, wordsFor("en"))).toBe("Size M, Black");
    expect(variantText({ size: "M" }, wordsFor("th"))).toBe("ขนาด M");
    expect(variantText({ color: "Red" }, wordsFor("km"))).toBe("Red");
    expect(variantText(undefined, wordsFor("en"))).toBe("");
  });

  it("adds the unit after a price", () => {
    expect(perUnitText("each", wordsFor("th"))).toBe("");
    expect(perUnitText("kg", wordsFor("en"))).toBe(" / kg");
    expect(perUnitText("bunch", wordsFor("th"))).toBe(" / กำ");
  });
});

describe("readableIn", () => {
  it("offers the shop's language and English, and nothing to pick for English shops", () => {
    expect(readableIn("si")).toEqual(["si", "en"]);
    expect(readableIn("en")).toEqual(["en"]);
  });
});

describe("openingLanguage", () => {
  it("keeps the customer's saved choice when the shop offers it", () => {
    expect(openingLanguage("en", "si")).toBe("en");
    expect(openingLanguage("si", "si")).toBe("si");
  });

  it("opens in the shop's language when the saved choice is another shop's", () => {
    expect(openingLanguage("th", "si")).toBe("si");
    expect(openingLanguage("ta", "en")).toBe("en");
    expect(openingLanguage(null, "si")).toBe("si");
  });
});
