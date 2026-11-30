"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import type { LabelLanguage } from "@/domain/store";
import { LABEL_LANGUAGE_OPTIONS } from "@/features/seller/options";
import { StorefrontView } from "@/features/storefront";
import { PhonePreview } from "@/features/theme";
import { LANGUAGE_LABELS } from "@/lib/words";
import styles from "./DemoLanguage.module.scss";

// A shop reads in its own language or English, so the example (a Sinhala
// fruit stall) shows exactly those two.
const SHOWN: readonly LabelLanguage[] = ["en", "si"];
const SWITCH_EVERY_MS = 4500;

// The languages a shop can be in. Words only: each one is a shop's own
// language, not a way to view this example.
export function LanguageList({ className }: { className?: string }) {
  return (
    <ul className={clsx(styles.list, className)} aria-label="Shop languages">
      {LABEL_LANGUAGE_OPTIONS.map((option) => (
        <li key={option.value} lang={option.value} aria-label={option.ariaLabel}>
          {option.label}
        </li>
      ))}
    </ul>
  );
}

type DemoShopProps = Pick<ComponentProps<typeof StorefrontView>, "store" | "products"> & { className?: string };

// The example shop in a phone. While it's on screen it turns from English to
// Sinhala and back, until the visitor picks one or touches the shop. Reduced
// motion: no turning, the visitor picks.
export function DemoShop({ store, products, className }: DemoShopProps) {
  const [language, setLanguage] = useState<LabelLanguage>("en");
  const [auto, setAuto] = useState(true);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!auto || !node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (!entry?.isIntersecting) return;
      timer = window.setInterval(
        () => setLanguage((current) => SHOWN[(SHOWN.indexOf(current) + 1) % SHOWN.length]),
        SWITCH_EVERY_MS,
      );
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [auto]);

  function pick(next: LabelLanguage) {
    setAuto(false);
    setLanguage(next);
  }

  return (
    <div ref={root} className={clsx(styles.demo, className)}>
      <div onPointerDown={() => setAuto(false)}>
        <PhonePreview label="An example shop">
          <StorefrontView key={language} store={store} products={products} embedded startIn={language} />
        </PhonePreview>
      </div>
      <div className={styles.switch} role="group" aria-label="Show the example shop in">
        {SHOWN.map((value) => (
          <button key={value} type="button" aria-pressed={language === value} onClick={() => pick(value)}>
            <span lang={value}>{LANGUAGE_LABELS[value]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
