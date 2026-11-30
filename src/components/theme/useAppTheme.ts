"use client";

import { useSyncExternalStore } from "react";
import { isAppTheme, THEME_KEY, type AppTheme } from "@/lib/appTheme";

const DARK = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();
// Used when storage is blocked (private windows).
let picked: AppTheme | null = null;

export function savedTheme(): AppTheme | null {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    return isAppTheme(saved) ? saved : picked;
  } catch {
    return picked;
  }
}

function currentTheme(): AppTheme {
  return savedTheme() ?? (window.matchMedia(DARK).matches ? "dark" : "light");
}

function subscribe(listener: () => void) {
  const device = window.matchMedia(DARK);
  listeners.add(listener);
  window.addEventListener("storage", listener);
  device.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    device.removeEventListener("change", listener);
  };
}

export function toggleAppTheme() {
  const next: AppTheme = currentTheme() === "dark" ? "light" : "dark";
  picked = next;
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {}
  const root = document.documentElement;
  root.dataset.themeSwitching = "";
  listeners.forEach((listener) => listener());
  requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.themeSwitching));
}

// The saved choice, or null to follow the device.
export function useSavedTheme(): AppTheme | null {
  return useSyncExternalStore(subscribe, savedTheme, () => null);
}

// What's showing now; null until the browser takes over.
export function useAppTheme(): AppTheme | null {
  return useSyncExternalStore(subscribe, currentTheme, () => null);
}
