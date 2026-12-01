import { describe, expect, it } from "vitest";
import { shareLink } from "./share";

const link = { url: "https://shelfie.example/kamal-stores", title: "Kamal Stores" };
const fail = (name: string) => async () => {
  throw Object.assign(new Error(name), { name });
};
const ok = async () => {};

describe("shareLink", () => {
  it("uses the share sheet when there is one", async () => {
    expect(await shareLink(link, { share: ok, writeText: fail("NotAllowedError") })).toBe("shared");
  });

  it("does nothing more when the seller closes the share sheet", async () => {
    let copied = false;
    const writeText = async () => {
      copied = true;
    };
    expect(await shareLink(link, { share: fail("AbortError"), writeText })).toBe("cancelled");
    expect(copied).toBe(false);
  });

  it("copies when the share sheet fails or is missing", async () => {
    expect(await shareLink(link, { share: fail("NotAllowedError"), writeText: ok })).toBe("copied");
    expect(await shareLink(link, { writeText: ok })).toBe("copied");
  });

  it("falls back to select-and-copy when copying is blocked", async () => {
    let selected = "";
    const copyBySelection = (text: string) => {
      selected = text;
      return true;
    };
    expect(await shareLink(link, { writeText: fail("NotAllowedError"), copyBySelection })).toBe("copied");
    expect(selected).toBe(link.url);
  });

  it("reports a failure instead of throwing when nothing works", async () => {
    expect(await shareLink(link, { writeText: fail("NotAllowedError"), copyBySelection: () => false })).toBe("failed");
    expect(await shareLink(link, {})).toBe("failed");
  });
});
