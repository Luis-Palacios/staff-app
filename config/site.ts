import type { ComponentType, SVGProps } from "react";
import type { Messages } from "next-intl";
import type { MeFeatures } from "@/api/members-api/types";
import type { PermissionCheck, Permissions } from "@/lib/auth/permissions";

import { can, canSeeConversationsInbox } from "@/lib/auth/permissions";

export type SiteConfig = typeof siteConfig;

/** A Heroicons (or otherwise compatible) SVG icon component. */
export type HeroIcon = ComponentType<SVGProps<SVGSVGElement>>;

/** Icon keys resolved by the sidebar's icon registry (`components/sidebar.tsx`). */
export type NavIconName =
  | "dashboard"
  | "members"
  | "guests"
  | "groups"
  | "applications"
  | "conversations"
  | "care"
  | "careCalendar"
  | "prayer"
  | "access";

/** A key of the `Nav` namespace (messages/en.json). The sidebar and the
 *  breadcrumbs translate it, so config holds no display text. */
export type NavLabelKey = keyof Messages["Nav"];

export type NavChildItem = {
  labelKey: NavLabelKey;
  href: string;
  /** Permissions needed to see this link; omit to show it to everyone. */
  requires?: PermissionCheck;
};

export type NavItem = {
  labelKey: NavLabelKey;
  /** Either a registry key (`components/sidebar.tsx`) or an icon component directly. */
  icon: NavIconName | HeroIcon;
  /** Leaf link. Omit when the item only groups `items`. */
  href?: string;
  /** Permissions needed to see this item; omit to show it to everyone. It must match the check
   *  the page itself makes (`notFound()`), so a hidden page is also unreachable by URL. */
  requires?: PermissionCheck;
  /** Shown only when this church setting is on (`/me` features). */
  feature?: keyof MeFeatures;
  /** A nav item whose visibility is a helper rather than a plain permission check, and which
   *  carries the sidebar's needs-my-reply badge. */
  conversations?: true;
  /** The item that carries the Care badge (`GET /care-cases/counts` → `badge`). */
  care?: true;
  /** Hides the item from anyone who has all of these, for the leaf that stands in for a group. */
  unless?: PermissionCheck;
  /** Nested links — renders the item as a collapsible group, hidden when none is visible. */
  items?: NavChildItem[];
};

export type Ministry = {
  id: string;
  name: string;
  /** Fallback for the tile when there is no logo. */
  initial: string;
  /** Square/circular mark shown in a 32px circle. Optional: ministries upload
   *  their own later; without one the tile shows `initial`. */
  logoUrl?: string;
};

export type Church = {
  id: string;
  name: string;
};

/** What the shell shows: the ministry, the church this session works in, and the
 *  churches the user may switch to (always includes `church`). */
export type ChurchContext = {
  ministry: Ministry;
  church: Church;
  churches: Church[];
};

