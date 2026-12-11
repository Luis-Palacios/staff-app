import type { Metadata } from "next";
import type {
  CareCaseDetail,
  CareVisibility,
} from "@/api/care-cases-api/types";
import type { CareLogCare } from "@/components/care/care-log-form";
import type { Locale } from "@/lib/locale-shared";
import type { ReactNode } from "react";

import {
  ClockIcon,
  ExclamationTriangleIcon,
  LockClosedIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { getLocale, getTranslations } from "next-intl/server";

import { CareActionsBar } from "./_components/care-actions-bar";
import { CareStream } from "./_components/care-stream";
import { EditCareButton } from "./_components/edit-care-button";
import { MarkCareRead } from "./_components/mark-care-read";
import { OwnersCard } from "./_components/owners-card";

import { ApiError } from "@/api/api-client";
import { getCare } from "@/api/care-cases-api/client";
import { getMe } from "@/api/members-api/client";
import { card } from "@/components/primitives";
import { SourceLine } from "@/components/report-timeline/timeline-care-row";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { StatusBadge } from "@/components/status-badge";
import { getPermissions, requirePermission } from "@/lib/auth/get-permissions";
import { can } from "@/lib/auth/permissions";
import { careStatusBadge, CHECK_IN_TONE } from "@/lib/care-format";
import {
  churchDateOf,
  getChurchTimeZone,
  getChurchToday,
} from "@/lib/church-time";
import {
  formatCalendarShortDate,
  formatCalendarShortWeekdayDate,
} from "@/lib/format-date";
import { formatListParts } from "@/lib/format-list";
import { personHref } from "@/lib/person-href";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Care");

  return { title: t("title") };
}

const VISIBILITY_ICON: Record<CareVisibility, typeof LockClosedIcon> = {
  private: LockClosedIcon,
  peoplesLeaders: LockClosedIcon,
  allLeaders: UsersIcon,
};

/**
 * A care's page (care spec rules 17 and 40): who it is about and its status, what is going on, the
 * prayer line, the updates (care log entries and what happened to the care) and, beside them, the
 * check-in, the owners and who can see it. Someone who can't open it (or an unknown id) gets the
 * same not-found page.
 */
