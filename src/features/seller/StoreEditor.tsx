"use client";

import { Check, ImageOff, ImagePlus, QrCode, TriangleAlert } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { ThemeScope } from "@/components/theme/ThemeScope";
import {
  Badge,
  Button,
  Checkbox,
  EmptyState,
  PageHeader,
  Segmented,
  Stack,
  Surface,
  Text,
  TextArea,
  TextField,
} from "@/components/ui";
import { convertPrice, convertPrices, type Rates } from "@/domain/currency";
import type { OpeningHours } from "@/domain/hours";
import { sampleStorefront } from "@/domain/samples";
import {
  DEFAULT_FULFILLMENT,
  DEFAULT_RESTOCK,
  PAYMENT_QR_NAME,
  STORE_DESCRIPTION_MAX,
  storeInputSchema,
  storeSchema,
  type Currency,
  type FulfillmentOffer,
  type LabelLanguage,
  type PublicStore,
  type RestockSettings,
  type Store,
} from "@/domain/store";
import { DEFAULT_SHOP_TYPE, SHOP_TYPE_INFO, type ShopType } from "@/domain/shop";
import { DEFAULT_THEME, type Theme } from "@/domain/theme";
import { useSignedInUser } from "@/features/auth";
import { removeImage, saveStoreLogo, saveStorePaymentQr, useObjectUrl } from "@/features/media";
import { StorefrontView } from "@/features/storefront";
import { PhonePreview, ThemePicker } from "@/features/theme";
import { formatPrice, initials, pluralize } from "@/lib/format";
import { updateStore, useMyStore, useProducts, useRefreshStorefront } from "./data";
import { DeleteSection } from "./DeleteSection";
import { fetchRates } from "./rates";
import {
  CURRENCY_NAMES,
  CURRENCY_OPTIONS,
  FULFILLMENT_OPTIONS,
  LABEL_LANGUAGE_OPTIONS,
  MISSING_PRODUCT_OPTIONS,
  PHONE_PLACEHOLDER,
  SHOP_LANGUAGE_HINT,
} from "./options";
import { HoursEditor } from "./HoursEditor";
import { DashboardSkeleton } from "./SellerHome";
import { ShopTypePicker } from "./ShopTypePicker";
import styles from "./StoreEditor.module.scss";

export function StoreEditorPage() {
  const user = useSignedInUser();
  const store = useMyStore(user.uid);
  const router = useRouter();

  useEffect(() => {
    if (store.status === "ready" && !store.data) router.replace("/dashboard");
  }, [store.status, store.data, router]);

  if (store.status === "error") {
    return <EmptyState tone="berry" icon={<TriangleAlert />} title="Couldn't load your store" description={store.error?.message} />;
  }
  if (!store.data) return <DashboardSkeleton />;
  return <StoreEditor key={store.data.slug} store={store.data} />;
}

type Form = {
  name: string;
  tagline: string;
  description: string;
  whatsapp: string;
  line: string;
  currency: Currency;
  labelLanguage: LabelLanguage;
  theme: Theme;
  restock: RestockSettings;
  fulfillment: FulfillmentOffer;
  shopType: ShopType;
  hours: OpeningHours | null;
};

// The logo and payment QR are files, so they're tracked apart from the text fields.
type ImageChange = { kind: "kept" } | { kind: "new"; blob: Blob } | { kind: "removed" };

function toForm(store: Store): Form {
  return {
    name: store.name,
    tagline: store.tagline ?? "",
    description: store.description ?? "",
    whatsapp: store.contact.whatsapp ?? "",
    line: store.contact.line ?? "",
    currency: store.currency,
    labelLanguage: store.labelLanguage,
    theme: store.theme ?? DEFAULT_THEME,
    restock: store.restock ?? DEFAULT_RESTOCK,
    fulfillment: store.fulfillment ?? DEFAULT_FULFILLMENT,
    shopType: store.shopType ?? DEFAULT_SHOP_TYPE,
    hours: store.hours ?? null,
  };
}

const detailsSchema = storeInputSchema
  .pick({ name: true, tagline: true, currency: true, labelLanguage: true, contact: true })
  .extend({ description: storeSchema.shape.description });

type Errors = Partial<Record<"name" | "tagline" | "description" | "whatsapp" | "line" | "form", string>>;

