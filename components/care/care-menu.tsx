"use client";

import type { CareLogEntry } from "@/api/care-log-api/types";
import type { CareFormSource } from "./care-form";
import type { CareLogPerson, CareLogSourceInfo } from "./care-log-form";
import type { ComponentType, ReactNode, SVGProps } from "react";
import type { Permissions } from "@/lib/auth/permissions";
import type { Locale } from "@/lib/locale-shared";

import {
  EllipsisHorizontalIcon,
  LinkIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";
import { Dropdown } from "@heroui/react";
import clsx from "clsx";
import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { AddToCareDialog } from "./add-to-care-dialog";
import { CareFormDialog } from "./care-form";
import { LogCareDialog } from "./log-care-button";

import { CareIcon } from "@/components/icons";
import { can } from "@/lib/auth/permissions";
import { careTitleKey } from "@/lib/care-log-format";
import { usePermissions, useViewerMemberId } from "@/lib/contexts/user-context";
import { formatCalendarRowDate } from "@/lib/format-date";
import { firstNameOf } from "@/lib/report-items";

type Dialog = "log" | "start" | "add";

/**
 * Whether an entry can move into a care at all: its author (`canEdit`) or `careLog: all`, and not
 * already inside a care (`canEdit` is false once it is cancelled; an elder can still move it).
 */
function canMoveEntry(entry: CareLogEntry, permissions: Permissions): boolean {
  return (
    (entry.canEdit || can(permissions, { careLog: ["all"] })) &&
    entry.visibility !== null &&
    !entry.careCase
  );
}

/** Whether `CareMenu` has anything to offer for an entry: the same test it draws itself by. */
export function hasEntryCareMenuActions(
  entry: CareLogEntry,
  permissions: Permissions,
): boolean {
  return (
    canMoveEntry(entry, permissions) &&
    (can(permissions, { care: ["create"] }) ||
      can(permissions, { care: ["update"] }))
  );
}

/**
 * The actions row under a timeline entry: `children` (the row's own buttons, when `hasOther`) and the
 * ⋯ care menu. Nothing is drawn, not even the wrapper, when neither applies; the permissions are
 * read here so the (server-rendered) timeline row doesn't need them.
 */
export function EntryActions({
  entry,
  hasOther,
  today,
  ariaLabel,
  children,
}: {
  entry: CareLogEntry;
  /** True when `children` holds a button or more. */
  hasOther: boolean;
  today: string;
  ariaLabel: string;
  children: ReactNode;
}) {
  const permissions = usePermissions();

  if (!hasOther && !hasEntryCareMenuActions(entry, permissions)) return null;

  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
      {children}
      <CareMenu
        ariaLabel={ariaLabel}
        entry={entry}
        size="inline"
        today={today}
      />
    </span>
  );
}

interface Common {
  /** "More actions for Lucía". */
  ariaLabel: string;
  today: string;
  size?: "table" | "card" | "inline";
  className?: string;
}

/** A report row, section or thread: *Log care*, *Start care* and *Add to care…*. */
interface ForSource extends Common {
  /** The *Log care* item's second line: "A call, message, meeting or visit about Lucía". */
  description: string;
  people: CareLogPerson[];
  source: CareLogSourceInfo;
  /**
   * An attendance row's observation. *Start care* and *Add to care…* are offered for an attendance
   * row only when it has one, and *Start care* begins with it as the description.
   */
  observation?: string;
  entry?: undefined;
}

/** A care log entry (the timeline's `careLog` rows and the entry page): *Start care* and *Add to care…*. */
interface ForEntry extends Common {
  entry: CareLogEntry;
  description?: undefined;
  people?: undefined;
  source?: undefined;
  observation?: undefined;
}

function Item({
  icon: Icon,
  title,
  description,
  onAction,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description: string;
  onAction: () => void;
}) {
  return (
    <Dropdown.Item
      className="min-h-0 items-start gap-3 rounded-[10px] px-3 py-2.5 data-focused:bg-surface-secondary data-hovered:bg-surface-secondary"
      textValue={title}
      onAction={onAction}
    >
      <Icon
        aria-hidden="true"
        className="mt-px size-[18px] shrink-0 text-heading"
        strokeWidth={1.7}
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-[14.5px] font-semibold text-heading">
          {title}
        </span>
        <span className="text-[12.5px] leading-[1.4] text-muted">
          {description}
        </span>
      </span>
    </Dropdown.Item>
  );
}

/**
 * The ⋯ care menu of a report row, a section, a thread or a care log entry (the `CareMenu` board).
 * *Log care* opens the care log form with *From* and the people filled in. *Start care* (`care:
 * create`) and *Add to care…* (`care: update`) take the same source into a care; for an entry they
 * move it in (`entry.canEdit`, or `careLog: all` for an entry someone else wrote), and an entry
 * already inside a care shows neither (409 `in_care`; it has its "Care: {title}" chip instead).
 * With nothing to offer the menu is not drawn.
 */
