import type { CareRef } from "@/api/care-cases-api/types";

import NextLink from "next/link";
import { useTranslations } from "next-intl";

import { CareIcon } from "@/components/icons";

/**
 * "Care: {title}": where an entry, a report row or a note lives once it is in a care (rule 37).
 * It opens the care. The API only sends the `CareRef` when the viewer can open the care, so there
 * is nothing to hide here.
 */
export function CareChip({ care }: { care: CareRef }) {
  const t = useTranslations("Care");

  return (
    <NextLink
      aria-label={t("chipAria", { title: care.title })}
      className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-[12.5px] font-semibold text-accent-soft-foreground"
      href={`/care/${care.id}`}
      prefetch={false}
    >
      <CareIcon aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="truncate">{t("chip", { title: care.title })}</span>
    </NextLink>
  );
}
