import clsx from "clsx";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "../Button/Button";
import { Text } from "../Text/Text";
import styles from "./PageHeader.module.scss";

export type PageHeaderProps = {
  title: ReactNode;
  // One line under the title: what this screen is for.
  description?: ReactNode;
  // Where the back link goes, e.g. { href: "/dashboard", label: "My store" }.
  back?: { href: string; label: string };
  // A small button on the right of the title, like "New chat".
  action?: ReactNode;
  // Next to the title, e.g. a "Sample data" badge.
  badge?: ReactNode;
  className?: string;
};

// The top of every app screen: an optional back link, then the page title.
export function PageHeader({ title, description, back, action, badge, className }: PageHeaderProps) {
  return (
    <Reveal className={clsx(styles.header, className)}>
      {back ? (
        <ButtonLink href={back.href} variant="ghost" size="sm" icon={<ArrowLeft />} className={styles.back}>
          {back.label}
        </ButtonLink>
      ) : null}
      <div className={styles.row}>
        <div className={styles.titles}>
          <div className={styles.titleLine}>
            <Text as="h1" size="3xl">
              {title}
            </Text>
            {badge}
          </div>
          {description ? <Text tone="muted">{description}</Text> : null}
        </div>
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
    </Reveal>
  );
}
