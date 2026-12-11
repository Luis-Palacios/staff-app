import type { Metadata } from "next";
import type {
  PrayerListParams,
  PrayerRequestList,
  PrayerTab,
} from "@/api/prayer-requests-api/types";
import type { Locale } from "@/lib/locale-shared";

import { buttonVariants } from "@heroui/react";
import { PlusIcon } from "@heroicons/react/24/outline";
import NextLink from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { PrayerFilters } from "./_components/prayer-filters";
import { PrayerList } from "./_components/prayer-list";
import { PrayerTabs } from "./_components/prayer-tabs";

import { ApiError } from "@/api/api-client";
import { getMe } from "@/api/members-api/client";
import {
  getPrayerCounts,
  listPrayerRequests,
} from "@/api/prayer-requests-api/client";
import { EmptyState } from "@/components/empty-state";
import { PrayerIcon } from "@/components/icons";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { getPermissions } from "@/lib/auth/get-permissions";
import { can } from "@/lib/auth/permissions";
import { getCareGroupOptions } from "@/lib/care-groups";
import { getChurchTimeZone, getChurchToday } from "@/lib/church-time";
import { formatCalendarSpan } from "@/lib/format-date";
import { settle } from "@/lib/settle";
import { parseTimelineQuery } from "@/lib/timeline-range";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Prayer");

  return { title: t("title") };
}

const TABS: readonly PrayerTab[] = [
  "praying",
  "answered",
  "needsUpdate",
  "all",
];

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * The Prayer page (prayer requests rules 22–26): four tabs with counts, filters and a row per
 * request the viewer can see. Tab, group (`group=<id>` or `none`), `mine=1`, `q`, and the
 * *Answered* range (`range`, `from`, `to`) are in the URL. Without `prayerRequest: view` the visitor
 * is sent home.
 */
export default async function PrayerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const permissions = await getPermissions();

  if (!can(permissions, { prayerRequest: ["view"] })) redirect("/");

  const [search, me, locale, t] = await Promise.all([
    searchParams,
    getMe(),
    getLocale() as Promise<Locale>,
    getTranslations("Prayer"),
  ]);
  const tab = TABS.find((key) => key === one(search.tab)) ?? "praying";
  const isElder = can(permissions, { prayerRequest: ["all"] });
  const mine = one(search.mine) === "1";
  const q = (one(search.q) ?? "").trim().slice(0, 200);
  const today = getChurchToday(await getChurchTimeZone());
  const { range } = parseTimelineQuery(search, today);
  // A group that is unknown or out of reach is ignored, so a stale link never errors.
  const groups = await getCareGroupOptions(isElder, me.leads).catch(() => null);
  const requested = one(search.group);
  const groupId = Number(requested);
  const knownGroupId =
    Number.isInteger(groupId) &&
    groupId > 0 &&
    (groups?.some((group) => group.id === groupId) ?? true)
      ? groupId
      : null;
  const noGroup = requested === "none";
  const filters = {
    ...(knownGroupId !== null && { groupId: knownGroupId }),
    ...(noGroup && { noGroup: true }),
    ...(mine && { mine: true }),
    ...(q && { q }),
  };
  const params: Omit<PrayerListParams, "cursor"> = {
    tab,
    ...filters,
    ...(tab === "answered" && { from: range.from, to: range.to }),
  };
  const everyGroup = { ...params };

  delete everyGroup.groupId;
  const [counts, { list, shown }] = await Promise.all([
    settle(getPrayerCounts(filters)),
    listPrayerRequests(params)
      .then((list) => ({ list, shown: params }))
      .catch(
        (
          error: unknown,
        ): Promise<{
          list: PrayerRequestList;
          shown: Omit<PrayerListParams, "cursor">;
        }> =>
          // A group the API refuses (404) falls back to every group, keeping the other filters,
          // and *Show more* and *Copy all* then ask for what's shown.
          error instanceof ApiError && error.status === 404 && knownGroupId
            ? listPrayerRequests(everyGroup).then((list) => ({
                list,
                shown: everyGroup,
              }))
            : Promise.reject(error),
      ),
  ]);
  const answeredTab = tab === "answered";
  const canCreate = can(permissions, { prayerRequest: ["create"] });
  const addLink = (className: string, label?: string) => (
    <NextLink aria-label={t("add")} className={className} href="/prayer/new">
      <PlusIcon aria-hidden="true" className="size-5" strokeWidth={2} />
      {label}
    </NextLink>
  );

  return (
    <>
      <StaffAppPageHeader
        actions={
          canCreate &&
          addLink(
            buttonVariants({
              className: "hidden gap-2 font-semibold md:inline-flex",
            }),
            t("add"),
          )
        }
        description={t("sub")}
        eyebrow={t("eyebrow")}
        title={t("title")}
      />
      <div className="flex flex-col gap-4">
        <PrayerTabs active={tab} counts={counts.ok ? counts.value : null} />
        <PrayerFilters
          groupValue={
            noGroup
              ? "none"
              : shown.groupId !== undefined
                ? String(shown.groupId)
                : "all"
          }
          groups={groups}
          isElder={isElder}
          mine={mine}
          q={q}
          range={range}
          showRange={answeredTab}
          today={today}
        />
        {!(list.items.length === 0) && (
          <p className="text-[13.5px] text-muted">{t(`hints.${tab}`)}</p>
        )}
        {list.items.length === 0 ? (
          <EmptyState
            icon={PrayerIcon}
            title={answeredTab ? t("empty.answeredTitle") : t("empty.title")}
          >
            {answeredTab ? t("empty.answeredBody") : t("empty.body")}
          </EmptyState>
        ) : (
          <PrayerList
            initialCursor={list.nextCursor}
            initialItems={list.items}
            params={shown}
            rangeKind={range.kind}
            rangeLabel={
              answeredTab
                ? formatCalendarSpan(range.from, range.to, locale)
                : ""
            }
          />
        )}
        <p className="text-[13px] text-muted">
          {t(isElder ? "foot.elder" : "foot.leader")}
        </p>
      </div>
      {canCreate &&
        addLink(
          "fixed bottom-5 right-4 z-30 inline-flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-[var(--shadow-float)] md:hidden",
        )}
    </>
  );
}
