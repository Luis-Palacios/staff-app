"use client";

import type { AuthSessionUser, PlatformRole } from "@/api/auth-api/types";
import type { MeFeatures } from "@/api/members-api/types";
import type { Permissions } from "@/lib/auth/permissions";

import { createContext, useContext } from "react";

interface CurrentUser {
  user: AuthSessionUser;
  /** The current church (id and name), for text and calls that name it. */
  church: { id: string; name: string };
  /** The user's roles in the current church, for display. */
  roles: string[];
  /** `platformAdmin` may ban and unban accounts (multi-tenancy rule 15); it grants no church data. */
  platformRole: PlatformRole;
  permissions: Permissions;
  features: MeFeatures;
  /** The church's IANA time zone (`GET /me` → `church.timezone`), for what has to leave the app as an instant. */
  churchTimeZone: string | null;
  /** The member linked to the signed-in user, or null. */
  memberId: number | null;
}

const UserContext = createContext<CurrentUser | null>(null);

export function UserProvider({
  user,
  church,
  roles,
  platformRole,
  permissions,
  features,
  churchTimeZone,
  memberId,
  children,
}: CurrentUser & {
  children: React.ReactNode;
}) {
  return (
    <UserContext.Provider
      value={{
        user,
        church,
        roles,
        platformRole,
        permissions,
        features,
        churchTimeZone,
        memberId,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

function useUserContext(): CurrentUser {
  const context = useContext(UserContext);

  if (!context) {
    throw new Error("useCurrentUser must be used within a UserProvider");
  }

  return context;
}

export function useCurrentUser(): AuthSessionUser {
  return useUserContext().user;
}

/** The current church's id and name. */
export function useChurch(): { id: string; name: string } {
  return useUserContext().church;
}

/** The user's roles in the current church (display only; never gate on them). */
export function useRoles(): string[] {
  return useUserContext().roles;
}

/** `platformAdmin` or `user`: only a platform admin is offered ban and unban. */
export function usePlatformRole(): PlatformRole {
  return useUserContext().platformRole;
}

/** The signed-in user's permissions, to hide what they can't use. The API still guards it. */
export function usePermissions(): Permissions {
  return useUserContext().permissions;
}

/** The church's settings (`/me` features), to hide controls for a feature that is off. */
export function useFeatures(): MeFeatures {
  return useUserContext().features;
}

/** The member linked to the signed-in user (null when there isn't one). */
export function useViewerMemberId(): number | null {
  return useUserContext().memberId;
}

/** The church's time zone: the one a plan's date and time are read in. */
export function useChurchTimeZone(): string {
  const { churchTimeZone } = useUserContext();

  // `null` only while the shell shows the blocked-church screen, which renders no page.
  if (churchTimeZone === null) {
    throw new Error("The church time zone is not available");
  }

  return churchTimeZone;
}
