"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";
import { shareLink } from "./share";

// The old way to copy, for browsers that block the clipboard API.
function copyBySelection(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
  }
}

// Native share sheet on phones (straight into WhatsApp/LINE), copy elsewhere.
export function ShareLinkButton({ url, title }: { url: string; title: string }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  async function handleClick() {
    const outcome = await shareLink(
      { url, title },
      {
        share: navigator.share ? (data) => navigator.share(data) : undefined,
        writeText: navigator.clipboard ? (text) => navigator.clipboard.writeText(text) : undefined,
        copyBySelection,
      },
    );
    if (outcome !== "copied" && outcome !== "failed") return;
    setResult(outcome);
    setTimeout(() => setResult(null), outcome === "copied" ? 1600 : 2400);
  }

  return (
    <Button variant="soft" size="sm" icon={result === "copied" ? <Check /> : <Share2 />} onClick={handleClick}>
      {result === "copied" ? "Copied" : result === "failed" ? "Couldn't copy" : "Share"}
    </Button>
  );
}
