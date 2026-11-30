import { LANGUAGE_NAMES, type LabelLanguage } from "./store";

// Every product has an English name (search, English readers) and, in a shop
// that isn't English, a name and category in the shop's language
// (localName, localCategory), so the whole shop reads in that language.

// Khmer, Sinhala, Tamil, Thai or Devanagari (Hindi) letters.
const LOCAL_SCRIPT = /[\u0900-\u097F\u0E00-\u0E7F\u1780-\u17FF\u0D80-\u0DFF\u0B80-\u0BFF]/;

// A "local name" without local script is just the English name again.
export function localOnly(text: string | null | undefined): string | null {
  return text && LOCAL_SCRIPT.test(text) ? text.trim() : null;
}

// How the AI fills localName and localCategory (part of its prompts). The shop
// assistant adds products without categories.
export function localNamesGuide(shopLanguage: LabelLanguage, { categories = true } = {}): string {
  if (shopLanguage === "en") {
    return `localName is only a name printed in Khmer, Sinhala, Tamil, Thai or Hindi script, copied exactly; otherwise null.${categories ? " localCategory is always null." : ""}`;
  }
  const language = LANGUAGE_NAMES[shopLanguage];
  return [
    `The shop is in ${language}, so every product also gets its name${categories ? " and category" : ""} in ${language} script, the words a local customer would use:`,
    `- localName: copied exactly when ${language} words are printed on it or written for it. Otherwise the words the owner says for it, else the everyday ${language} name for what it is (a vegetable, a dish, a beaded bracelet). Only a branded product with no ${language} words on it gets null: its brand name is not translated.`,
    categories ? `- localCategory: one or two ${language} words for its category, the same words for every product in that category.` : null,
  ]
    .filter(Boolean)
    .join("\n");
}