export function CareMenu({
  ariaLabel,
  description,
  people,
  source,
  observation,
  entry,
  today,
  size = "table",
  className,
}: ForSource | ForEntry) {
  const t = useTranslations("CareLog");
  const tCare = useTranslations("Care");
  const locale = useLocale() as Locale;
  const permissions = usePermissions();
  const viewerMemberId = useViewerMemberId();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function changeDialog(next: Dialog | null) {
    setDialog(next);

    // The menu has closed by now and took the focus with it: put it back on the ⋯ button.
    if (next === null) {
      window.requestAnimationFrame(() => trigger.current?.focus());
    }
  }

  // What *Start care* and *Add to care…* take in, and who it is about.
  let careSource: CareFormSource | null = null;
  let aboutPeople: CareLogPerson[] = people ?? [];
  let text: string | undefined;

  if (entry) {
    // Only an entry the viewer wrote (`canEdit`) or any entry with `careLog: all`, and that isn't in
    // a care. (`canEdit` is false once an entry is cancelled; an elder can still move it.)
    const date = formatCalendarRowDate(entry.occurredOn, locale);

    if (canMoveEntry(entry, permissions)) {
      careSource = {
        input: { kind: "careLogEntry", entryId: entry.id },
        label: `${t(careTitleKey(entry))} · ${date}`,
        href: `/care-log/${entry.id}`,
        quote: entry.text ?? undefined,
        entryDate: date,
        entryKind: entry.kind,
        entryFirstName: entry.people[0]
          ? firstNameOf(entry.people[0].name)
          : undefined,
      };
    }

    aboutPeople = entry.people.flatMap((person) => {
      const id = person.memberId ?? person.guestId;

      return id === null
        ? []
        : [
            {
              type: person.memberId !== null ? "member" : "guest",
              id,
              name: person.name,
            } as CareLogPerson,
          ];
    });
    text = entry.text ?? undefined;
  } else if (source?.input) {
    // An attendance row is only worth a care when it has an observation to start from (rule 34).
    if (source.input.kind !== "attendance" || observation) {
      careSource = {
        input: source.input,
        label: source.label,
        href: source.href,
        quote: observation,
      };
      text = observation;
    }
  }

  const canLog = !entry;
  const canStart =
    careSource !== null && can(permissions, { care: ["create"] });
  const canAdd = careSource !== null && can(permissions, { care: ["update"] });

  if (!canLog && !canStart && !canAdd) return null;

  return (
    <>
      <Dropdown.Root>
        <Dropdown.Trigger
          ref={trigger}
          aria-label={ariaLabel}
          className={clsx(
            "flex shrink-0 items-center justify-center rounded-[10px] border border-border bg-surface text-heading hover:bg-surface-secondary aria-expanded:border-accent aria-expanded:bg-surface-secondary data-pressed:transform-none",
            size === "card" ? "size-11" : "size-10",
            className,
          )}
        >
          <EllipsisHorizontalIcon
            aria-hidden="true"
            className="size-[18px]"
            strokeWidth={2}
          />
        </Dropdown.Trigger>
        <Dropdown.Popover
          className="w-[300px] max-w-[calc(100vw-2rem)] rounded-[14px] border border-overlay-border bg-surface p-0 shadow-overlay-menu"
          offset={8}
          placement="bottom end"
        >
          <Dropdown.Menu aria-label={ariaLabel} className="gap-0 p-1.5">
            {canLog && (
              <Item
                description={description ?? ""}
                icon={PencilIcon}
                title={t("log")}
                onAction={() => setDialog("log")}
              />
            )}
            {canStart && (
              <Item
                description={tCare("menu.startDesc")}
                icon={CareIcon}
                title={tCare("menu.start")}
                onAction={() => setDialog("start")}
              />
            )}
            {canAdd && (
              <Item
                description={tCare("menu.addDesc")}
                icon={LinkIcon}
                title={tCare("menu.add")}
                onAction={() => setDialog("add")}
              />
            )}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown.Root>
      {canLog && (
        <LogCareDialog
          open={dialog === "log"}
          people={people}
          source={source}
          today={today}
          onOpenChange={(open) => changeDialog(open ? "log" : null)}
        />
      )}
      {dialog === "start" && careSource && (
        <CareFormDialog
          isElder={can(permissions, { care: ["all"] })}
          mode={{
            type: "start",
            people: aboutPeople,
            description: text,
            source: careSource,
          }}
          today={today}
          viewerMemberId={viewerMemberId}
          onOpenChange={(open) => changeDialog(open ? "start" : null)}
        />
      )}
      {dialog === "add" && careSource && (
        <AddToCareDialog
          people={aboutPeople}
          source={careSource}
          onOpenChange={(open) => changeDialog(open ? "add" : null)}
        />
      )}
    </>
  );
}
