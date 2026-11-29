import "server-only";
import { FunctionNode, LlmAgent } from "@google/adk";
import { createUserContent, type ThinkingLevel } from "@google/genai";
import { z } from "zod";
import type { FrameBox } from "@/domain/extraction";
import { PRICE_UNIT_GUIDE, PRICE_UNITS } from "@/domain/product";
import { aboutShop, type ShopType } from "@/domain/shop";
import { LANGUAGE_NAMES, type Currency, type LabelLanguage } from "@/domain/store";
import { geminiModel } from "@/server/adk";
import { uploadVideo } from "@/server/gemini";

// What the Watcher returns: the one call that reads the video. Field
// descriptions are part of the prompt.
export const watchedProductSchema = z.object({
  name: z.string().describe("Short English name a customer would search for: brand + product + size if visible."),
  localName: z
    .string()
    .nullable()
    .describe("Name exactly as printed on the label in Khmer, Sinhala, Tamil or Thai script. null if none."),
  category: z.string().nullable().describe("One or two English words, e.g. Rice, Snacks, Shoes."),
  unit: z.enum(PRICE_UNITS).describe(PRICE_UNIT_GUIDE),
  firstSeenSeconds: z.number().describe("Seconds from the start when the product first appears."),
  lastSeenSeconds: z.number().describe("Seconds from the start when the product was last on screen."),
  clearestSeconds: z.number().describe("Seconds from the start where the product is clearest."),
  box: z
    .array(z.number())
    .length(4)
    .nullable()
    .describe("[ymin, xmin, ymax, xmax] of the product in the frame at clearestSeconds, each 0-1000. null if unsure."),
  confidence: z.number().min(0).max(1).describe("0 to 1: how sure you are about the name."),
  note: z
    .string()
    .nullable()
    .describe("Only if the owner should double-check the name or label: a few words. Otherwise null."),
});

export const heardPriceSchema = z.object({
  atSeconds: z.number().describe("Seconds from the start when the price is said."),
  heard: z.string().describe("The words as said, in the language spoken."),
  amount: z.number().describe("The price as a number in the store currency."),
  product: z
    .number()
    .int()
    .nullable()
    .describe("Index in products of the item this price is for. null if it is unclear."),
});

// Set when nothing in the video or photos is for sale (a cartoon, a selfie…),
// so the app can say so instead of listing whatever the AI saw. Optional so
// the photo/list readers and saved recordings don't have to set it.
export const offTopicField = z
  .string()
  .nullable()
  .optional()
  .describe(
    'null for any shop, stall, shelf, menu or price list, however messy or dark. Only when nothing shown is a real product for sale: what it shows instead, in a few English words, e.g. "a cartoon" or "a person talking".',
  );

export const watchSchema = z.object({
  offTopic: offTopicField,
  products: z.array(watchedProductSchema),
  prices: z.array(heardPriceSchema),
});

export type WatchedProduct = z.infer<typeof watchedProductSchema>;
export type HeardPrice = z.infer<typeof heardPriceSchema>;
export type Watch = z.infer<typeof watchSchema>;

export type WatcherSettings = { currency: Currency; labelLanguage: LabelLanguage; shopType?: ShopType };

export type VideoInput = { blob: Blob; mimeType: string };

function instruction({ currency, labelLanguage, shopType }: WatcherSettings): string {
  const language = LANGUAGE_NAMES[labelLanguage];
  return `You catalogue the products in a small shop from a video the owner recorded on their phone.
${aboutShop(shopType)}The owner walks past one shelf and may say prices out loud, often mixing ${language} and English, with numbers in either language.

First, check it is a shop. If nothing in the video is a real product for sale (a TV show, cartoon, film, game, selfie, screen recording, or a street or room with nothing on sale), set offTopic to what it shows and return no products or prices. A shaky, dark or cluttered shelf is still a shop: then offTopic is null.

Products: list every distinct product for sale that is visible.
- Labels are mostly in ${language}. Copy local-script names exactly as printed into localName.
- The same product seen more than once is one item. Different sizes, colours or flavours are separate items.
- Ignore people, hands, furniture and anything that is not for sale.
- Keep the order in which products first appear.
- unit is chosen product by product: one shelf often mixes things sold each, by the kg and by the bunch.

Prices: list every price the owner says, in ${currency}.
- Record when it is said and the words as said.
- Set product to the item it is for: usually the one on screen or pointed at while it is said.
- Never guess or invent a price. A product with no price said simply has no entry.`;
}

export type WatcherOptions = {
  // Unset = the model's default (slow).
  thinkingLevel?: ThinkingLevel;
  onTiming?: (timing: { uploadMs: number; modelMs: number }) => void;
};

// Uploads the video, then asks Gemini to read it.
export function createWatcher(
  settings: WatcherSettings,
  video: VideoInput,
  { thinkingLevel, onTiming }: WatcherOptions = {},
): FunctionNode<unknown, Watch> {
  const model = new LlmAgent({
    name: "watcherModel",
    description: "Lists the products in a shelf video and the prices said out loud.",
    model: geminiModel(),
    instruction: instruction(settings),
    outputSchema: watchSchema,
    generateContentConfig: thinkingLevel ? { thinkingConfig: { thinkingLevel } } : undefined,
  });

  return new FunctionNode("watcher", async (ctx) => {
    const started = performance.now();
    const upload = await uploadVideo(video.blob, video.mimeType);
    const uploaded = performance.now();
    try {
      const result = await ctx.runNode(model, createUserContent([upload.part, "Catalogue this shelf."]));
      onTiming?.({ uploadMs: Math.round(uploaded - started), modelMs: Math.round(performance.now() - uploaded) });
      return watchSchema.parse(result.output);
    } finally {
      upload.release();
    }
  });
}

const BOX_GRID = 1000;

// Gemini's [ymin, xmin, ymax, xmax] on a 0–1000 grid → fractions of the frame.
export function toFrameBox(box: readonly number[] | null): FrameBox | null {
  if (!box || box.length !== 4) return null;
  const [top, left, bottom, right] = box.map((value) => Math.min(Math.max(value, 0), BOX_GRID));
  if (right <= left || bottom <= top) return null;
  return {
    left: left / BOX_GRID,
    top: top / BOX_GRID,
    width: (right - left) / BOX_GRID,
    height: (bottom - top) / BOX_GRID,
  };
}
