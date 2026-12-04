import type { PersonToCheckOn } from "@/api/insights-api/types";
import type { Locale } from "@/lib/locale-shared";

import { CheckCircleIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { InitialsAvatar } from "@/components/initials-avatar";
import { MainReason, ReasonText } from "@/components/insights/reason-line";
import { PersonCareActions } from "@/components/insights/person-care-actions";
import { formatCalendarShortDate } from "@/lib/format-date";
import { personHref } from "@/lib/person-href";

/**
 * One person on the page (rule 14): the name (a link only when the viewer may open them), *Guest*,
 * the groups, the main reason and the others smaller, the last touch and the actions. A checked-on
 * row shows its check instead of the last touch, as a link to the entry or the report (rule 11).
 */
export async function PersonRow({
  item,
  today,
  first,
}: {
  item: PersonToCheckOn;
  today: string;
  first: boolean;
}) {
  const [t, locale] = await Promise.all([
    getTranslations("PeopleToCheckOn"),
    getLocale().then((value) => value as Locale),
  ]);
  const { person, groups, reasons, checkedOn } = item;
  const [main, ...others] = reasons;
  const href = person.canOpen
    ? personHref({ type: person.kind, id: person.id })
    : null;
  const check = checkedOn
    ? {
        href:
          checkedOn.via === "careLog"
            ? `/care-log/${checkedOn.entryId}`
            : `/groups/reports/${checkedOn.reportId}`,
        text:
          checkedOn.via === "careLog"
            ? t("checkedBy", {
                date: formatCalendarShortDate(checkedOn.date, locale),
                kind: t(`kinds.${checkedOn.kind}`),
                name: checkedOn.byName,
              })
            : t("checkedByReport", {
                date: formatCalendarShortDate(checkedOn.date, locale),
              }),
      }
    : null;

  return (
    <li
      className={clsx(
        "flex flex-wrap items-start gap-x-[18px] gap-y-3 p-4 md:px-[22px] md:py-[18px]",
        !first && "border-t border-separator",
      )}
    >
      <InitialsAvatar
        className={
          check ? "bg-success-soft text-success-soft-foreground" : undefined
        }
        name={person.name}
        size="lg"
      />
      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-[5px]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {href ? (
            <NextLink
              className="text-base font-semibold text-heading underline decoration-border underline-offset-[3px] hover:decoration-heading"
              href={href}
            >
              {person.name}
            </NextLink>
          ) : (
            <span className="text-base font-semibold text-heading">
              {person.name}
            </span>
          )}
          {person.kind === "guest" && (
            <span className="inline-flex items-center rounded-full bg-default px-[9px] py-0.5 text-xs font-semibold text-muted">
              {t("guest")}
            </span>
          )}
          <span className="text-[13.5px] text-muted">
            {groups.map((group) => group.name).join(" · ")}
          </span>
        </div>
        {main && <MainReason groups={groups} reason={main} />}
        {others.map((reason) => (
          <span
            key={`${reason.kind}:${reason.groupId}`}
            className="pl-[25px] text-[13.5px] leading-[1.45] text-foreground"
          >
            <ReasonText groups={groups} reason={reason} />
          </span>
        ))}
        {check ? (
          <NextLink
            className="ml-[25px] inline-flex min-h-8 items-center gap-[7px] self-start rounded-full bg-success-soft px-3 text-[13.5px] font-semibold text-success-soft-foreground"
            href={check.href}
          >
            <CheckCircleIcon
              aria-hidden="true"
              className="size-[15px] shrink-0"
              strokeWidth={1.9}
            />
            {check.text}
          </NextLink>
        ) : (
          <span className="pl-[25px] text-[13px] text-muted">
            {item.lastTouch
              ? t("lastNoted", {
                  date: formatCalendarShortDate(item.lastTouch.date, locale),
                })
              : t("nothingNoted")}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2 max-md:basis-full md:justify-end">
        <PersonCareActions
          open={!check}
          person={{ type: person.kind, id: person.id, name: person.name }}
          returnFocusId="people-list"
          timelineHref={href}
          today={today}
        />
      </div>
    </li>
  );
}
