import { z } from "zod";
import { openingHoursSchema } from "./hours";
import { priceUnitSchema } from "./product";
import { shopTypeSchema } from "./shop";
import { isValidSlug } from "./slug";
import { themeSchema } from "./theme";

// Order = order shown in the UI: English/USD first, then Cambodia, Sri Lanka, Thailand, India.
// Keep both lists in sync with validStore() in firestore.rules.
export const CURRENCIES = ["USD", "KHR", "LKR", "THB", "INR"] as const;
export const currencySchema = z.enum(CURRENCIES);
export type Currency = z.infer<typeof currencySchema>;

// The local QR payment scheme for each currency, for "Pay with …" labels.
export const PAYMENT_QR_NAME: Record<Currency, string> = {
  USD: "QR",
  KHR: "KHQR",
  LKR: "LankaQR",
  THB: "PromptPay",
  INR: "UPI",
};

// The shop's language ("Shop language" in the app; stored as labelLanguage).
// Products get names and categories in it (src/domain/naming.ts), the shop
// page opens in it, and orders reach the seller in it.
export const LABEL_LANGUAGES = ["en", "km", "si", "ta", "th", "hi"] as const;
export const labelLanguageSchema = z.enum(LABEL_LANGUAGES);
export type LabelLanguage = z.infer<typeof labelLanguageSchema>;

// For AI prompts.
export const LANGUAGE_NAMES: Record<LabelLanguage, string> = {
  en: "English",
  km: "Khmer",
  si: "Sinhala",
  ta: "Tamil",
  th: "Thai",
  hi: "Hindi",
};

export const STORE_DESCRIPTION_MAX = 500;

// Restocking re-films one shelf. This is what happens, by default, to that
// shelf's products that aren't in the new video. The seller still sees each
// one before anything is saved.
export const MISSING_PRODUCT_ACTIONS = ["soldOut", "keep"] as const;
export const restockSettingsSchema = z.object({ missing: z.enum(MISSING_PRODUCT_ACTIONS) });
export type RestockSettings = z.infer<typeof restockSettingsSchema>;
export const DEFAULT_RESTOCK: RestockSettings = { missing: "soldOut" };

// How customers get their order. The seller offers pickup, delivery or both;
// with both, the customer picks one in the cart. Keep in sync with
// validFulfillment() in firestore.rules.
export const FULFILLMENT_OFFERS = ["pickup", "delivery", "both"] as const;
export const fulfillmentOfferSchema = z.enum(FULFILLMENT_OFFERS);
export type FulfillmentOffer = z.infer<typeof fulfillmentOfferSchema>;
// Small shops always let people collect, so that's the default.
export const DEFAULT_FULFILLMENT: FulfillmentOffer = "pickup";

// What one order uses: the offer itself, or the customer's pick when it's "both".
export type FulfillmentMethod = Exclude<FulfillmentOffer, "both">;
export const DELIVERY_ADDRESS_MAX = 200;

export const contactSchema = z.object({
  whatsapp: z
    .string()
    .regex(/^\+?[0-9\s-]{8,20}$/, "Use an international number, e.g. +94 77 123 4567")
    .optional(),
  line: z.string().min(2).max(40).optional(),
});

export const storeSchema = z.object({
  slug: z.string().refine(isValidSlug, "Use 3–40 lowercase letters, numbers or dashes"),
  ownerId: z.string().min(1),
  name: z.string().trim().min(1, "Give your shop a name").max(80, "Keep it under 80 characters"),
  tagline: z.string().trim().max(140, "Keep it under 140 characters").optional(),
  // Optional "about the shop" text: story, opening hours, delivery area…
  description: z.string().trim().max(STORE_DESCRIPTION_MAX, `Keep it under ${STORE_DESCRIPTION_MAX} characters`).optional(),
  // Shop logo / photo, shown as the round avatar. Initials when missing.
  logoUrl: z.url().optional(),
  currency: currencySchema,
  labelLanguage: labelLanguageSchema,
  contact: contactSchema,
  // Missing on stores created before themes existed → DEFAULT_THEME.
  theme: themeSchema.optional(),
  // Missing on stores created before restock existed → DEFAULT_RESTOCK.
  restock: restockSettingsSchema.optional(),
  // Missing on stores created before pickup/delivery existed → DEFAULT_FULFILLMENT.
  fulfillment: fulfillmentOfferSchema.optional(),
  // What prices are usually for, e.g. "kg" for a fruit stall. Products can
  // override it. Missing → "each" (DEFAULT_PRICE_UNIT).
  priceUnit: priceUnitSchema.optional(),
  paymentQrUrl: z.url().optional(),
  // Missing on stores created before shop types existed → "shop".
  shopType: shopTypeSchema.optional(),
  // Missing → no hours shown.
  hours: openingHoursSchema.optional(),
  // The seller's time zone when they saved the hours, so "open now" is right
  // wherever the customer is.
  timeZone: z.string().max(64).optional(),
  published: z.boolean(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export type Store = z.infer<typeof storeSchema>;

// What the public storefront is allowed to see.
export type PublicStore = Omit<Store, "ownerId">;

// Seller-editable fields (create form, settings).
export const storeInputSchema = storeSchema.pick({
  slug: true,
  name: true,
  tagline: true,
  currency: true,
  labelLanguage: true,
  contact: true,
  shopType: true,
});

export type StoreInput = z.infer<typeof storeInputSchema>;