export const siteConfig = {
  name: "ekklesiaio",
  // Hard-coded until multi-tenancy exists. Read only through
  // `getChurchContext()` (`lib/workspace.ts`), never directly: later the
  // ministry and churches come from the session / auth-server.
  ministry: {
    id: "petra",
    name: "Ministerio Cristiano Petra",
    initial: "P",
    logoUrl: "/ministries/petra-mark.png",
  } satisfies Ministry,
  churches: [{ id: "petra-managua", name: "Petra Managua" }] satisfies Church[],
  links: {
    // The landing page redirects this to /en/ or /es/ for the visitor.
    privacy: "https://ekklesiaio.com/privacy",
  },
  navItems: [
    {
      labelKey: "dashboard",
      icon: "dashboard",
      items: [
        {
          labelKey: "dashboardForYou",
          href: "/",
          requires: { smallGroups: ["all"] },
        },
        {
          labelKey: "dashboardReportStatus",
          href: "/dashboard/reports",
          requires: { smallGroups: ["all"] },
        },
        // Insights rule 12, no badge. `all` like its siblings: a looser `requires` would show this whole
        // group to leaders, who get the item from their own group below.
        {
          labelKey: "dashboardPeople",
          href: "/dashboard/people",
          requires: { smallGroups: ["all"] },
        },
        // Insights rule 30: after People to check on, full roles only (the page's own check).
        {
          labelKey: "dashboardLeaders",
          href: "/dashboard/leaders",
          requires: { smallGroups: ["all"] },
        },
        {
          labelKey: "dashboardPrayer",
          href: "/dashboard/prayer",
          requires: { smallGroups: ["all"] },
        },
        {
          labelKey: "dashboardApplicationsAccess",
          href: "/dashboard/staff",
          requires: { smallGroups: ["all"] },
        },
      ],
    },
    // Leaders and deacons: their own groups, then the prayer page scoped to them.
    {
      labelKey: "dashboard",
      icon: "dashboard",
      unless: { smallGroups: ["all"] },
      items: [
        {
          labelKey: "dashboardMyGroups",
          href: "/",
          requires: { smallGroups: ["view"] },
        },
        {
          labelKey: "dashboardPeople",
          href: "/dashboard/people",
          requires: { smallGroups: ["view"] },
        },
        {
          labelKey: "dashboardPrayer",
          href: "/dashboard/prayer",
          requires: { smallGroups: ["view"] },
        },
        // Insights rule 31: the last item. The group is hidden from full roles by its `unless`, so
        // they never get it; the page itself refuses them (404) too.
        {
          labelKey: "dashboardActivity",
          href: "/dashboard/activity",
          requires: { smallGroups: ["view"] },
        },
      ],
    },
    {
      labelKey: "dashboard",
      icon: "dashboard",
      href: "/",
      unless: { smallGroups: ["view"] },
    },
    {
      labelKey: "conversations",
      icon: "conversations",
      href: "/conversations",
      conversations: true,
    },
    // Care spec rule 39: the filled open hands and a gold number (the caller's own overdue or due
    // cares).
    {
      labelKey: "care",
      icon: "care",
      href: "/care",
      requires: { care: ["view"] },
      care: true,
    },
    // Care spec rules 50 and 55: its own item next to Care, as well as the Care page's last tab. No
    // badge, an outline calendar icon (the open hands stay Care's). On /care/calendar it is the
    // highlighted item, not Care (the longest matching href wins, `components/sidebar.tsx`).
    {
      labelKey: "careCalendar",
      icon: "careCalendar",
      href: "/care/calendar",
      requires: { careLog: ["view"] },
    },
    // Prayer requests rule 22: a top-level item after Care (and Care calendar), no badge, the solid
    // praying-hands icon. Prayer & follow-up keeps its place under Dashboard.
    {
      labelKey: "prayer",
      icon: "prayer",
      href: "/prayer",
      requires: { prayerRequest: ["view"] },
    },
    {
      labelKey: "members",
      icon: "members",
      href: "/members",
      requires: { members: ["view", "all"] },
    },
    {
      labelKey: "guests",
      icon: "guests",
      href: "/guests",
      requires: { guests: ["view", "all"] },
      feature: "guestGroups",
    },
    {
      labelKey: "groups",
      icon: "groups",
      items: [
        {
          labelKey: "groupsList",
          href: "/groups",
          requires: { smallGroups: ["view"] },
        },
        {
          labelKey: "groupsReports",
          href: "/groups/reports",
          requires: { smallGroups: ["view"] },
        },
      ],
    },
    {
      labelKey: "applications",
      icon: "applications",
      href: "/applications",
      requires: { membershipApplications: ["view"] },
    },
    {
      labelKey: "access",
      icon: "access",
      items: [
        {
          labelKey: "users",
          href: "/users",
          requires: { user: ["list"] },
        },
        {
          labelKey: "invites",
          href: "/users/invites",
          requires: { invites: ["create"] },
        },
      ],
    },
  ] satisfies NavItem[],
};

/**
 * The nav the caller sees: items for features that are on, items and links whose `requires` pass and whose `unless` doesn't, and
 * groups left with no link dropped. The pages make the same checks (`notFound()`).
 */
export function getVisibleNavItems(
  permissions: Permissions,
  features: MeFeatures,
): NavItem[] {
  const visible = (entry: {
    requires?: PermissionCheck;
    unless?: PermissionCheck;
    conversations?: true;
    feature?: keyof MeFeatures;
  }) =>
    (!entry.feature || features[entry.feature]) &&
    (!entry.conversations || canSeeConversationsInbox(permissions)) &&
    (!entry.requires || can(permissions, entry.requires)) &&
    (!entry.unless || !can(permissions, entry.unless));

  return siteConfig.navItems.flatMap((item: NavItem) => {
    if (!visible(item)) return [];
    if (!item.items) return [item];

    const items = item.items.filter(visible);

    return items.length > 0 ? [{ ...item, items }] : [];
  });
}
