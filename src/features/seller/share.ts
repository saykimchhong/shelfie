// Sharing the shop link: the phone's share sheet when there is one, otherwise
// a copy. Copying can be blocked (permissions, an embedded browser), so it
// falls back to the old select-and-copy and reports a failure instead of
// throwing, so the button can say so.

export type ShareOutcome = "shared" | "cancelled" | "copied" | "failed";

export type ShareTools = {
  share?: (data: { url: string; title: string }) => Promise<void>;
  writeText?: (text: string) => Promise<void>;
  // Select-and-copy; true when it worked.
  copyBySelection?: (text: string) => boolean;
};

export async function shareLink(link: { url: string; title: string }, tools: ShareTools): Promise<ShareOutcome> {
  if (tools.share) {
    try {
      await tools.share(link);
      return "shared";
    } catch (error) {
      // Closing the share sheet isn't a failure. Anything else falls through to copy.
      if (error instanceof Error && error.name === "AbortError") return "cancelled";
    }
  }
  if (tools.writeText) {
    try {
      await tools.writeText(link.url);
      return "copied";
    } catch {}
  }
  return tools.copyBySelection?.(link.url) ? "copied" : "failed";
}
