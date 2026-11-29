"use client";

import { ChevronRight, ExternalLink, ListX, MessageCircle, PackagePlus, Palette, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Reveal, Stagger } from "@/components/motion/Reveal";
import { ThemeScope } from "@/components/theme/ThemeScope";
import {
  Badge,
  Button,
  ButtonLink,
  ConfirmSheet,
  EmptyState,
  Skeleton,
  Stack,
  Surface,
  Switch,
  Text,
} from "@/components/ui";
import { unitOf, type Product } from "@/domain/product";
import { shelvesOf } from "@/domain/shelf";
import type { Store } from "@/domain/store";
import { DEFAULT_THEME } from "@/domain/theme";
import { removeImage } from "@/features/media";
import { initials, pluralize } from "@/lib/format";
import { storeUrl, storeUrlLabel } from "@/lib/site";
import { deleteAllProducts, updateProduct, updateStore, useProducts, useRefreshStorefront } from "./data";
import { ProductEditor } from "./ProductEditor";
import { ProductRow } from "./ProductRow";
import { QrCodeButton } from "./QrCodeButton";
import { ShareLinkButton } from "./ShareLinkButton";
import styles from "./StoreOverview.module.scss";

// Which product the editor sheet is showing: one to edit, or "new" to add.
type Editing = { product: Product | null } | null;

export function StoreOverview({ store }: { store: Store }) {
  const products = useProducts(store.slug);
  const refreshStorefront = useRefreshStorefront();
  const [publishing, setPublishing] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [clearing, setClearing] = useState(false);
  const linkLabel = storeUrlLabel(store.slug);
  const linkHost = linkLabel.slice(0, linkLabel.length - store.slug.length - 1);

  async function clearProducts() {
    const photos = await deleteAllProducts(store.slug);
    photos.forEach(removeImage);
    await refreshStorefront(store.slug);
  }

  async function setPublished(published: boolean) {
    setPublishing(true);
    try {
      await updateStore(store.slug, { published });
      await refreshStorefront(store.slug);
    } finally {
      setPublishing(false);
    }
  }

  async function setInStock(product: Product, inStock: boolean) {
    await updateProduct(store.slug, product.id, { inStock });
    await refreshStorefront(store.slug);
  }

  return (
    <Stack gap={6}>
      <Reveal>
        <Surface tone="brand" padding="lg" radius="xl" className={styles.hero}>
          <Stack gap={4}>
            <Stack direction="row" align="center" gap={3}>
              {/* The shop's badge as customers see it: its logo, or initials in its own colour. */}
              <ThemeScope accent={(store.theme ?? DEFAULT_THEME).accent} className={styles.logo} aria-hidden>
                {store.logoUrl ? (
                  <Image src={store.logoUrl} alt="" fill sizes="56px" className={styles.logoImage} />
                ) : (
                  initials(store.name)
                )}
              </ThemeScope>
              <Stack gap={1} className={styles.identity}>
                <Text as="h1" size="2xl" clamp={2}>
                  {store.name}
                </Text>
                <a href={storeUrl(store.slug)} target="_blank" rel="noreferrer" className={styles.link}>
                  {/* The long site address gives way, so the shop's own part always shows. */}
                  <span className={styles.host}>{linkHost}</span>
                  <span className={styles.slug}>/{store.slug}</span>
                  <ExternalLink aria-hidden />
                </a>
              </Stack>
            </Stack>
            <Stack direction="row" justify="between" align="center" gap={3} wrap>
              <Switch
                checked={store.published}
                onChange={setPublished}
                disabled={publishing}
                label={store.published ? "Visible to customers" : "Hidden from customers"}
                showLabel
              />
              <Stack direction="row" gap={2} wrap>
                <ButtonLink href="/dashboard/edit" variant="soft" size="sm" icon={<Palette />}>
                  Edit store
                </ButtonLink>
                <ShareLinkButton url={storeUrl(store.slug)} title={store.name} />
                <QrCodeButton
                  url={storeUrl(store.slug)}
                  linkLabel={storeUrlLabel(store.slug)}
                  shopName={store.name}
                  slug={store.slug}
                />
              </Stack>
            </Stack>
          </Stack>
        </Surface>
      </Reveal>

      <Reveal delay={0.08}>
        <ButtonLink href="/dashboard/capture" size="lg" block icon={<PackagePlus />} className={styles.addProducts}>
          Add or restock products
        </ButtonLink>
      </Reveal>

      <Reveal delay={0.12}>
        <Link href="/dashboard/assistant" className={styles.assistant}>
          <span className={styles.assistantIcon}>
            <MessageCircle aria-hidden />
          </span>
          <span className={styles.assistantText}>
            <strong>Chat with your assistant</strong>
            <span>Say what changed, or ask about your products</span>
          </span>
          <ChevronRight aria-hidden className={styles.assistantArrow} />
        </Link>
      </Reveal>

      <Reveal delay={0.16}>
        <section aria-labelledby="products-title">
          <Stack direction="row" justify="between" align="center" className={styles.listHeader}>
            <Stack direction="row" align="center" gap={2}>
              <Text as="h2" size="lg" weight={700} id="products-title">
                Products
              </Text>
              {products.status === "ready" ? <Badge tone="brand">{products.data.length}</Badge> : null}
            </Stack>
            <Button variant="soft" size="sm" icon={<Plus />} onClick={() => setEditing({ product: null })}>
              Add
            </Button>
          </Stack>

          {products.status === "loading" ? (
            <Stack gap={2}>
              {[0, 1, 2].map((key) => (
                <Skeleton key={key} height={56} radius="var(--radius-md)" />
              ))}
            </Stack>
          ) : products.data.length === 0 ? (
            <EmptyState
              icon={<PackagePlus />}
              title="No products yet"
              description="Use a video, photos or a typed list. We'll list everything for you."
            />
          ) : (
            <Stagger as="ul" className={styles.list}>
              {products.data.map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  currency={store.currency}
                  unit={unitOf(product, store.priceUnit)}
                  onOpen={() => setEditing({ product })}
                  onToggleStock={(inStock) => setInStock(product, inStock)}
                />
              ))}
            </Stagger>
          )}

          {/* At the end of the list, away from everyday buttons: it deletes everything. */}
          {products.data.length > 0 ? (
            <div className={styles.clearAll}>
              <Button variant="ghost" size="sm" icon={<ListX />} onClick={() => setClearing(true)}>
                Clear all products
              </Button>
            </div>
          ) : null}
        </section>
      </Reveal>

      {products.status === "error" ? (
        <Text size="sm" tone="danger" align="center">
          Couldn&apos;t load products: {products.error?.message}
        </Text>
      ) : null}

      <ProductEditor
        open={editing !== null}
        onClose={() => setEditing(null)}
        store={store}
        product={editing?.product ?? null}
        shelves={shelvesOf(products.data)}
      />

      <ConfirmSheet
        open={clearing}
        onClose={() => setClearing(false)}
        title="Clear all products?"
        acknowledge="I understand this can't be undone"
        confirmLabel={`Delete ${pluralize(products.data.length, "product")}`}
        confirmIcon={<Trash2 />}
        onConfirm={clearProducts}
        errorMessage="Couldn't clear the products. Try again."
      >
        This deletes every product and its photo, for you and your customers. Your store link, details and look stay
        as they are.
      </ConfirmSheet>
    </Stack>
  );
}
