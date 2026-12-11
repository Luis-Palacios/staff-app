/** One person of the current church on the Users page. */
export interface ChurchPerson {
  /** better-auth's organization member id, what changing roles and removing are keyed by. */
  memberId: string;
  userId: string;
  name: string;
  email: string;
  roles: string[];
  joinedAt: string;
  /** `null` when unknown: only a platform admin can read it. */
  banned: boolean | null;
}

/** One open invitation to the current church. */
export interface OpenInvitation {
  id: string;
  email: string;
  roles: string[];
  sentAt: string | null;
}
