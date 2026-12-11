import { useTranslations } from "next-intl";

import { StatusBadge } from "@/components/status-badge";

/** The *Banned* chip. Only a platform admin can read the ban state, so for anyone else `banned` is
 *  `null` and nothing shows. */
export function UserStatusChips({ banned }: { banned: boolean | null }) {
  const t = useTranslations("UserStatus");

  if (!banned) return null;

  return <StatusBadge tone="danger">{t("banned")}</StatusBadge>;
}
