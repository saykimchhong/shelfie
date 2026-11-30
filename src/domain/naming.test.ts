import { describe, expect, it } from "vitest";
import { localNamesGuide, localOnly } from "./naming";

describe("localOnly", () => {
  it("keeps names in a local script and drops English copies", () => {
    expect(localOnly(" น้ำปลา ")).toBe("น้ำปลา");
    expect(localOnly("ស្ករ")).toBe("ស្ករ");
    expect(localOnly("මිරිස්")).toBe("මිරිස්");
    expect(localOnly("மிளகாய்")).toBe("மிளகாய்");
    expect(localOnly("हरी मिर्च")).toBe("हरी मिर्च");
    expect(localOnly("Mama Tom Yum Noodles")).toBeNull();
    expect(localOnly(null)).toBeNull();
  });
});

describe("localNamesGuide", () => {
  it("asks for every name and category in the shop's language", () => {
    const guide = localNamesGuide("si");
    expect(guide).toContain("Sinhala");
    expect(guide).toContain("localCategory");
    expect(guide).toContain("brand name is not translated");
  });

  it("leaves categories out for the shop assistant", () => {
    expect(localNamesGuide("ta", { categories: false })).not.toContain("localCategory");
    expect(localNamesGuide("en", { categories: false })).not.toContain("localCategory");
  });

  it("keeps English shops to names printed in another script", () => {
    expect(localNamesGuide("en")).toContain("localCategory is always null");
  });
});
