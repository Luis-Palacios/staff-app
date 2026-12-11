import type { Permissions } from "@/lib/auth/permissions";

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  /** The platform role, same as `AuthSession.platformRole`; church roles are `AuthSession.roles`. */
  role: PlatformRole;
  emailVerified: boolean;
  createdAt: string;
}

export interface AuthSessionData {
  id: string;
  userId: string;
  expiresAt: string;
}

/** A ministry as the session carries it (multi-tenancy rule 21: names and branding live in auth-server). */
export interface SessionMinistry {
  id: string;
  name: string;
  slug: string;
  initial: string;
  logoUrl: string | null;
}

/** A church the signed-in user holds a role in. */
export interface SessionChurchSummary {
  id: string;
  name: string;
  slug: string;
  ministry: SessionMinistry;
}

/** The current church (the session's active organization). */
export interface SessionChurch extends SessionChurchSummary {
  products: string[];
}

/** `user` is everyone; `platformAdmin` runs ekklesiaio (bans accounts). It grants no church data. */
export type PlatformRole = "user" | "platformAdmin";

export interface AuthSession {
  session: AuthSessionData;
  user: AuthSessionUser;
  platformRole: PlatformRole;
  /** The current church; `null` for a user with no church (the no-church page). */
  church: SessionChurch | null;
  /** Every church the user may switch to, sorted by ministry then church name. */
  churches: SessionChurchSummary[];
  /** The user's roles in the current church (display only); `[]` with no church. */
  roles: string[];
  /** From auth-server's `statements.ts`, for the current church; `{}` with no church (rule 10). */
  permissions: Permissions;
}

export interface AuthToken {
  token: string;
}

/** `GET /api/push/config`. `publicKey` is the VAPID public key (base64url, uncompressed P-256),
 *  `null` while push is off at the server. */
export interface PushConfig {
  enabled: boolean;
  publicKey: string | null;
}

/** A browser's push subscription as `PushSubscription.toJSON()` gives it. */
export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: string;
  updatedAt: string;
  /** The platform role (`user` | `platformAdmin`), not a church role. */
  role: string | null;
  banned: boolean | null;
  banReason: string | null;
  banExpires: string | null;
}

export interface AdminListUsersResponse {
  users: AdminUserListItem[];
  total: number;
}

/** A person in the current church: better-auth's organization `member` with its user. `role` is a
 *  comma-separated list (`"elder,deacon"`); read it with `rolesOf()` (`lib/auth/roles.ts`). */
export interface ChurchMember {
  id: string;
  organizationId: string;
  userId: string;
  role: string;
  createdAt: string;
  user: { id: string; name: string; email: string; image?: string | null };
}

/** An invitation to the current church (better-auth's organization `invitation`). `status` is
 *  stored; an old `pending` one is expired once `expiresAt` has passed. `role` is a
 *  comma-separated list. */
export interface ChurchInvitation {
  id: string;
  organizationId: string;
  email: string;
  role: string;
  status: "pending" | "accepted" | "rejected" | "canceled";
  expiresAt: string;
  createdAt: string | null;
  inviterId: string;
}
