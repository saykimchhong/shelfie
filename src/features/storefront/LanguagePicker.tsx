"use client";

import { Globe } from "lucide-react";
import { Select } from "@/components/ui";
import type { LabelLanguage } from "@/domain/store";
import { LANGUAGE_LABELS } from "@/lib/words";

// Each language is written in itself, so anyone finds their own.
const option = (language: LabelLanguage) => ({ value: language, label: LANGUAGE_LABELS[language], lang: language });

// The customer picks the language they read, from those the shop offers.
export function LanguagePicker({
  language,
  languages,
  onChange,
  label,
}: {
  language: LabelLanguage;
  languages: readonly LabelLanguage[];
  onChange: (language: LabelLanguage) => void;
  label: string;
}) {
  return (
    <Select value={language} options={languages.map(option)} onChange={onChange} label={label} icon={<Globe aria-hidden />} align="end" />
  );
}
