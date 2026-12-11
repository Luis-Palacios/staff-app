// Church role *names*, for display (labels, chips) and for choosing roles (the Roles field). What a
// role can do is not decided here or anywhere in this app: auth-server's
// `src/permissions/statements.ts` is the only role → permission map, and this app checks the
// `permissions` it ships in the session (`lib/auth/permissions.ts`). Keep this list in step with
// the church roles declared there. A person holds one or more roles in each church; `pending` is
// gone (no church is the "no church yet" state, multi-tenancy rule 6).
export const AuthRole = {
  Admin: "admin",
  Elder: "elder",
  SmallGroupLeader: "smallGroupLeader",
  Deacon: "deacon",
  User: "user",
} as const;

export type AuthRole = (typeof AuthRole)[keyof typeof AuthRole];

export const AUTH_ROLES = Object.values(AuthRole) as AuthRole[];

/** Every church role, as the Roles field offers them (Admin is locked unless the caller can manage
 *  admin accounts). `user` is the plain role: someone can hold it alone or beside the others. */
export const ASSIGNABLE_ROLES: readonly AuthRole[] = [
  AuthRole.Admin,
  AuthRole.Elder,
  AuthRole.SmallGroupLeader,
  AuthRole.Deacon,
  AuthRole.User,
];

/** The type better-auth's organization client expects for `role`. The client is not given our
 *  access control, so it only knows its default role names; the server validates the real ones
 *  (`INVALID_ROLE` is mapped in `AuthErrors`). */
export type OrgRoleInput = ("admin" | "member" | "owner")[];

export function toOrgRoles(roles: string[]): OrgRoleInput {
  return roles as OrgRoleInput;
}

/** A `member.role` / `invitation.role` value ("elder,deacon") as a list. */
export function rolesOf(role: string | null | undefined): string[] {
  return (role ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}
