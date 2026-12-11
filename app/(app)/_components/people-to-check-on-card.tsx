import type { PeopleToCheckOn } from "@/api/insights-api/types";
import type { Settled } from "@/lib/settle";

import NextLink from "next/link";
import { getTranslations } from "next-intl/server";

import { getPeopleToCheckOn } from "@/api/insights-api/client";
import { InitialsAvatar } from "@/components/initials-avatar";
import { MainReason } from "@/components/insights/reason-line";
import { PersonCareActions } from "@/components/insights/person-care-actions";
import { card, textLink, title } from "@/components/primitives";
import { getPermissions } from "@/lib/auth/get-permissions";
import { can, getSmallGroupAccess } from "@/lib/auth/permissions";
import { getChurchTimeZone, getChurchToday } from "@/lib/church-time";
import { personHref } from "@/lib/person-href";
import { settle } from "@/lib/settle";

const ROWS = 3;

/**
 * The block's read: the page's own list, or `null` (answered, nothing to show) when the caller has
 * no small group access. A failed read is `{ ok: false }`; For you starts it itself so its empty
 * state knows whether every block answered (insights rule 19).
 */
export async function loadPeopleToCheckOn(): Promise<
  Settled<PeopleToCheckOn | null>
> {
  if (!can(await getPermissions(), { smallGroups: ["view"] })) {
    return { ok: true, value: null };
  }

  return settle(getPeopleToCheckOn());
}

/**
 * "People to check on": the first 3 open rows of the page, in its order (the whole church for
 * elders, the groups they lead for leaders), with *See all {n}* (insights rules 17 and 18). Below
 * *Waiting for your reply*, above *Coming up*. Hidden when there are no open rows, when the caller
 * has no small group access and when the read fails; *Checked on* rows never show here.
 */
export async function PeopleToCheckOnCard({
  data = loadPeopleToCheckOn(),
}: {
  data?: Promise<Settled<PeopleToCheckOn | null>>;
}) {
  const [result, t, permissions] = await Promise.all([
    data,
    getTranslations("PeopleToCheckOn"),
    getPermissions(),
  ]);

  if (!result.ok || result.value === null) return null;

  const rows = result.value.items
    .filter((item) => item.checkedOn === null)
    .slice(0, ROWS);

  if (rows.length === 0) return null;

  const elder = getSmallGroupAccess(permissions) === "full";
  const today = getChurchToday(await getChurchTimeZone());

  return (
    <section
      aria-labelledby="people-check"
      className={card({ className: "mb-7 flex flex-col overflow-hidden" })}
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-[18px] pb-3.5 pt-5 sm:px-[22px]">
        <div className="flex flex-col gap-0.5">
          <h2
            className={title({
              size: "sm",
              className: "flex items-center gap-2.5 text-[23px]",
            })}
            id="people-check"
          >
            {t("title")}
            <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-default px-[7px] font-sans text-[12.5px] font-bold tabular-nums text-muted">
              {result.value.openCount}
            </span>
          </h2>
          <p className="text-[13.5px] text-muted">
            {t(elder ? "block.subElder" : "block.subLeader")}
          </p>
        </div>
        <NextLink
          className={textLink({
            className: "inline-flex min-h-11 items-center",
          })}
          href="/dashboard/people"
        >
          {t("block.seeAll", { count: result.value.openCount })}
        </NextLink>
      </header>
      <ul className="divide-y divide-separator border-t border-separator">
        {rows.map((item) => {
          const { person, groups, reasons } = item;
          const href = person.canOpen
            ? personHref({ type: person.kind, id: person.id })
            : null;

          return (
            <li
              key={`${person.kind}:${person.id}`}
              className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-[18px] py-3.5 sm:px-[22px]"
            >
              <InitialsAvatar name={person.name} />
              <div className="flex min-w-[min(260px,100%)] flex-1 flex-col gap-[3px]">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  {href ? (
                    <NextLink
                      className="text-[15px] font-semibold text-heading underline decoration-border underline-offset-[3px] hover:decoration-heading"
                      href={href}
                    >
                      {person.name}
                    </NextLink>
                  ) : (
                    <span className="text-[15px] font-semibold text-heading">
                      {person.name}
                    </span>
                  )}
                  {person.kind === "guest" && (
                    <span className="inline-flex items-center rounded-full bg-default px-2 py-px text-xs font-semibold text-muted">
                      {t("guest")}
                    </span>
                  )}
                  <span className="text-[13.5px] text-muted">
                    {groups.map((group) => group.name).join(" · ")}
                  </span>
                </div>
                {reasons[0] && (
                  <MainReason groups={groups} reason={reasons[0]} size="sm" />
                )}
              </div>
              <PersonCareActions
                compact
                person={{ type: person.kind, id: person.id, name: person.name }}
                returnFocusId="people-check"
                timelineHref={href}
                today={today}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