function StoreEditor({ store }: { store: Store }) {
  const products = useProducts(store.slug);
  const refreshStorefront = useRefreshStorefront();
  const [saved, setSaved] = useState(() => toForm(store));
  const [form, setForm] = useState(saved);
  const [logo, setLogo] = useState<ImageChange>({ kind: "kept" });
  const [qr, setQr] = useState<ImageChange>({ kind: "kept" });
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  // Changing the currency converts the prices too, unless the seller unticks it.
  const [rates, setRates] = useState<Rates | null>(null);
  const [convert, setConvert] = useState(true);
  const currencyChanged = form.currency !== saved.currency;
  const priced = products.data.filter((product) => product.price !== null && product.price > 0);
  const converting = currencyChanged && convert && priced.length > 0;

  const newLogoUrl = useObjectUrl(logo.kind === "new" ? logo.blob : null);
  const logoUrl = logo.kind === "new" ? newLogoUrl : logo.kind === "kept" ? store.logoUrl : undefined;
  const newQrUrl = useObjectUrl(qr.kind === "new" ? qr.blob : null);
  const qrUrl = qr.kind === "new" ? newQrUrl : qr.kind === "kept" ? store.paymentQrUrl : undefined;

  const dirty = logo.kind !== "kept" || qr.kind !== "kept" || JSON.stringify(form) !== JSON.stringify(saved);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setJustSaved(false);
  };
  const changeCurrency = (currency: Currency) => {
    set("currency", currency);
    if (!rates) void fetchRates().then(setRates);
  };
  // A new type suggests its own layout and color; both stay changeable.
  const changeShopType = (shopType: ShopType) => {
    const type = SHOP_TYPE_INFO[shopType];
    setForm((current) => ({
      ...current,
      shopType,
      theme: { ...current.theme, template: type.template, accent: type.accent },
    }));
    setJustSaved(false);
  };
  const changeLogo = (next: ImageChange) => {
    setLogo(next);
    setJustSaved(false);
  };
  const changeQr = (next: ImageChange) => {
    setQr(next);
    setJustSaved(false);
  };

  // Live preview: the real products (or samples until there are some).
  const previewStore: PublicStore = {
    slug: store.slug,
    name: form.name || store.name,
    tagline: form.tagline || undefined,
    description: form.description.trim() || undefined,
    logoUrl: logoUrl ?? undefined,
    currency: form.currency,
    labelLanguage: form.labelLanguage,
    contact: { whatsapp: form.whatsapp || undefined, line: form.line || undefined },
    theme: form.theme,
    fulfillment: form.fulfillment,
    shopType: form.shopType,
    hours: form.hours ?? undefined,
    timeZone: store.timeZone,
    paymentQrUrl: qrUrl ?? undefined,
    published: store.published,
    createdAt: store.createdAt,
    updatedAt: store.updatedAt,
  };
  const usingSamples = products.status === "ready" && products.data.length === 0;
  const previewProducts = usingSamples
    ? sampleStorefront(form.labelLanguage, form.theme, form.shopType).products
    : converting && rates
      ? products.data.map((product) =>
          product.price === null
            ? product
            : { ...product, price: convertPrice(product.price, saved.currency, form.currency, rates) },
        )
      : products.data;

  async function save() {
    const parsed = detailsSchema.safeParse({
      name: form.name,
      tagline: form.tagline.trim() || undefined,
      description: form.description.trim() || undefined,
      currency: form.currency,
      labelLanguage: form.labelLanguage,
      contact: { whatsapp: form.whatsapp.trim() || undefined, line: form.line.trim() || undefined },
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.at(-1) as keyof Errors;
        next[key] ??= issue.message;
      }
      return setErrors(next);
    }
    if (!parsed.data.contact.whatsapp && !parsed.data.contact.line) {
      return setErrors({ whatsapp: "Add WhatsApp or LINE so customers can order" });
    }

    setErrors({});
    setSaving(true);
    try {
      const logoPatch =
        logo.kind === "new"
          ? { logoUrl: await saveStoreLogo(store, logo.blob) }
          : logo.kind === "removed"
            ? { logoUrl: undefined } // removes it
            : {};
      const qrPatch =
        qr.kind === "new"
          ? { paymentQrUrl: await saveStorePaymentQr(store, qr.blob) }
          : qr.kind === "removed"
            ? { paymentQrUrl: undefined } // removes it
            : {};
      const newPrices = converting
        ? convertPrices(products.data, saved.currency, form.currency, rates ?? (await fetchRates()))
        : [];
      // tagline/description are always sent: undefined removes them.
      await updateStore(
        store.slug,
        {
          ...parsed.data,
          tagline: parsed.data.tagline,
          description: parsed.data.description,
          theme: form.theme,
          restock: form.restock,
          fulfillment: form.fulfillment,
          shopType: form.shopType,
          // undefined removes the hours; the seller's zone makes "open now" right for every customer.
          hours: form.hours ?? undefined,
          ...(form.hours ? { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } : {}),
          ...logoPatch,
          ...qrPatch,
        },
        newPrices,
      );
      if (logo.kind !== "kept") removeImage(store.logoUrl);
      if (qr.kind !== "kept") removeImage(store.paymentQrUrl);
      await refreshStorefront(store.slug);
      setSaved(form);
      setLogo({ kind: "kept" });
      setQr({ kind: "kept" });
      setJustSaved(true);
    } catch (cause) {
      console.error(cause);
      setErrors({ form: "Couldn't save. Try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.page} data-wide>
      <PageHeader
        title="Edit store"
        description="How your shop looks, when it's open and how customers pay."
        back={{ href: "/dashboard", label: "My store" }}
      />

      <div className={styles.layout}>
        <Reveal className={styles.profile}>
          <Section title="Profile">
            <div className={styles.logoRow}>
              <span className={styles.logo}>
                {logoUrl ? <Image src={logoUrl} alt="" fill sizes="88px" className={styles.logoImage} /> : initials(form.name || store.name)}
              </span>
              <Stack gap={2} align="start">
                <label className={styles.upload}>
                  <ImagePlus aria-hidden />
                  {logoUrl ? "Change logo" : "Add logo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) changeLogo({ kind: "new", blob: file });
                      event.target.value = "";
                    }}
                  />
                </label>
                {logoUrl ? (
                  <Button variant="ghost" size="sm" icon={<ImageOff />} onClick={() => changeLogo({ kind: "removed" })}>
                    Remove
                  </Button>
                ) : (
                  <Text size="xs" tone="subtle">
                    Optional · a shop photo works too
                  </Text>
                )}
              </Stack>
            </div>
            <TextField label="Shop name" value={form.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
            <TextField
              label="Tagline"
              placeholder="Fresh groceries in Phnom Penh"
              value={form.tagline}
              onChange={(e) => set("tagline", e.target.value)}
              error={errors.tagline}
            />
            <TextArea
              label="About your shop (optional)"
              placeholder={"Family shop since 1998.\nOpen 7am–9pm · Delivery around Toul Kork"}
              maxLength={STORE_DESCRIPTION_MAX}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              error={errors.description}
            />
          </Section>
        </Reveal>

        <Reveal delay={0.04} className={styles.kind}>
          <Section title="Shop type">
            <Stack gap={2}>
              <ShopTypePicker value={form.shopType} onChange={changeShopType} />
              <Text size="xs" tone="subtle">
                Sets a matching look and layout, and adds what your shop needs to the cart.
              </Text>
            </Stack>
          </Section>
        </Reveal>

        <Reveal delay={0.06} className={styles.look}>
          {/* Scoped to the chosen color so the picker itself previews it. */}
          <ThemeScope accent={form.theme.accent}>
            <Section title="Look">
              <ThemePicker value={form.theme} onChange={(theme) => set("theme", theme)} />
            </Section>
          </ThemeScope>
        </Reveal>

        <Reveal delay={0.1} className={styles.preview}>
          <PhonePreview className={styles.phone}>
            <StorefrontView store={previewStore} products={previewProducts} embedded />
          </PhonePreview>
          {usingSamples ? <Badge tone="sun">Sample products</Badge> : null}
        </Reveal>

        <Reveal delay={0.14} className={styles.details}>
          <Section title="Language & orders">
            <Segmented label="Currency" options={CURRENCY_OPTIONS} value={form.currency} onChange={changeCurrency} />
            {currencyChanged && priced.length > 0 ? (
              <Stack gap={2}>
                <Checkbox
                  checked={convert}
                  onChange={setConvert}
                  label={`Change my ${pluralize(priced.length, "price")} to ${CURRENCY_NAMES[form.currency]}`}
                />
                <Text size="sm" tone="muted">
                  {!convert
                    ? `Prices keep their numbers: ${formatPrice(priced[0].price!, saved.currency)} becomes ${formatPrice(priced[0].price!, form.currency)}.`
                    : rates
                      ? `At today's rate, rounded: ${formatPrice(priced[0].price!, saved.currency)} becomes ${formatPrice(convertPrice(priced[0].price!, saved.currency, form.currency, rates), form.currency)}. You can still change any price after.`
                      : "Getting today's rate…"}
                </Text>
              </Stack>
            ) : null}
            <Segmented
              label="Shop language"
              options={LABEL_LANGUAGE_OPTIONS}
              value={form.labelLanguage}
              onChange={(v) => set("labelLanguage", v)}
              hint={
                form.labelLanguage === saved.labelLanguage
                  ? SHOP_LANGUAGE_HINT
                  : "New products get names in this language. Products you already have keep theirs: edit one to change it."
              }
            />
            <TextField
              label="WhatsApp"
              type="tel"
              inputMode="tel"
              placeholder={PHONE_PLACEHOLDER[form.currency]}
              value={form.whatsapp}
              onChange={(e) => set("whatsapp", e.target.value)}
              error={errors.whatsapp}
            />
            <TextField
              label="LINE ID"
              placeholder="@yourshop"
              value={form.line}
              onChange={(e) => set("line", e.target.value)}
              error={errors.line}
              autoCapitalize="none"
            />
            <Segmented
              label="Customers get orders by"
              options={FULFILLMENT_OPTIONS}
              value={form.fulfillment}
              onChange={(v) => set("fulfillment", v)}
            />
          </Section>
        </Reveal>

        <Reveal delay={0.15} className={styles.hours}>
          <Section title="Opening hours">
            <HoursEditor value={form.hours} onChange={(hours) => set("hours", hours)} />
          </Section>
        </Reveal>

        <Reveal delay={0.16} className={styles.payment}>
          <Section title="Payment">
            <div className={styles.qrRow}>
              <span className={`${styles.qr} ${qrUrl ? styles.qrFilled : ""}`}>
                {qrUrl ? (
                  <Image src={qrUrl} alt="Your payment QR" fill sizes="120px" unoptimized className={styles.qrImage} />
                ) : (
                  <QrCode aria-hidden />
                )}
              </span>
              <Stack gap={2} align="start">
                <label className={styles.upload}>
                  <ImagePlus aria-hidden />
                  {qrUrl ? "Change QR" : `Add ${PAYMENT_QR_NAME[form.currency]}`}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) changeQr({ kind: "new", blob: file });
                      event.target.value = "";
                    }}
                  />
                </label>
                {qrUrl ? (
                  <Button variant="ghost" size="sm" icon={<ImageOff />} onClick={() => changeQr({ kind: "removed" })}>
                    Remove
                  </Button>
                ) : null}
                <Text size="xs" tone="subtle">
                  Optional · customers see it in their cart. Shelfie never takes payments.
                </Text>
              </Stack>
            </div>
          </Section>
        </Reveal>

        <Reveal delay={0.18} className={styles.restock}>
          <Section title="Restock">
            <Stack gap={2}>
              <Segmented
                label="Products missing when you restock a shelf"
                options={MISSING_PRODUCT_OPTIONS}
                value={form.restock.missing}
                onChange={(missing) => set("restock", { missing })}
              />
              <Text size="xs" tone="subtle">
                You can still change each one before saving.
              </Text>
            </Stack>
          </Section>
        </Reveal>

        {/* Last, away from everyday settings: it deletes everything. */}
        <Reveal delay={0.2} className={styles.danger}>
          <Section title="Delete shop or account">
            <DeleteSection store={store} productCount={products.data.length} />
          </Section>
        </Reveal>
      </div>

      <div className={styles.saveBar}>
        {errors.form ? (
          <Text size="sm" tone="danger" role="alert">
            {errors.form}
          </Text>
        ) : justSaved ? (
          <Badge tone="success" icon={<Check />}>
            Saved
          </Badge>
        ) : (
          <span />
        )}
        <Button size="lg" onClick={save} loading={saving} disabled={!dirty}>
          Save changes
        </Button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Surface as="section" padding="lg" radius="xl">
      <Stack gap={5}>
        <Text as="h2" size="lg" weight={700}>
          {title}
        </Text>
        {children}
      </Stack>
    </Surface>
  );
}
