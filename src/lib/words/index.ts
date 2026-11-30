import { LABEL_LANGUAGES, type LabelLanguage } from "@/domain/store";
import { en, type Words } from "./en";
import { hi } from "./hi";
import { km } from "./km";
import { si } from "./si";
import { ta } from "./ta";
import { th } from "./th";

export type { Words } from "./en";

const WORDS: Record<LabelLanguage, Words> = { en, km, si, ta, th, hi };

export function wordsFor(language: LabelLanguage): Words {
  return WORDS[language];
}

// Each language named in itself, as a customer looks for it in a list.
export const LANGUAGE_LABELS: Record<LabelLanguage, string> = {
  en: "English",
  km: "ខ្មែរ",
  si: "සිංහල",
  ta: "தமிழ்",
  th: "ไทย",
  hi: "हिन्दी",
};

export function isLanguage(value: unknown): value is LabelLanguage {
  return LABEL_LANGUAGES.includes(value as LabelLanguage);
}
