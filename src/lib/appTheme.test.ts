import { describe, expect, it } from "vitest";
import { isAppPath, THEME_KEY, THEME_SCRIPT } from "./appTheme";

describe("isAppPath", () => {
  it("covers the app's own pages", () => {
    for (const path of ["/", "/login", "/privacy", "/templates", "/dashboard", "/dashboard/edit"]) {
      expect(isAppPath(path)).toBe(true);
    }
  });

  it("leaves shops alone, even when a slug starts like an app page", () => {
    for (const path of ["/kamal-stores", "/dashboard-shop", "/privacy-shop", "/kamal-stores/share-image"]) {
      expect(isAppPath(path)).toBe(false);
    }
  });
});

describe("THEME_SCRIPT", () => {
  function run(getItem: (key: string) => string | null, pathname: string) {
    const dataset: { theme?: string } = {};
    const script = new Function("localStorage", "location", "document", THEME_SCRIPT);
    script({ getItem }, { pathname }, { documentElement: { dataset } });
    return dataset.theme;
  }
  const saved = (value: string | null) => (key: string) => (key === THEME_KEY ? value : null);

  it("applies a saved choice on app pages only", () => {
    expect(run(saved("dark"), "/dashboard")).toBe("dark");
    expect(run(saved("light"), "/")).toBe("light");
    expect(run(saved("dark"), "/kamal-stores")).toBeUndefined();
  });

  it("ignores nothing saved, or a bad value", () => {
    expect(run(saved(null), "/")).toBeUndefined();
    expect(run(saved("purple"), "/")).toBeUndefined();
  });

  it("survives blocked storage", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    expect(run(blocked, "/")).toBeUndefined();
  });
});
