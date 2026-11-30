"use client";

import { Brush, ImageOff, ImagePlus, Plus, Trash2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button, Segmented, Sheet, Spinner, Switch, TextField, Thumb } from "@/components/ui";
import {
  parseOptions,
  SHELF_NAME_MAX,
  unitOf,
  type PriceUnit,
  type Product,
  type ProductInput,
} from "@/domain/product";
import { canonicalShelf } from "@/domain/shelf";
import { LANGUAGE_NAMES, type Store } from "@/domain/store";
import { generateProductPhoto, removeImage, saveProductImage, urlToBlob, useObjectUrl } from "@/features/media";
import { addProducts, deleteProduct, updateProduct, useRefreshStorefront } from "./data";
import { PRICE_UNIT_OPTIONS } from "./options";
import styles from "./ProductEditor.module.scss";

// `product === null` → adding a new product by hand.
export function ProductEditor({
  open,
  onClose,
  store,
  product,
  shelves,
}: {
  open: boolean;
  onClose: () => void;
  store: Store;
  product: Product | null;
  // The store's shelves, offered as suggestions.
  shelves: readonly string[];
}) {
  return (
    <Sheet open={open} onClose={onClose} title={product ? "Edit product" : "Add product"}>
      {/* Keyed so the form resets for each product. */}
      <EditorForm key={product?.id ?? "new"} store={store} product={product} shelves={shelves} onDone={onClose} />
    </Sheet>
  );
}

type PhotoState =
  | { kind: "kept" } // unchanged: whatever product.imageUrl is
  // source: the photo an AI photo was made from, so another tap starts from it
  // again instead of stacking the effect on its own output.
  | { kind: "new"; blob: Blob; source?: Blob }
  | { kind: "removed" };

