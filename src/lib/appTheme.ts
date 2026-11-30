import { RESERVED_SLUGS } from "@/domain/slug";

export type AppTheme = "light" | "dark";

export const THEME_KEY = "shelfie:theme";
export const THEME_BG: Record<AppTheme, string> = { light: "#fff8f2", dark: "#17110e" };

export function isAppTheme(value: unknown): value is AppTheme {
  return value === "light" || value === "dark";
}

// A reserved slug can never be a shop; every other path keeps the seller's look.
export function isAppPath(pathname: string): boolean {
  const first = pathname.split("/")[1] ?? "";
  return first === "" || RESERVED_SLUGS.has(first);
}

// Runs in <head> before the first paint; mirrors isAppPath.
export const THEME_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)}),p=location.pathname.split("/")[1];if((t==="light"||t==="dark")&&(!p||${JSON.stringify([...RESERVED_SLUGS])}.includes(p)))document.documentElement.dataset.theme=t}catch(e){}`;
