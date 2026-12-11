import { BuildingOffice2Icon } from "@heroicons/react/24/outline";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { MyInvitations } from "./_components/my-invitations";
import { NoChurchSignOut } from "./_components/no-church-sign-out";

import { listMyInvitations } from "@/api/auth-api/client";
import { getServerSession } from "@/api/auth-api/helpers/get-server-session";
import { EkklesiaioLogo } from "@/components/brand/ekklesiaio-logo";
import { InitialsAvatar } from "@/components/initials-avatar";
import { card, title } from "@/components/primitives";

// The no-church page (multi-tenancy rule 11): a signed-in user who holds a role in no church sees
// this and nothing else, a bar with the brand and their account, and one card. It lives outside
// the (app) shell on purpose: there is no church to show a sidebar for. `/needs-role` is its
// historical URL (the proxy, the sign-in flow and email links already land there).
export default async function NoChurchPage() {
  const [session, t] = await Promise.all([
    getServerSession(),
    getTranslations("NeedsRolePage"),
  ]);

  if (!session) redirect("/sign-in");

  // auth-server reads memberships on every get-session (no cookie cache), so a church joined since
  // sign-in shows up on the next request. Send the user on; the (app) layout re-checks everything
  // else. "Has a church" is the same test as in requireStaffSession, or the two would loop.
  if (session.church) redirect("/");

  const { name, email } = session.user;
  // Invitations already waiting for this account (a new user who verified their email lands here
  // with the invitation still open). A failed read, or an unverified email, shows none.
  const invitations = await listMyInvitations(
    (await headers()).get("cookie") ?? "",
  ).catch(() => []);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex h-16 items-center justify-between gap-3 border-b border-separator bg-background pr-3 pl-4 sm:h-[72px] sm:px-8">
        <NextLink aria-label={t("home")} href="/">
          <EkklesiaioLogo size={21} tone="auto" />
        </NextLink>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2.5 py-1 pr-2.5 pl-1">
            <InitialsAvatar name={name} size="md" />
            <span className="hidden min-w-0 flex-col leading-tight sm:flex">
              <span className="truncate text-sm font-semibold text-heading">
                {name}
              </span>
              <span className="truncate text-xs text-muted">{email}</span>
            </span>
          </div>
          <NoChurchSignOut />
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-6 sm:px-8 sm:py-12">
        <section
          className={card({
            className:
              "flex w-full max-w-[560px] flex-col items-start gap-3.5 px-5 py-6 sm:mt-12 sm:px-9 sm:py-9",
          })}
        >
          <span className="flex size-12 items-center justify-center rounded-[14px] bg-accent-soft text-accent-soft-foreground">
            <BuildingOffice2Icon
              aria-hidden="true"
              className="size-6"
              strokeWidth={1.7}
            />
          </span>
          <h1 className={title({ size: "md" })}>{t("title")}</h1>
          <p className="text-base leading-relaxed text-muted">{t("body")}</p>
          {invitations.length > 0 && (
            <MyInvitations
              invitations={invitations.map((invitation) => ({
                id: invitation.id,
                churchName: invitation.organizationName,
                role: invitation.role,
              }))}
            />
          )}
        </section>
      </main>
    </div>
  );
}
