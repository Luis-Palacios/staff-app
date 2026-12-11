import { EnvelopeIcon } from "@heroicons/react/24/outline";
import { getTranslations } from "next-intl/server";

import { AddMemberLink } from "../members/_components/add-member-link";

import { Greeting, TodayDate } from "./dashboard-greeting";
import { StatTile } from "./stat-tile";

import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { can } from "@/lib/auth/permissions";
import { getPermissions } from "@/lib/auth/get-permissions";
import { getOpenInvitations } from "@/lib/church-people";
import { mapSettled, settle } from "@/lib/settle";

/**
 * The staff dashboard: the church's open invitations. Dashboard ▸ Staff access (`/dashboard/staff`),
 * for roles with `smallGroups: all`. The section needs the permission of its own data (rule 7); a
 * missing one drops the tile, not the page. Nobody waits for a role any more: someone with no
 * church sees the no-church page instead (multi-tenancy rule 6).
 */
export async function StaffDashboard({ firstName }: { firstName: string }) {
  const t = await getTranslations("DashboardPage");
  const permissions = await getPermissions();
  const canInvites = can(permissions, { invitation: ["create"] });
  // Started now and not awaited here: the tile awaits it. settle() turns a failed fetch into
  // { ok: false }, so a failing service shows an error in the tile, not in app/error.tsx.
  const openInvites = canInvites ? settle(getOpenInvitations()) : null;

  return (
    <>
      <StaffAppPageHeader
        actions={
          can(permissions, { members: ["create"] }) && (
            <AddMemberLink variant="outline" />
          )
        }
        description={t("description")}
        eyebrow={<TodayDate />}
        title={
          <Greeting
            firstName={firstName}
            salutations={{
              morning: t("morning"),
              afternoon: t("afternoon"),
              evening: t("evening"),
            }}
          />
        }
      />

      <div className="flex flex-col gap-7">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(210px,1fr))] sm:gap-4">
          {openInvites && (
            <StatTile
              href="/users"
              icon={EnvelopeIcon}
              label={t("openInvites")}
              sub={t("openInvitesSub")}
              value={mapSettled(openInvites, (invites) => invites.length)}
            />
          )}
        </div>
      </div>
    </>
  );
}
