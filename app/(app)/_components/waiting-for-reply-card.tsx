import NextLink from "next/link";
import { getTranslations } from "next-intl/server";

import { listConversations } from "@/api/conversations-api/client";
import { ConversationRow } from "@/app/(app)/conversations/_components/conversation-row";
import { card, textLink, title } from "@/components/primitives";
import { getPermissions } from "@/lib/auth/get-permissions";
import {
  canSeeConversationsInbox,
  getSmallGroupAccess,
} from "@/lib/auth/permissions";
import { inboxItemKey } from "@/lib/conversation-format";
import { getChurchTimeZone } from "@/lib/church-time";
import { type Settled, settle } from "@/lib/settle";

const ROWS = 3;

type Inbox = Awaited<ReturnType<typeof listConversations>>;

/**
 * The card's read: the inbox's first rows, or `null` (answered, nothing to show) when the caller
 * can't see conversations. A failed read is `{ ok: false }`. For you starts it itself to know
 * whether every block answered (for-you rule 9) and passes it back as `data`.
 */
export async function loadWaitingForReply(): Promise<Settled<Inbox | null>> {
  if (!canSeeConversationsInbox(await getPermissions())) {
    return { ok: true, value: null };
  }

  return settle(listConversations({ tab: "reply", limit: ROWS }));
}

/**
 * "Waiting for your reply": up to 3 conversations at the top of the leader and elder dashboards,
 * with the full count and a link to the inbox. Hidden when there are none, when the caller can't
 * see conversations, and when the read fails (the rest of the dashboard doesn't depend on it).
 */
export async function WaitingForReplyCard({
  data = loadWaitingForReply(),
}: {
  data?: Promise<Settled<Inbox | null>>;
}) {
  const [inbox, t, permissions, timeZone] = await Promise.all([
    data,
    getTranslations("Conversations"),
    getPermissions(),
    getChurchTimeZone(),
  ]);

  if (!inbox.ok || inbox.value === null || inbox.value.items.length === 0) {
    return null;
  }

  const { items, counts } = inbox.value;
  const elder = getSmallGroupAccess(permissions) === "full";

  return (
    <section
      aria-labelledby="waiting-for-reply"
      className={card({ className: "mb-7 flex flex-col overflow-hidden" })}
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-[18px] pb-3 pt-5 sm:px-[22px]">
        <div className="flex flex-col gap-1">
          <h2
            className={title({
              size: "sm",
              className: "flex items-center gap-2.5 text-[22px]",
            })}
            id="waiting-for-reply"
          >
            {t("waitingTitle")}
            <span className="rounded-full bg-gold-500 px-2 py-px text-xs font-bold tabular-nums text-navy-900">
              {counts.reply}
            </span>
          </h2>
          <p className="text-[13.5px] text-muted">
            {elder ? t("waitingElder") : t("waitingLeader")}
          </p>
        </div>
        <NextLink className={textLink()} href="/conversations">
          {t("all")}
        </NextLink>
      </header>
      <ul className="divide-y divide-separator border-t border-separator">
        {items.map((item) => (
          <li key={inboxItemKey(item)}>
            <ConversationRow
              compact
              guests={item.group?.audience === "guests"}
              item={item}
              timeZone={timeZone}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
