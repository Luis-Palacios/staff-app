import { getTranslations } from "next-intl/server";

import { ChurchUsers } from "./_components/church-users";
import { InviteSomeone } from "./_components/invite-someone";
import { type ChurchPerson, type OpenInvitation } from "./_lib/church-users";

import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { usersBreadcrumb } from "@/config/breadcrumbs";
import { getPermissions, requirePermission } from "@/lib/auth/get-permissions";
import { can } from "@/lib/auth/permissions";
import { rolesOf } from "@/lib/auth/roles";
import {
  getBanStates,
  getChurchPeople,
  getOpenInvitations,
} from "@/lib/church-people";
import { getChurchContext } from "@/lib/workspace";

// The church's people (multi-tenancy rule 13): needs `member: update`; the invitations need
// `invitation: create`, otherwise that section and the invite button are left out.
export default async function UsersPage() {
  await requirePermission({ member: ["update"] });

  const [permissions, { church }, t, tNav] = await Promise.all([
    getPermissions(),
    getChurchContext(),
    getTranslations("ChurchUsers"),
    getTranslations("Nav"),
  ]);
  const canInvite = can(permissions, { invitation: ["create"] });
  const [people, invitations, bans] = await Promise.all([
    getChurchPeople(),
    canInvite ? getOpenInvitations() : null,
    getBanStates(),
  ]);
  const rows: ChurchPerson[] = people.map((person) => ({
    memberId: person.id,
    userId: person.userId,
    name: person.user.name,
    email: person.user.email,
    roles: rolesOf(person.role),
    joinedAt: person.createdAt,
    banned: bans ? (bans.get(person.userId)?.banned ?? false) : null,
  }));
  const open: OpenInvitation[] | null = invitations
    ? invitations.map((invitation) => ({
        id: invitation.id,
        email: invitation.email,
        roles: rolesOf(invitation.role),
        sentAt: invitation.createdAt,
      }))
    : null;

  return (
    <>
      <StaffAppPageHeader
        actions={canInvite ? <InviteSomeone churchName={church.name} /> : null}
        breadcrumbs={[usersBreadcrumb]}
        description={t("description", { church: church.name })}
        title={tNav("users")}
      />
      <ChurchUsers churchName={church.name} invitations={open} people={rows} />
    </>
  );
}
