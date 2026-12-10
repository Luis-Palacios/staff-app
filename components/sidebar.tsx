"use client";

import type {
  ChurchContext,
  HeroIcon,
  NavIconName,
  NavItem,
} from "@/config/site";

import { Disclosure } from "@heroui/react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import {
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  HandRaisedIcon,
  ShieldCheckIcon,
  Squares2X2Icon,
  UserGroupIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";

import { CareIcon, CloseIcon, PrayerIcon } from "@/components/icons";
import { EkklesiaioLogo } from "@/components/brand/ekklesiaio-logo";
import { ChurchContextCard } from "@/components/brand/church-context";
import { getVisibleNavItems } from "@/config/site";
import { useFeatures, usePermissions } from "@/lib/contexts/user-context";

// Heroicons outline (24px grid), drawn at stroke 1.6 by `NavIcon` below.
const iconRegistry: Record<NavIconName, HeroIcon> = {
  dashboard: Squares2X2Icon,
  members: UsersIcon,
  guests: HandRaisedIcon,
  groups: UserGroupIcon,
  applications: DocumentTextIcon,
  conversations: ChatBubbleLeftRightIcon,
  care: CareIcon,
  careCalendar: CalendarDaysIcon,
  prayer: PrayerIcon,
  access: ShieldCheckIcon,
};

const resolveIcon = (icon: NavItem["icon"]) =>
  typeof icon === "string" ? iconRegistry[icon] : icon;

// My profile lives under /users but isn't the Users list: it highlights nothing.
const MY_PROFILE_PATH = "/users/me";

const isActivePath = (pathname: string, href: string) => {
  if (
    pathname === MY_PROFILE_PATH ||
    pathname.startsWith(`${MY_PROFILE_PATH}/`)
  )
    return false;

  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
};

// The links to "/" don't prefetch: see generateMetadata in app/(app)/page.tsx.
const prefetchFor = (href: string) => (href === "/" ? false : undefined);

// Top-level rows (leaf links and group triggers); colors are set per state.
const rowBase =
  "flex min-h-[42px] items-center gap-3 rounded-[10px] px-3 text-[14.5px] transition-colors";

// Resting rows only: on the active leaf, hover:bg-white/5 would replace navy-800.
const rowRest = "font-medium text-on-dark hover:bg-white/5 hover:text-white";

// Icons sit muted at rest and turn gold when their row (or a child) is active.
const iconClass = (active: boolean) =>
  clsx("size-5 shrink-0", active ? "text-gold-500" : "text-muted-on-dark");

/**
 * What the Conversations item shows: the gold number while something waits for the caller's reply,
 * else a light dot while a thread is unread (report conversations rule 17), else nothing.
 */
export interface ConversationsSignal {
  /** Needs my reply: the gold number (0 hides it). */
  waiting: number;
  /** A thread has a comment by someone else the caller hasn't opened. */
  unread: boolean;
}

interface SidebarProps {
  /** The ministry and church shown under the logo. */
  context: ChurchContext;
  /** The Conversations item's number and unread dot. */
  conversations: ConversationsSignal;
  /** The Care item's number: the caller's own cares overdue or due (0 hides it). */
  careBadge: number;
  isOpen: boolean;
  onNavigate: () => void;
}

const LeafLink = ({
  item,
  badge = 0,
  badgeLabelKey = "conversations",
  dot = false,
  active,
  onNavigate,
}: {
  item: NavItem;
  /** A count shown as a gold pill; 0 hides it. */
  badge?: number;
  /** Which message words the pill for screen readers ("waiting for your reply" or "need attention"). */
  badgeLabelKey?: "conversations" | "care";
  /** A light dot with no number, shown only while `badge` is 0 (one signal at a time). */
  dot?: boolean;
  /** Whether this is the page's item (`Sidebar` works it out across all the links). */
  active: boolean;
  onNavigate: () => void;
}) => {
  const t = useTranslations("Nav");
  const tConv = useTranslations("Conversations");
  const tCare = useTranslations("Care");
  const Icon = resolveIcon(item.icon);

  return (
    <NextLink
      aria-current={active ? "page" : undefined}
      className={clsx(
        rowBase,
        active ? "bg-navy-800 font-semibold text-white" : rowRest,
      )}
      href={item.href!}
      prefetch={prefetchFor(item.href!)}
      onClick={onNavigate}
    >
      <Icon className={iconClass(active)} strokeWidth={1.6} />
      <span className="flex-1">{t(item.labelKey)}</span>
      {badge > 0 && (
        <span
          aria-label={
            badgeLabelKey === "care"
              ? tCare("badgeLabel", { count: String(badge) })
              : tConv("badgeLabel", { count: String(badge) })
          }
          className="min-w-[22px] rounded-full bg-gold-500 px-1.5 py-px text-center text-xs font-bold tabular-nums text-navy-900"
        >
          {badge}
        </span>
      )}
      {badge === 0 && dot && (
        <>
          {/* Centred where the 22px pill sits. Light, never gold: it never reads as "waiting". */}
          <span
            aria-hidden="true"
            className="mr-[7px] size-2 shrink-0 rounded-full bg-heading-on-dark"
          />
          <span className="sr-only">{tConv("unreadDotLabel")}</span>
        </>
      )}
    </NextLink>
  );
};

