import { describe, expect, it } from "vitest";
import { offTopicMessage } from "./offTopic";

describe("offTopicMessage", () => {
  it("fits the AI's words into one sentence, with the next step for that source", () => {
    expect(offTopicMessage("a cartoon", "video")).toBe(
      "It looks like a cartoon. Film the products you sell, and say each price out loud.",
    );
    expect(offTopicMessage(" Selfie of a person. ", "photos")).toBe(
      "It looks like selfie of a person. Take photos of the products you sell, or of your price list.",
    );
  });

  it("keeps acronyms as written", () => {
    expect(offTopicMessage("TV show", "video")).toMatch(/^It looks like TV show\./);
  });

  it("falls back to just the hint when the AI gave no words", () => {
    expect(offTopicMessage("  ", "text")).toBe("Type the products you sell, one per line, with each price.");
  });
});