export default async function CareDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission({ care: ["view"] });

  const { id: rawId } = await params;

  // "0", and digits too long to be an exact number, are not a care's id.
  const careId = Number(rawId);

  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(careId) || careId <= 0) {
    notFound();
  }

  const [permissions, care, me, t, tCare, locale] = await Promise.all([
    getPermissions(),
    getCare(careId).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 404) notFound();

      throw error;
    }),
    getMe(),
    getTranslations("Care.detail"),
    getTranslations("Care"),
    getLocale(),
  ]);

  if (!care.canOpen) notFound();

  const typedLocale = locale as Locale;
  const timeZone = await getChurchTimeZone();
  const today = getChurchToday(timeZone);
  const closed = care.status === "closed";
  const status = careStatusBadge(care.status);
  const VisIcon = VISIBILITY_ICON[care.visibility];
  const viewerMemberId = me.member?.id ?? null;
  const suggestedDays =
    care.status === "closed"
      ? null
      : care.checkInSuggestionDays[care.urgent ? "urgent" : care.status];
  // A closed care still takes updates (rule 31), only without the check-in box (`suggestedDays` null).
  const logCare: CareLogCare = {
    id: care.id,
    title: care.title,
    people: care.people.flatMap((person) => {
      const id = person.memberId ?? person.guestId;

      return id === null
        ? []
        : [
            {
              type: person.memberId !== null ? "member" : "guest",
              id,
              name: person.name,
            } as const,
          ];
    }),
    visibilityLabel: tCare(`visibility.${care.visibility}`),
    canManage: care.canManage,
    urgent: care.urgent,
    suggestedDays,
  };
  // One banner at a time, in the board's order: closed, needs an owner (everyone who can see the
  // care), then the check-in (owners and elders only).
  const bannerKey = closed
    ? "closed"
    : care.needsOwner
      ? "needsOwner"
      : care.canManage && care.checkIn === "overdue" && care.nextCheckInOn
        ? "overdue"
        : care.canManage && care.checkIn === "due"
          ? "due"
          : null;
  const closer = care.stream.find(
    (item) => item.type === "event" && item.kind === "closed",
  );
  const closedBy = closer?.type === "event" ? closer.by.name : null;
  const startedDate = formatCalendarShortDate(
    churchDateOf(timeZone, care.createdAt),
    typedLocale,
  );
  const fullDate = (date: string) =>
    formatCalendarShortWeekdayDate(date, typedLocale);

  return (
    <>
      <MarkCareRead careId={care.id} unread={care.unread} />
      <StaffAppPageHeader
        actions={
          <CareActionsBar
            canManage={care.canManage}
            canTake={care.canTake}
            canUpdate={care.canUpdate}
            care={logCare}
            careId={care.id}
            needsOwner={care.needsOwner}
            status={care.status}
            suggestionDays={care.checkInSuggestionDays}
            today={today}
            urgent={care.urgent}
          />
        }
        breadcrumbs={[
          { labelKey: "care", href: "/care" },
          { label: care.title, href: `/care/${care.id}` },
        ]}
        description={
          <>
            <PeopleLine locale={typedLocale} people={care.people} />
            {care.others && (
              <>
                {" · "}
                {t("also", { names: care.others })}
              </>
            )}
          </>
        }
        title={care.title}
        titleAside={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={status.tone} variant={status.variant}>
              {tCare(`status.${care.status}`)}
            </StatusBadge>
            {care.urgent && (
              <StatusBadge tone="danger">{tCare("urgent")}</StatusBadge>
            )}
            <span className="inline-flex items-center gap-1 text-[13px] text-muted">
              <VisIcon
                aria-hidden="true"
                className="size-3.5"
                strokeWidth={1.8}
              />
              {tCare(`visibility.${care.visibility}`)}
            </span>
          </span>
        }
      />
      <div className="flex flex-col gap-4">
        {bannerKey === "closed" && (
          <Banner tone="success">
            <p className="font-semibold">
              {closedBy
                ? t("bannerClosed", {
                    date: fullDate(
                      churchDateOf(
                        timeZone,
                        care.closedAt ?? care.lastActivityAt,
                      ),
                    ),
                    name: closedBy,
                  })
                : t("bannerClosedNoName", {
                    date: fullDate(
                      churchDateOf(
                        timeZone,
                        care.closedAt ?? care.lastActivityAt,
                      ),
                    ),
                  })}
            </p>
            {care.closingNote && (
              <p className="mt-1 whitespace-pre-line text-pretty break-words">
                {care.closingNote}
              </p>
            )}
          </Banner>
        )}
        {bannerKey === "needsOwner" && (
          <Banner tone="warning">{t("bannerNeedsOwner")}</Banner>
        )}
        {bannerKey === "overdue" && care.nextCheckInOn && (
          <Banner tone="danger">
            {t("bannerOverdue", { date: fullDate(care.nextCheckInOn) })}
          </Banner>
        )}
        {bannerKey === "due" && (
          <Banner tone="warning">{t("bannerDue")}</Banner>
        )}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-6">
            <section
              className={card({ className: "flex flex-col gap-3 p-5 md:p-6" })}
            >
              <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-eyebrow">
                {t("goingOn")}
              </h2>
              <p className="whitespace-pre-line text-pretty break-words text-[15.5px] leading-[1.6] text-foreground">
                {care.description}
              </p>
              <p className="text-[13px] text-muted">
                {t("started", { name: care.startedBy.name, date: startedDate })}
              </p>
              {care.links.length > 0 && (
                <ul className="flex flex-col gap-1 text-muted">
                  {care.links.map((link) => (
                    <li key={link.id}>
                      <SourceLine source={link.source} />
                    </li>
                  ))}
                </ul>
              )}
              {care.prayerSummary && (
                <div className="mt-1 rounded-xl bg-accent-soft px-4 py-3 text-accent-soft-foreground">
                  <p className="text-[12.5px] font-semibold uppercase tracking-[0.06em]">
                    {t("prayer")}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[15px]">
                    {care.prayerSummary.text}
                  </p>
                </div>
              )}
            </section>
            <section
              aria-labelledby="care-updates-title"
              className={card({ className: "overflow-hidden" })}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-separator px-4 py-4 md:px-6">
                <h2
                  className="text-lg font-semibold text-heading outline-none"
                  id="care-updates-title"
                >
                  {t("updates")}
                </h2>
                <span className="text-[13px] text-muted">
                  {t("newestFirst")}
                </span>
              </div>
              <CareStream
                care={logCare}
                lastReadAt={care.lastReadAt}
                links={care.links}
                stream={care.stream}
                today={today}
                unread={care.unread}
                viewerMemberId={viewerMemberId}
              />
            </section>
          </div>
          <aside className={card({ className: "flex flex-col gap-6 p-5" })}>
            <div className="flex flex-col gap-2">
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-eyebrow">
                {t("aside.nextCheckIn")}
              </h3>
              {closed || !care.nextCheckInOn ? (
                <p className="text-[14px] text-muted">{t("aside.none")}</p>
              ) : (
                <span
                  className={clsx(
                    "inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-0.5 text-[13.5px] font-semibold",
                    CHECK_IN_TONE[care.checkIn],
                  )}
                >
                  <ClockIcon
                    aria-hidden="true"
                    className="size-[14px]"
                    strokeWidth={1.9}
                  />
                  {fullDate(care.nextCheckInOn)}
                </span>
              )}
              <p className="text-[12.5px] text-muted">
                {closed ? t("aside.nextClosed") : t("aside.nextHint")}
              </p>
            </div>
            <OwnersCard
              canManage={care.canManage}
              careId={care.id}
              closed={closed}
              owners={care.owners}
              viewerMemberId={viewerMemberId}
            />
            <div className="flex flex-col gap-1.5">
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-eyebrow">
                {t("aside.whoCanSee")}
              </h3>
              <p className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-heading">
                <VisIcon
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.8}
                />
                {tCare(`visibility.${care.visibility}`)}
              </p>
              <p className="text-[13px] text-muted">
                {t(`aside.descriptions.${care.visibility}`)}
              </p>
            </div>
            {care.canManage && (
              <EditCareButton
                care={care}
                isElder={can(permissions, { care: ["all"] })}
                today={today}
              />
            )}
          </aside>
        </div>
      </div>
    </>
  );
}