const CollapsibleItem = ({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  onNavigate: () => void;
}) => {
  const t = useTranslations("Nav");
  const Icon = resolveIcon(item.icon);
  const children = item.items ?? [];
  // The child with the longest matching href wins, so `/groups/6` marks List
  // while `/groups/reports` still marks Reports (not both).
  const activeHref = children
    .filter((child) => isActivePath(pathname, child.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const hasActiveChild = activeHref !== undefined;
  const [expanded, setExpanded] = useState(hasActiveChild);

  // Opens when navigation lands inside the group; never force-closes it, so a
  // group the user opened by hand stays open.
  useEffect(() => {
    if (hasActiveChild) setExpanded(true);
  }, [hasActiveChild]);

  return (
    <Disclosure isExpanded={expanded} onExpandedChange={setExpanded}>
      <Disclosure.Trigger
        // A group never gets the filled active state: only its icon turns
        // gold, and the active child carries the highlight.
        className={clsx(rowBase, rowRest, "w-full")}
      >
        <Icon className={iconClass(hasActiveChild)} strokeWidth={1.6} />
        <span className="flex-1 text-left">{t(item.labelKey)}</span>
        <Disclosure.Indicator className="size-3.5 text-muted-on-dark" />
      </Disclosure.Trigger>
      <Disclosure.Content>
        <Disclosure.Body className="!p-0 !pt-0.5 !pb-1.5">
          <ul className="ml-[22px] flex flex-col gap-0.5 border-l border-white/12 pl-3.5">
            {children.map((child) => {
              const active = child.href === activeHref;

              return (
                <li key={child.href}>
                  <NextLink
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "block rounded-lg px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-gold-500/14 font-semibold text-gold-300"
                        : "font-medium text-on-dark hover:bg-white/5 hover:text-white",
                    )}
                    href={child.href}
                    prefetch={prefetchFor(child.href)}
                    onClick={onNavigate}
                  >
                    {t(child.labelKey)}
                  </NextLink>
                </li>
              );
            })}
          </ul>
        </Disclosure.Body>
      </Disclosure.Content>
    </Disclosure>
  );
};

export const Sidebar = ({
  context,
  conversations,
  careBadge,
  isOpen,
  onNavigate,
}: SidebarProps) => {
  const t = useTranslations("Sidebar");
  const pathname = usePathname();
  const navItems = getVisibleNavItems(usePermissions(), useFeatures());
  // As inside a group: the link with the longest matching href wins, so `/care/calendar` marks
  // Care calendar and not Care as well.
  const activeHref = navItems
    .flatMap((item) => (item.items || !item.href ? [] : [item.href]))
    .filter((href) => isActivePath(pathname, href))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <>
      {/* Mobile backdrop */}
      <div
        aria-hidden="true"
        className={clsx(
          "fixed inset-0 z-40 bg-backdrop backdrop-blur-sm transition-opacity lg:hidden",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onNavigate}
      />

      <aside
        className={clsx(
          // The rail is navy in both modes (bg-rail), so its contents use the
          // raw on-dark palette rather than theme-aware tokens. The focus halo
          // is redefined too: light mode's gold-800 ring is meant for paper.
          // --focus covers HeroUI controls (ring-focus); --shadow-focus covers
          // our plain links (the global :focus-visible rule).
          "fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-rail-edge bg-rail text-on-dark",
          "[--focus:var(--color-gold-500)] [--shadow-focus:0_0_0_2px_var(--color-navy-900),0_0_0_4px_var(--color-gold-500)]",
          "transition-transform duration-200 ease-out",
          "lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-4">
          <NextLink
            aria-label={t("home")}
            className="flex items-center rounded-lg"
            href="/"
            prefetch={prefetchFor("/")}
            onClick={onNavigate}
          >
            <EkklesiaioLogo size={21} tone="on-dark" />
          </NextLink>
          <button
            aria-label={t("closeMenu")}
            className="rounded-lg p-1 text-muted-on-dark hover:bg-white/5 hover:text-white lg:hidden"
            onClick={onNavigate}
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <ChurchContextCard className="mx-3.5 mb-3.5" context={context} />

        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-1.5">
          {navItems.map((item) =>
            item.items ? (
              <CollapsibleItem
                key={item.labelKey}
                item={item}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ) : (
              <LeafLink
                key={item.labelKey}
                active={item.href === activeHref}
                badge={
                  item.conversations
                    ? conversations.waiting
                    : item.care
                      ? careBadge
                      : 0
                }
                badgeLabelKey={item.care ? "care" : "conversations"}
                dot={item.conversations ? conversations.unread : false}
                item={item}
                onNavigate={onNavigate}
              />
            ),
          )}
        </nav>

        <p className="px-5 pt-4 pb-5 text-xs text-muted-on-dark">
          {t("footer", { version: process.env.NEXT_PUBLIC_APP_VERSION ?? "" })}
        </p>
      </aside>
    </>
  );
};
