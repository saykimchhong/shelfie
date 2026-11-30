"use client";

import { Trash2, UserX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ConfirmSheet, Stack, Text } from "@/components/ui";
import type { Store } from "@/domain/store";
import { useAuth, useSignedInUser } from "@/features/auth";
import { removeImages } from "@/features/media";
import { pluralize } from "@/lib/format";
import { storeUrlLabel } from "@/lib/site";
import { deleteStore, deleteStoresOf, useRefreshStorefront } from "./data";
import styles from "./DeleteSection.module.scss";

// The end of Edit store: delete the shop (and start a new one on the same
// sign-in) or the whole Shelfie account. Both ask for a tick first.
export function DeleteSection({ store, productCount }: { store: Store; productCount: number }) {
  const user = useSignedInUser();
  const { deleteAccount } = useAuth();
  const refreshStorefront = useRefreshStorefront();
  const router = useRouter();
  const [confirming, setConfirming] = useState<"shop" | "account" | null>(null);

  async function removeShop() {
    await removeImages(await deleteStore(store));
    await refreshStorefront(store.slug);
    router.replace("/dashboard");
  }

  async function removeAccount() {
    await deleteAccount(async () => {
      // Awaited: once the account is gone, the photos can't be deleted.
      await removeImages(await deleteStoresOf(user.uid));
      await refreshStorefront(store.slug);
    });
    router.replace("/");
  }

  return (
    <Stack gap={4}>
      <Text size="sm" tone="muted">
        Delete your shop to start again: you stay signed in and can make a new one straight away. Deleting your account
        also signs you out of Shelfie for good.
      </Text>
      <div className={styles.actions}>
        <Button variant="danger" icon={<Trash2 />} onClick={() => setConfirming("shop")}>
          Delete shop
        </Button>
        <Button variant="ghost" icon={<UserX />} onClick={() => setConfirming("account")}>
          Delete account
        </Button>
      </div>

      <ConfirmSheet
        open={confirming === "shop"}
        onClose={() => setConfirming(null)}
        title={`Delete ${store.name}?`}
        acknowledge="I understand this can't be undone"
        confirmLabel="Delete shop"
        confirmIcon={<Trash2 />}
        onConfirm={removeShop}
        errorMessage="Couldn't delete the shop. Try again."
      >
        This deletes your shop, its {pluralize(productCount, "product")} and every photo. {storeUrlLabel(store.slug)} stops
        working for customers and anyone can take the link. You stay signed in and can make a new shop.
      </ConfirmSheet>

      <ConfirmSheet
        open={confirming === "account"}
        onClose={() => setConfirming(null)}
        title="Delete your account?"
        acknowledge="I understand this can't be undone"
        confirmLabel="Delete account"
        confirmIcon={<UserX />}
        onConfirm={removeAccount}
        errorMessage="Couldn't delete your account. Pick the same Google account when asked, then try again."
      >
        This deletes your shop, everything in it, and your Shelfie account. Google will ask you to confirm it&apos;s you.
        Your Google account itself isn&apos;t touched.
      </ConfirmSheet>
    </Stack>
  );
}