function Banner({
  tone,
  children,
}: {
  tone: "danger" | "warning" | "success";
  children: ReactNode;
}) {
  return (
    <div
      className={clsx(
        "flex items-start gap-2.5 rounded-xl px-4 py-3 text-[14px]",
        tone === "danger" && "bg-danger-soft text-danger-soft-foreground",
        tone === "warning" && "bg-warning-soft text-warning-soft-foreground",
        tone === "success" && "bg-success-soft text-success-soft-foreground",
      )}
      role={tone === "success" ? undefined : "status"}
    >
      <ExclamationTriangleIcon
        aria-hidden="true"
        className="mt-px size-[18px] shrink-0"
        strokeWidth={1.8}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** "Marisol Téllez and Ana Pérez", each a link to their timeline when the viewer may open it. */
function PeopleLine({
  people,
  locale,
}: {
  people: CareCaseDetail["people"];
  locale: Locale;
}) {
  return (
    <>
      {formatListParts(
        people.map((person) => person.name),
        locale,
      ).map((part, position) => {
        if (part.type === "literal") {
          return <Fragment key={position}>{part.value}</Fragment>;
        }

        const person = people[part.index];
        const id = person.memberId ?? person.guestId;

        return person.viewable && id !== null ? (
          <NextLink
            key={position}
            className="text-foreground underline decoration-border underline-offset-[3px] hover:decoration-current"
            href={personHref({
              type: person.memberId !== null ? "member" : "guest",
              id,
            })}
          >
            {part.value}
          </NextLink>
        ) : (
          <Fragment key={position}>{part.value}</Fragment>
        );
      })}
    </>
  );
}
