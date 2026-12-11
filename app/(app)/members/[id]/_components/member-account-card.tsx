import type { MemberAccount } from "@/app/(app)/members/_lib/load-member-account";
import type { Locale } from "@/lib/locale-shared";

import {
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";
import { useLocale, useTranslations } from "next-intl";
import NextLink from "next/link";

import { MemberAccountActions } from "./member-account-actions";

import { DetailCardHeading } from "@/components/detail-card-heading";
import { RoleBadges } from "@/app/(app)/users/_components/role-badge";
import { InitialsAvatar } from "@/components/initials-avatar";
import { card, textLink } from "@/components/primitives";
import { StatusBadge } from "@/components/status-badge";
import { formatLocalDate } from "@/lib/format-date";

// Only rendered for roles that can manage links.
export function MemberAccountCard({
  account,
  member,
}: {
  account: MemberAccount;
  member: {
    id: number;
    name: string;
    email: string | null;
    status: "active" | "inactive";
    inactiveSince: string | null;
  };
}) {
  const t = useTranslations("MemberAccountCard");
  const tStatus = useTranslations("AccountStatus");
  const locale = useLocale() as Locale;
  const { status, user } = account;
  const inactive = member.status === "inactive";

  return (
    <section
      aria-labelledby="acct-title"
      className={card({
        className: "flex min-w-0 flex-col gap-3 px-6 pb-5 pt-5",
      })}
    >
      <DetailCardHeading eyebrow={t("eyebrow")} id="acct-title">
        {t("title")}
      </DetailCardHeading>

      {status === "none" && inactive && (
        <p className="text-sm text-muted">{t("inactiveNoAccount")}</p>
      )}

      {status === "none" && !inactive && (
        <div className="flex flex-col gap-1 py-1">
          <p className="text-[15px] font-semibold text-heading">
            {t("noneTitle")}
          </p>
          <p className="text-sm text-muted">{t("noneBody")}</p>
        </div>
      )}

      {status === "none" && !inactive && account.suggestedUser && (
        <div className="flex items-start gap-2.5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-soft-foreground">
          <InformationCircleIcon
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0"
          />
          <span className="min-w-0 break-words">
            {t("matchBanner", { email: account.suggestedUser.email })}
          </span>
        </div>
      )}

      {status === "invited" && (
        <div className="flex flex-col gap-1 py-1">
          <p className="text-[15px] font-semibold text-heading">
            {t("invitedTitle")}
          </p>
          <p className="break-words text-sm text-muted">
            {t("invitedBody", { email: account.invitedEmail ?? "" })}
          </p>
          {account.invitedAt && (
            <p className="text-[13px] text-muted">
              {account.inviterName
                ? t("invitedBy", {
                    name: account.inviterName,
                    date: formatLocalDate(account.invitedAt, locale),
                  })
                : t("invitedOn", {
                    date: formatLocalDate(account.invitedAt, locale),
                  })}
            </p>
          )}
        </div>
      )}

      {status === "linked" && !user && account.notInChurch && (
        <div className="flex flex-col gap-1 py-1">
          <p className="text-[15px] font-semibold text-heading">
            {t("notInChurchTitle")}
          </p>
          <p className="text-sm text-muted">
            {inactive ? t("notInChurchInactiveBody") : t("notInChurchBody")}
          </p>
        </div>
      )}

      {status === "linked" && !user && !account.notInChurch && (
        <div className="flex flex-col gap-1 py-1">
          <p className="text-[15px] font-semibold text-heading">
            {t("missingTitle")}
          </p>
          <p className="text-sm text-muted">{t("missingBody")}</p>
        </div>
      )}

      {status === "linked" && user && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3.5">
            <InitialsAvatar
              className="bg-accent text-accent-foreground"
              name={user.name}
              size="lg"
            />
            <div className="flex min-w-0 flex-col">
              <span className="break-words text-[15px] font-semibold text-heading">
                {user.name}
              </span>
              <span className="break-all text-sm text-muted">{user.email}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadges roles={user.roles} />
            {account.banned && (
              <StatusBadge tone="danger" variant="ring-dot">
                {tStatus("signInOff")}
              </StatusBadge>
            )}
          </div>
          {account.banned && (
            <p className="text-sm leading-[1.55] text-muted">
              {t("bannedBody")}
            </p>
          )}
          {inactive && (
            <p className="flex items-start gap-2 text-sm leading-[1.55] text-warning-soft-foreground">
              <ExclamationTriangleIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={2}
              />
              {t("stillInChurch")}
            </p>
          )}
          <p className="text-[13px] text-muted">
            {t("signedUp", { date: formatLocalDate(user.createdAt, locale) })}
          </p>
          <NextLink
            className={textLink({ className: "text-sm" })}
            href={`/users/${user.id}`}
          >
            {t("goToAccess")}
          </NextLink>
        </div>
      )}
      {!(inactive && status === "none") && (
        <MemberAccountActions
          account={{
            inactive,
            status,
            userId: user?.id ?? null,
            notInChurch: account.notInChurch,
            invitationId: account.invitationId,
            invitedEmail: account.invitedEmail,
            userName: user?.name ?? null,
            hasSuggestedUser: !!account.suggestedUser,
          }}
          member={member}
        />
      )}
    </section>
  );
}
