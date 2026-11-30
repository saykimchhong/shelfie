"use client";

import clsx from "clsx";
import { MessageCircle } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui";
import { useWords } from "./language";
import type { OrderSummary } from "./order";
import styles from "./OrderButtons.module.scss";

// WhatsApp / LINE in their own brand colors: recognisable without extra words.
// With `onChoose`, they open the cart (where the customer picks pickup or
// delivery) instead of sending straight away.
export function OrderButtons({
  summary,
  block,
  className,
  onChoose,
  onSend,
}: {
  summary: OrderSummary;
  block?: boolean;
  className?: string;
  onChoose?: () => void;
  // The customer followed a link out to WhatsApp or LINE.
  onSend?: () => void;
}) {
  const words = useWords();
  if (onChoose) {
    return (
      <div className={clsx(styles.buttons, block && styles.block, className)}>
        {summary.lineHref ? (
          <Button className={styles.line} aria-label={words.orderOnLine} aria-haspopup="dialog" onClick={onChoose}>
            LINE
          </Button>
        ) : null}
        {summary.whatsappHref ? (
          <Button icon={<MessageCircle />} className={styles.whatsapp} aria-haspopup="dialog" onClick={onChoose}>
            {words.order}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className={clsx(styles.buttons, block && styles.block, className)}>
      {summary.lineHref ? (
        <ButtonLink
          href={summary.lineHref}
          target="_blank"
          rel="noreferrer"
          className={styles.line}
          aria-label={words.orderOnLine}
          onClick={onSend}
        >
          LINE
        </ButtonLink>
      ) : null}
      {summary.whatsappHref ? (
        <ButtonLink
          href={summary.whatsappHref}
          target="_blank"
          rel="noreferrer"
          icon={<MessageCircle />}
          className={styles.whatsapp}
          onClick={onSend}
        >
          {words.order}
        </ButtonLink>
      ) : null}
    </div>
  );
}
