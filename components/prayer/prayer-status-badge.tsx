import type { PrayerStatus } from "@/api/prayer-requests-api/types";

import NextLink from "next/link";
import { useTranslations } from "next-intl";

import { StatusBadge } from "@/components/status-badge";
import { PRAYER_STATUS_BADGE, prayerHref } from "@/lib/prayer";

/** The request's status as a dot and a word (praying, answered, no longer needed). */
export function PrayerStatusBadge({
  status,
  className,
}: {
  status: PrayerStatus;
  className?: string;
}) {
  const t = useTranslations("Prayer");
  const { tone, variant } = PRAYER_STATUS_BADGE[status];

  return (
    <StatusBadge className={className} tone={tone} variant={variant}>
      {t(`status.${status}`)}
    </StatusBadge>
  );
}

/**
 * The pill on a report's prayer item (rule 21): the request's status, linking to it. Only for
 * viewers who can see the request: the API sends `prayerRequest: null` to everyone else.
 */
export function PrayerPill({
  request,
}: {
  request: { id: number; status: PrayerStatus };
}) {
  const t = useTranslations("Prayer");

  return (
    <NextLink
      aria-label={t("pillAria", { status: t(`status.${request.status}`) })}
      className="ml-1.5 inline-flex rounded-full align-[1px] hover:opacity-80"
      href={prayerHref(request.id)}
    >
      <PrayerStatusBadge status={request.status} />
    </NextLink>
  );
}
