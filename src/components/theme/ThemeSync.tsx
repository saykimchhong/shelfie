"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";
import { isAppPath, THEME_BG } from "@/lib/appTheme";
import { savedTheme, useSavedTheme } from "./useAppTheme";

// Keeps <html data-theme> right as people move between app pages and shops.
export function ThemeSync() {
  const saved = useSavedTheme();
  const onApp = isAppPath(usePathname());
  const theme = onApp ? saved : null;

  // Reads storage itself: `saved` is still null while hydrating.
  useLayoutEffect(() => {
    const theme = onApp ? savedTheme() : null;
    if (theme) document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
  }, [onApp, saved]);

  // The browser bar's color.
  useEffect(() => {
    if (!theme) return;
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const before = metas.map((meta) => meta.content);
    metas.forEach((meta) => (meta.content = THEME_BG[theme]));
    return () => metas.forEach((meta, index) => (meta.content = before[index]));
  }, [theme]);

  return null;
}
