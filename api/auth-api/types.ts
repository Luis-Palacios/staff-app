import type { Permissions } from "@/lib/auth/permissions";
import type { AuthRole } from "@/lib/auth/roles";

export type { AuthRole };

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role: AuthRole;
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
  role: AuthRole | null;
  banned: boolean | null;
  banReason: string | null;
  banExpires: string | null;
}

export interface AdminListUsersResponse {
  users: AdminUserListItem[];
  total: number;
}

// Only the 4 real, persisted statuses (see auth-server's invite table). "expired" is a virtual
// state better-invite's own /invite/list computes at read time (expiresAt < now), never written
// back to the row - our custom /api/custom-auth/invites route returns the raw column, so the UI
// derives "expired" itself from status === "pending" && expiresAt in the past (Step 8).
export type InviteStatus = "pending" | "rejected" | "canceled" | "used";

export interface AdminInviteListItem {
  id: string;
  // Needed to call authClient.invite.cancel({ token }) - better-invite keys cancellation by
  // token, not id (see auth-server's cancel-invite.ts).
  token: string | null;
  email: string | null;
  emails: string[] | null;
  role: AuthRole;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string | null;
  createdByUserId: string | null;
  inviterName: string | null;
  inviterEmail: string | null;
}

export interface AdminListInvitesResponse {
  invites: AdminInviteListItem[];
}
