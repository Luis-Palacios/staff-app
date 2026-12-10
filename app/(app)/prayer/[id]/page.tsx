import type { Metadata } from "next";
import type {
  PrayerRequestDetail,
  PrayerStreamItem,
} from "@/api/prayer-requests-api/types";
import type { Locale } from "@/lib/locale-shared";
import type { StreamEntry } from "./_components/request-stream";

import {
  ArrowLeftIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  LockClosedIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import NextLink from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { DetailsCard } from "./_components/details-card";
import { RequestActions } from "./_components/request-actions";
import { RequestStream } from "./_components/request-stream";
import { UpdateComposer } from "./_components/update-composer";

import { ApiError } from "@/api/api-client";
import { getPrayerRequest } from "@/api/prayer-requests-api/client";
import { PrayerStatusBadge } from "@/components/prayer/prayer-status-badge";
import { PrayerText } from "@/components/prayer/prayer-text";
import { getPermissions } from "@/lib/auth/get-permissions";
import { can } from "@/lib/auth/permissions";
import { churchDateOf, getChurchToday } from "@/lib/church-time";
import {
  formatCalendarMediumDate,
  formatCalendarShortDate,
} from "@/lib/format-date";
import { plainFullNames, prayedFor } from "@/lib/prayer";
import { title as titleStyles } from "@/components/primitives";

async function load(id: string): Promise<PrayerRequestDetail> {
  const numeric = Number(id);

  if (!Number.isSafeInteger(numeric) || numeric <= 0) notFound();

  try {
    return await getPrayerRequest(numeric);
  } catch (error) {
    // 404: gone, or outside who can see it (rule 19). Both look the same.
    if (error instanceof ApiError && error.status === 404) notFound();

    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const [{ id }, t] = await Promise.all([params, getTranslations("Prayer")]);
  const request = await load(id);
  const text = plainFullNames(request.segments);

  return { title: `${t("title")} · ${text.slice(0, 60)}` };
}

/**
 * A request's page (rules 8, 9, 12–15, 19, 20): the text, status and who can see it; the answer;
 * *Add update* and the stream of updates and events; the details. What the viewer can change comes
 * from the API (`canChange`, `canDelete`); someone who can only see it gets a read-only page.
 */
export default async function PrayerRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const permissions = await getPermissions();

  if (!can(permissions, { prayerRequest: ["view"] })) redirect("/");

  const { id } = await params;
  const [request, locale, t, tVis] = await Promise.all([
    load(id),
    getLocale() as Promise<Locale>,
    getTranslations("Prayer"),
    getTranslations("Prayer.vis"),
  ]);
  const group = request.smallGroup?.name ?? null;
  const today = getChurchToday();
  const canChange =
    request.canChange && can(permissions, { prayerRequest: ["update"] });
  const visLabel = (visibility: PrayerRequestDetail["visibility"]) =>
    visibility === "group"
      ? tVis("group", { group: group ?? "" })
      : tVis(visibility);
  const when = (iso: string) =>
    formatCalendarMediumDate(churchDateOf(iso), locale);
  const entries: StreamEntry[] = request.stream.map((item) => toEntry(item));

  function toEntry(item: PrayerStreamItem): StreamEntry {
    const base = { id: item.id, when: when(item.createdAt) };

    if (item.kind === "note") {
      return {
        ...base,
        type: "note",
        text: item.text ?? "",
        who: item.author?.name ?? "",
        edited: item.editedAt !== null,
        canEdit: item.canEdit,
      };
    }

    const meeting =
      typeof item.data.meetingDate === "string"
        ? formatCalendarShortDate(item.data.meetingDate, locale)
        : "";
    let text = "";
    let quote: string | null = null;

    if (item.kind === "created") {
      text = meeting
        ? t("stream.createdFromReport", {
            date: meeting,
            group: group ?? t("church"),
          })
        : t("stream.createdBy", {
            name: item.author?.name ?? request.author.name,
          });
    } else if (item.kind === "prayed") {
      text = t("stream.prayed", { date: meeting });
    } else if (item.kind === "unlinked") {
      text = t("stream.unlinked");
    } else if (item.kind === "visibilityChanged") {
      const to = item.data.to;

      text = t("stream.visibility", {
        label:
          to === "group" || to === "private" || to === "allLeaders"
            ? visLabel(to)
            : "",
      });
    } else if (item.data.status === "answered") {
      const kind = item.data.answerKind;

      text = t("stream.answered", {
        kind:
          kind === "differently" ? t("kind.differently") : t("kind.asAsked"),
      });
      quote = item.text;
    } else if (item.data.status === "closed") {
      text = t("stream.closed");
      quote = item.text;
    } else {
      text = t("stream.prayingAgain");
      quote = item.text;
    }

    return { ...base, type: "event", text, quote };
  }

  const answered = request.status === "answered" && request.answerKind !== null;
  const lastActivity = formatCalendarShortDate(
    churchDateOf(request.lastActivityAt),
    locale,
  );

  return (
    <>
      <NextLink
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-heading hover:underline"
        href="/prayer"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" strokeWidth={2} />
        {t("title")}
      </NextLink>
      <header className="mb-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 max-w-[760px] flex-1 flex-col gap-2.5">
            <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <PrayerStatusBadge status={request.status} />
              {request.needsUpdate && (
                <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-[12.5px] font-semibold text-warning-soft-foreground">
                  {t("needsUpdate")}
                </span>
              )}
              <span>{group ?? t("church")}</span>
              <span className="inline-flex items-center gap-1">
                {request.visibility === "allLeaders" ? (
                  <UsersIcon
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={1.8}
                  />
                ) : (
                  <LockClosedIcon
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={1.8}
                  />
                )}
                {visLabel(request.visibility)}
              </span>
            </span>
            <h1
              className={titleStyles({
                size: "md",
                className:
                  "text-pretty text-[26px] leading-[1.25] md:text-[32px]",
              })}
            >
              <PrayerText links segments={request.segments} />
            </h1>
            <span className="text-[13.5px] text-muted">
              {t("detail.metaLine", {
                date: formatCalendarMediumDate(request.requestedOn, locale),
                name: request.author.name,
              })}
            </span>
          </div>
          <RequestActions
            canChange={canChange}
            request={request}
            today={today}
          />
        </div>
        {request.needsUpdate && canChange && (
          <div
            className="flex items-start gap-2.5 rounded-xl bg-warning-soft px-4 py-3 text-[14px] leading-[1.5] text-warning-soft-foreground"
            role="status"
          >
            <ExclamationTriangleIcon
              aria-hidden="true"
              className="mt-0.5 size-[18px] shrink-0"
              strokeWidth={1.8}
            />
            <span>
              <strong>{t("needsUpdate")}</strong>
              {". "}
              {t("detail.needsBody", { date: lastActivity })}
            </span>
          </div>
        )}
        {!request.canChange && (
          <div
            className="flex items-start gap-2.5 rounded-xl bg-accent-soft px-4 py-3 text-[14px] leading-[1.5] text-accent-soft-foreground"
            role="status"
          >
            <InformationCircleIcon
              aria-hidden="true"
              className="mt-0.5 size-[18px] shrink-0"
              strokeWidth={1.8}
            />
            <span>{t("detail.readOnly")}</span>
          </div>
        )}
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          {answered && request.answer && (
            <section
              aria-labelledby="pr-ans"
              className="flex flex-col gap-2 rounded-card border border-border bg-success-soft px-5 py-4"
            >
              <span className="flex flex-wrap items-center gap-2.5">
                <h2
                  className="text-[15px] font-semibold text-success-soft-foreground"
                  id="pr-ans"
                >
                  {t("howAnswered")}
                </h2>
                <span className="text-[13px] text-success-soft-foreground">
                  {t(`kind.${request.answerKind ?? "asAsked"}`)}
                </span>
              </span>
              <p className="text-pretty text-[16px] leading-[1.6] text-heading">
                {request.answer}
              </p>
              {request.answeredOn && (
                <span className="text-[13px] text-muted">
                  {t(
                    `prayedFor.${prayedFor(request.requestedOn, request.answeredOn).unit}`,
                    {
                      n: prayedFor(request.requestedOn, request.answeredOn).n,
                    },
                  )}
                  {" · "}
                  {t("answeredOnDate", {
                    date: formatCalendarMediumDate(request.answeredOn, locale),
                  })}
                </span>
              )}
            </section>
          )}
          {request.status === "closed" && request.closedNote && (
            <section className="flex flex-col gap-1.5 rounded-card border border-border bg-surface px-5 py-4">
              <span className="text-[13px] font-semibold text-muted">
                {t("status.closed")}
              </span>
              <p className="text-pretty text-[15px] leading-[1.6] text-heading">
                {request.closedNote}
              </p>
            </section>
          )}
          {canChange && <UpdateComposer requestId={request.id} />}
          <RequestStream entries={entries} requestId={request.id} />
        </div>
        <DetailsCard
          canChange={canChange}
          canDelete={request.canDelete && canChange}
          editInReport={request.editInReport}
          others={request.others}
          request={{
            id: request.id,
            visibility: request.visibility,
            groupName: group,
            requestedOn: formatCalendarMediumDate(request.requestedOn, locale),
            author: request.author.name,
          }}
          source={
            request.source
              ? {
                  reportId: request.source.reportId,
                  label: t("detail.sourceLabel", {
                    date: formatCalendarShortDate(
                      request.source.meetingDate,
                      locale,
                    ),
                    group: group ?? t("church"),
                  }),
                }
              : null
          }
          unlinked={request.unlinkedFromReport}
        />
      </div>
    </>
  );
}
