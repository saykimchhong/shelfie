"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui";
import styles from "./ThemeToggle.module.scss";
import { toggleAppTheme } from "./useAppTheme";

const LABEL = "Switch between light and dark";

// Both icons render and CSS shows one, so it's right before JavaScript loads.
export function ThemeToggle() {
  return (
    <Button
      variant="ghost"
      size="sm"
      iconOnly
      className={styles.toggle}
      aria-label={LABEL}
      title={LABEL}
      icon={
        <>
          <Moon className={styles.moon} aria-hidden />
          <Sun className={styles.sun} aria-hidden />
        </>
      }
      onClick={toggleAppTheme}
    />
  );
}