function EditorForm({
  store,
  product,
  shelves,
  onDone,
}: {
  store: Store;
  product: Product | null;
  shelves: readonly string[];
  onDone: () => void;
}) {
  const refreshStorefront = useRefreshStorefront();
  const shelfListId = useId();
  const [name, setName] = useState(product?.name ?? "");
  const [localName, setLocalName] = useState(product?.localName ?? "");
  const [price, setPrice] = useState(product?.price != null ? String(product.price) : "");
  const [unit, setUnit] = useState<PriceUnit>(unitOf(product ?? {}, store.priceUnit));
  const [category, setCategory] = useState(product?.category ?? "");
  const [localCategory, setLocalCategory] = useState(product?.localCategory ?? "");
  const [shelf, setShelf] = useState(product?.shelf ?? "");
  const [inStock, setInStock] = useState(product?.inStock ?? true);
  const [sizes, setSizes] = useState(product?.sizes?.join(", ") ?? "");
  const [colors, setColors] = useState(product?.colors?.join(", ") ?? "");
  // Always there for fashion; one tap away for other shops (drink sizes, cake sizes).
  const [showOptions, setShowOptions] = useState(
    store.shopType === "fashion" || Boolean(product?.sizes?.length || product?.colors?.length),
  );
  const [photo, setPhoto] = useState<PhotoState>({ kind: "kept" });
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const newPhotoUrl = useObjectUrl(photo.kind === "new" ? photo.blob : null);
  const photoUrl = photo.kind === "new" ? newPhotoUrl : photo.kind === "kept" ? product?.imageUrl : undefined;

  async function makeAiPhoto() {
    setGenerating(true);
    setError(null);
    try {
      // Reading a saved photo back needs the bucket's CORS setting (cors.json).
      const frame = photo.kind === "new" ? (photo.source ?? photo.blob) : photoUrl ? await urlToBlob(photoUrl) : null;
      const blob = await generateProductPhoto({ name: name || "Product", frame });
      setPhoto({ kind: "new", blob, source: frame ?? undefined });
    } catch (cause) {
      console.error(cause);
      setError("Couldn't make the photo. Try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return setError("Give it a name");

    const amount = price.trim() === "" ? null : Number(price.replace(/[^0-9.]/g, ""));
    if (amount !== null && !Number.isFinite(amount)) return setError("Price should be a number");

    setSaving(true);
    setError(null);
    try {
      const fields: ProductInput = {
        name: name.trim(),
        localName: localName.trim() || undefined,
        price: amount,
        // Same as the shop's default → follow it (so changing the default moves it too).
        unit,
        category: category.trim() || undefined,
        localCategory: localCategory.trim() || undefined,
        shelf: canonicalShelf(shelf, shelves) || undefined,
        inStock,
        // Empty → undefined, which removes them.
        sizes: parseOptions(sizes).length > 0 ? parseOptions(sizes) : undefined,
        colors: parseOptions(colors).length > 0 ? parseOptions(colors) : undefined,
      };
      const imageUrl =
        photo.kind === "new" ? await saveProductImage(store, photo.blob) : photo.kind === "removed" ? undefined : null;

      if (product) {
        // imageUrl: null = leave as is; undefined = remove; string = replace.
        await updateProduct(store.slug, product.id, imageUrl === null ? fields : { ...fields, imageUrl });
        if (imageUrl !== null) removeImage(product.imageUrl);
      } else {
        await addProducts(store.slug, [{ ...fields, imageUrl: imageUrl ?? undefined }], Date.now());
      }
      await refreshStorefront(store.slug);
      onDone();
    } catch (cause) {
      console.error(cause);
      setError("Couldn't save. Try again.");
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!product) return;
    if (!confirmDelete) return setConfirmDelete(true);
    setSaving(true);
    await deleteProduct(store.slug, product.id);
    removeImage(product.imageUrl);
    await refreshStorefront(store.slug);
    onDone();
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.photoRow}>
        <div className={styles.photo}>
          <Thumb label={name || "?"} src={photoUrl ?? undefined} size={120} />
          {generating ? (
            <span className={styles.busy}>
              <Spinner size={24} label="Making photo" />
            </span>
          ) : null}
        </div>
        <div className={styles.photoActions}>
          <label className={styles.upload}>
            <ImagePlus aria-hidden />
            {photoUrl ? "Replace" : "Upload"}
            <input
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) setPhoto({ kind: "new", blob: file });
                event.target.value = "";
              }}
            />
          </label>
          <Button variant="soft" size="sm" icon={<Brush />} onClick={makeAiPhoto} disabled={generating}>
            Clean photo
          </Button>
          {photoUrl ? (
            <Button variant="ghost" size="sm" icon={<ImageOff />} onClick={() => setPhoto({ kind: "removed" })}>
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} required />
      <TextField
        label={store.labelLanguage === "en" ? "Name in another script" : `Name in ${LANGUAGE_NAMES[store.labelLanguage]}`}
        hint={store.labelLanguage === "en" ? "As printed on the pack" : "As printed, or how you say it"}
        value={localName}
        onChange={(event) => setLocalName(event.target.value)}
      />
      <div className={styles.pair}>
        <TextField
          label="Price"
          prefix={store.currency}
          inputMode="decimal"
          placeholder="Ask"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <TextField label="Category" value={category} onChange={(event) => setCategory(event.target.value)} />
      </div>
      {store.labelLanguage !== "en" ? (
        <TextField
          label={`Category in ${LANGUAGE_NAMES[store.labelLanguage]}`}
          value={localCategory}
          onChange={(event) => setLocalCategory(event.target.value)}
        />
      ) : null}
      <Segmented label="Price per" options={PRICE_UNIT_OPTIONS} value={unit} onChange={setUnit} />
      {showOptions ? (
        <div className={styles.pair}>
          <TextField
            label="Sizes"
            placeholder="S, M, L or 38, 39, 40"
            hint="Comma between each"
            value={sizes}
            onChange={(event) => setSizes(event.target.value)}
          />
          <TextField
            label="Colours"
            placeholder="Black, White"
            value={colors}
            onChange={(event) => setColors(event.target.value)}
          />
        </div>
      ) : (
        <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setShowOptions(true)} className={styles.addOptions}>
          Add sizes or colours
        </Button>
      )}
      <TextField
        label="Shelf"
        placeholder="e.g. Drinks"
        maxLength={SHELF_NAME_MAX}
        value={shelf}
        onChange={(event) => setShelf(event.target.value)}
        list={shelves.length > 0 ? shelfListId : undefined}
      />
      {shelves.length > 0 ? (
        <datalist id={shelfListId}>
          {shelves.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      ) : null}
      <Switch checked={inStock} onChange={setInStock} label="In stock" showLabel />

      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}

      <div className={styles.actions}>
        {product ? (
          <Button variant="danger" icon={<Trash2 />} onClick={handleDelete} disabled={saving}>
            {confirmDelete ? "Sure?" : "Delete"}
          </Button>
        ) : null}
        <Button type="submit" size="lg" className={styles.save} loading={saving} disabled={generating}>
          {product ? "Save" : "Add"}
        </Button>
      </div>
    </form>
  );
}
