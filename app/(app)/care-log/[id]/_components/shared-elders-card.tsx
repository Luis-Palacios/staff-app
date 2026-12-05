import type { CareLogShare } from "@/api/care-log-api/types";
import type { Locale } from "@/lib/locale-shared";

import {
  ArrowPathIcon,
  CheckCircleIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
import { getTranslations } from "next-intl/server";

import { card } from "@/components/primitives";
import { churchDateOf } from "@/lib/church-time";
import { formatCalendarShortDate } from "@/lib/format-date";

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/**
 * The *Shared with the elders* card on `/care-log/[id]` (care-sharing rule 12).
 * Shows the *Seen by* and *Not yet* lists only to the sharer and recipients (`recipients !== null`);
 * everyone else sees only the top summary line.
 */
export async function SharedEldersCard({
  share,
  myMemberId,
  locale,
}: {
  share: CareLogShare;
  myMemberId: number | null;
  locale: Locale;
}) {
  const [t, tEntry] = await Promise.all([
    getTranslations("CareLog.share"),
    getTranslations("CareLog.entry"),
  ]);

  const you = (member: { memberId: number; name: string }) =>
    member.memberId === myMemberId
      ? tEntry("you", { name: member.name })
      : member.name;

  const sharedDate = formatCalendarShortDate(
    churchDateOf(share.sharedAt),
    locale,
  );
  const recipients = share.recipients;
  const showPending = share.recipientsPending && recipients !== null;
  const showLists = !share.recipientsPending && recipients !== null;

  const seen = showLists ? recipients.filter((r) => r.seenAt !== null) : [];
  const unseen = showLists ? recipients.filter((r) => r.seenAt === null) : [];

  return (
    <section
      aria-labelledby="cle-share"
      className={card({
        className: "flex flex-col gap-3.5 px-4 py-[18px] md:px-6 md:py-[22px]",
      })}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-accent-soft-foreground"
        >
          <PaperAirplaneIcon className="size-[18px]" strokeWidth={1.7} />
        </span>
        <h2
          className="min-w-0 flex-1 text-[15.5px] font-semibold leading-[1.4] text-heading"
          id="cle-share"
        >
          {t("sharedByLine", {
            name: you(share.sharedBy),
            date: sharedDate,
          })}
        </h2>
      </div>

      {showPending && (
        <p
          className="flex items-center gap-2 border-t border-separator pt-3.5 text-[14.5px] text-muted"
          role="status"
        >
          <ArrowPathIcon
            aria-hidden="true"
            className="size-4 shrink-0"
            strokeWidth={1.8}
          />
          {t("telling")}
        </p>
      )}

      {showLists && (
        <div className="grid grid-cols-1 gap-x-7 gap-y-4 border-t border-separator pt-3.5 md:grid-cols-2">
          <div className="flex flex-col gap-2.5">
            <h3
              className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-muted"
              id="cle-seen"
            >
              {t("seenBy")}
            </h3>
            {seen.length > 0 ? (
              <ul aria-labelledby="cle-seen" className="flex flex-col gap-2">
                {seen.map((recipient) => (
                  <li
                    key={recipient.memberId}
                    className="flex items-center gap-2.5"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11.5px] font-bold text-accent-soft-foreground"
                    >
                      {initialsOf(recipient.name)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-px">
                      <span className="text-[14.5px] font-semibold text-heading">
                        {you(recipient)}
                      </span>
                      <span className="text-[12.5px] text-subtle">
                        {t("openedOn", {
                          date: formatCalendarShortDate(
                            churchDateOf(recipient.seenAt!),
                            locale,
                          ),
                        })}
                      </span>
                    </span>
                    <CheckCircleIcon
                      aria-hidden="true"
                      className="size-[18px] shrink-0 text-accent-soft-foreground"
                      strokeWidth={1.8}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-sm text-subtle">{t("noOneYet")}</span>
            )}
          </div>

          <div className="flex flex-col gap-2.5">
            <h3
              className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-muted"
              id="cle-notyet"
            >
              {t("notYet")}
            </h3>
            {unseen.length > 0 ? (
              <ul aria-labelledby="cle-notyet" className="flex flex-col gap-2">
                {unseen.map((recipient) => (
                  <li
                    key={recipient.memberId}
                    className="flex items-center gap-2.5"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-dashed border-field text-[11.5px] font-bold text-muted"
                    >
                      {initialsOf(recipient.name)}
                    </span>
                    <span className="min-w-0 flex-1 text-[14.5px] font-medium text-foreground">
                      {you(recipient)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-sm text-subtle">{t("everyone")}</span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
