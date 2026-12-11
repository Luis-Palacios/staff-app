import type { Metadata } from "next";
import type { PeopleToCheckOn, ReasonKind } from "@/api/insights-api/types";

import { CheckCircleIcon, FunnelIcon } from "@heroicons/react/24/outline";
import { buttonVariants } from "@heroui/react";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";

import { CheckedOnSection } from "./_components/checked-on-section";
import { PeopleFilters } from "./_components/people-filters";
import { PersonRow } from "./_components/person-row";

import { ApiError } from "@/api/api-client";
import { getPeopleToCheckOn } from "@/api/insights-api/client";
import { REASON_KINDS } from "@/api/insights-api/types";
import { getMe } from "@/api/members-api/client";
import { EmptyState } from "@/components/empty-state";
import { card } from "@/components/primitives";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import {
  getPermissions,
  hasPermission,
  requirePermission,
} from "@/lib/auth/get-permissions";
import { getSmallGroupAccess } from "@/lib/auth/permissions";
import { pageTitle } from "@/lib/page-title";
import { getCareGroupOptions } from "@/lib/care-groups";
import { getChurchTimeZone, getChurchToday } from "@/lib/church-time";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PeopleToCheckOn");

  return pageTitle(await hasPermission({ smallGroups: ["view"] }), t("title"));
}

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** A 404 whose `detail` names the group: `groupId` is out of reach or unknown. */
function isUnknownGroup(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 404 &&
    JSON.stringify(error.body ?? "")
      .toLowerCase()
      .includes("group")
  );
}

/**
 * People to check on (insights spec rules 12 to 16): who may need a call or a visit, open rows
 * first and a collapsed *Checked on* section after them. The group (`?groupId=`) and the reasons
 * (`?reason=`, repeatable) live in the URL; the API filters the group, this page the reasons (the
 * API has no reason parameter). A group outside the viewer's reach falls back to every group.
 */
export default async function PeopleToCheckOnPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission({ smallGroups: ["view"] });

  const [search, permissions, me, t] = await Promise.all([
    searchParams,
    getPermissions(),
    getMe(),
    getTranslations("PeopleToCheckOn"),
  ]);
  const isElder = getSmallGroupAccess(permissions) === "full";
  // A failed groups read hides the picker, not the page.
  const groups = await getCareGroupOptions(isElder, me.leads).catch(() => null);
  const requestedGroup = Number(one(search.groupId));
  // An unknown or out-of-reach group in the URL is ignored, so a stale link never errors (an
  // empty `?groupId=` reads as 0, which is no group).
  const groupId =
    Number.isInteger(requestedGroup) &&
    requestedGroup > 0 &&
    (groups?.some((group) => group.id === requestedGroup) ?? true)
      ? requestedGroup
      : null;
  const rawReasons = search.reason;
  const reasons = REASON_KINDS.filter((kind) =>
    (Array.isArray(rawReasons) ? rawReasons : [rawReasons]).includes(kind),
  );
  let data: PeopleToCheckOn;
  let effectiveGroup = groupId;

  try {
    data = await getPeopleToCheckOn({ groupId: groupId ?? undefined });
  } catch (error) {
    if (groupId === null || !isUnknownGroup(error)) throw error;

    effectiveGroup = null;
    data = await getPeopleToCheckOn();
  }

  const today = getChurchToday(await getChurchTimeZone());
  const matches = (item: PeopleToCheckOn["items"][number]) =>
    reasons.length === 0 ||
    item.reasons.some((reason) => reasons.includes(reason.kind));
  const open = data.items.filter((item) => item.checkedOn === null);
  const checked = data.items.filter((item) => item.checkedOn !== null);
  const openShown = open.filter(matches);
  const checkedShown = checked.filter(matches);
  // How many open rows each chip would show in the chosen group.
  const counts = Object.fromEntries(
    REASON_KINDS.map((kind) => [
      kind,
      open.filter((item) => item.reasons.some((reason) => reason.kind === kind))
        .length,
    ]),
  ) as Record<ReasonKind, number>;
  const filtered = effectiveGroup !== null || reasons.length > 0;

  return (
    <>
      <StaffAppPageHeader
        breadcrumbs={[
          { href: "/dashboard/people", labelKey: "dashboardPeople" },
        ]}
        description={t("description")}
        title={t("title")}
      />
      <PeopleFilters
        counts={counts}
        groupId={effectiveGroup}
        groups={groups}
        isElder={isElder}
        reasons={reasons}
      />
      {openShown.length > 0 ? (
        <section
          aria-label={t("title")}
          className={card({ className: "overflow-hidden" })}
          id="people-list"
        >
          <ul>
            {openShown.map((item, index) => (
              <PersonRow
                key={`${item.person.kind}:${item.person.id}`}
                first={index === 0}
                item={item}
                today={today}
              />
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState
          action={
            filtered && (
              <NextLink
                className={buttonVariants({
                  variant: "outline",
                  className: "h-11 font-semibold text-heading",
                })}
                href="/dashboard/people"
              >
                {t("clear")}
              </NextLink>
            )
          }
          className="max-w-[560px]"
          icon={filtered ? FunnelIcon : CheckCircleIcon}
          title={t(filtered ? "emptyFiltered" : "empty")}
        />
      )}
      {checkedShown.length > 0 && (
        <CheckedOnSection
          hint={t("checkedHint")}
          title={t("checkedTitle", { count: checkedShown.length })}
        >
          <ul>
            {checkedShown.map((item, index) => (
              <PersonRow
                key={`${item.person.kind}:${item.person.id}`}
                first={index === 0}
                item={item}
                today={today}
              />
            ))}
          </ul>
        </CheckedOnSection>
      )}
    </>
  );
}
