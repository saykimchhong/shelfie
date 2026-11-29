import type { CaptureSource } from "@/domain/extraction";

const HINT: Record<CaptureSource, string> = {
  video: "Film the products you sell, and say each price out loud.",
  photos: "Take photos of the products you sell, or of your price list.",
  text: "Type the products you sell, one per line, with each price.",
};

// The message when the AI says the video or photos aren't of things for sale.
// The AI's words read as "a cartoon", "Cartoon." or "TV show"; fit them into
// one sentence either way.
export function offTopicMessage(seen: string, source: CaptureSource): string {
  const what = seen.trim().replace(/[.!]+$/, "");
  if (!what) return HINT[source];
  const fitted = /^[A-Z][a-z]/.test(what) ? what[0].toLowerCase() + what.slice(1) : what;
  return `It looks like ${fitted}. ${HINT[source]}`;
}
