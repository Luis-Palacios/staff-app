"use client";

import type { SmallGroupRole } from "@/api/members-api/types";
import type { SmallGroupMember } from "@/api/small-groups-api/types";
import type { Locale } from "@/lib/locale-shared";
import type { DragEndEvent } from "@dnd-kit/core";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";
import { Button } from "@heroui/react";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";

import { InitialsAvatar } from "@/components/initials-avatar";
import { StatusBadge, type StatusBadgeProps } from "@/components/status-badge";
import { formatCalendarDate } from "@/lib/format-date";

const ROLE_BADGE: Record<
  SmallGroupRole,
  Pick<StatusBadgeProps, "tone" | "variant">
> = {
  leader: { tone: "warning", variant: "solid-dot" },
  co_leader: { tone: "accent", variant: "solid-dot" },
  member: { tone: "neutral", variant: "ring-dot" },
};

export function rosterItemId(member: SmallGroupMember): string {
  return `${member.person.type}-${member.person.id}`;
}

function SortableRosterRow({
  member,
  index,
  total,
  isDisabled,
  onMove,
}: {
  member: SmallGroupMember;
  index: number;
  total: number;
  isDisabled: boolean;
  onMove: (from: number, to: number) => void;
}) {
  const tCard = useTranslations("GroupMembersCard");
  const tm = useTranslations("GroupMembers");
  const tRole = useTranslations("SmallGroupRole");
  const locale = useLocale() as Locale;
  const id = rosterItemId(member);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: isDisabled });

  const isGuest = member.person.type === "guest";
  const roleLabel = isGuest ? tm("guestBadge") : tRole(member.role);
  const badgeProps = isGuest
    ? { tone: "neutral" as const, variant: "ring-dot" as const }
    : ROLE_BADGE[member.role];

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      className={clsx(
        "relative flex items-center gap-2.5 py-2.5 sm:gap-3.5 sm:py-3",
        isDragging
          ? "z-10 -mx-2 rounded-xl bg-surface px-2 shadow-[var(--shadow-float)] ring-2 ring-accent"
          : "border-t border-separator first:border-t-0",
      )}
      style={style}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={member.person.name}
        className={clsx(
          "flex h-10 w-7 shrink-0 touch-none items-center justify-center rounded-lg transition-colors",
          isDragging
            ? "cursor-grabbing bg-surface-secondary text-heading"
            : "cursor-grab text-subtle hover:bg-surface-secondary hover:text-heading",
          isDisabled && "pointer-events-none opacity-50",
        )}
        disabled={isDisabled}
      >
        <svg
          aria-hidden="true"
          className="h-5 w-3.5"
          fill="currentColor"
          viewBox="0 0 14 20"
        >
          <circle cx="4" cy="4" r="1.6" />
          <circle cx="10" cy="4" r="1.6" />
          <circle cx="4" cy="10" r="1.6" />
          <circle cx="10" cy="10" r="1.6" />
          <circle cx="4" cy="16" r="1.6" />
          <circle cx="10" cy="16" r="1.6" />
        </svg>
      </button>

      <InitialsAvatar name={member.person.name} />

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] font-semibold text-heading">
          {member.person.name}
        </span>
        <span className="text-[13px] text-muted sm:hidden">{roleLabel}</span>
        <span className="hidden text-[13px] text-muted sm:block">
          {tCard("joined", {
            date: formatCalendarDate(member.joinedAt, locale),
          })}
        </span>
      </div>

      <span className="hidden shrink-0 sm:inline-flex">
        <StatusBadge tone={badgeProps.tone} variant={badgeProps.variant}>
          {roleLabel}
        </StatusBadge>
      </span>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          isIconOnly
          aria-label={tm("moveUp", { name: member.person.name })}
          className="size-11 sm:size-9"
          isDisabled={isDisabled || index === 0}
          variant="outline"
          onPress={() => onMove(index, index - 1)}
        >
          <ChevronUpIcon
            aria-hidden="true"
            className="size-4"
            strokeWidth={2}
          />
        </Button>
        <Button
          isIconOnly
          aria-label={tm("moveDown", { name: member.person.name })}
          className="size-11 sm:size-9"
          isDisabled={isDisabled || index === total - 1}
          variant="outline"
          onPress={() => onMove(index, index + 1)}
        >
          <ChevronDownIcon
            aria-hidden="true"
            className="size-4"
            strokeWidth={2}
          />
        </Button>
      </div>
    </li>
  );
}

export function ReorderRosterList({
  items,
  isDisabled,
  labelledBy,
  describedBy,
  onChange,
}: {
  items: SmallGroupMember[];
  isDisabled: boolean;
  labelledBy: string;
  describedBy: string;
  onChange: (next: SmallGroupMember[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const ids = items.map(rosterItemId);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));

    if (oldIndex === -1 || newIndex === -1) return;

    onChange(arrayMove(items, oldIndex, newIndex));
  }

  function handleMove(from: number, to: number) {
    if (to < 0 || to >= items.length) return;

    onChange(arrayMove(items, from, to));
  }

  return (
    <DndContext
      collisionDetection={closestCenter}
      id="group-roster-dnd"
      sensors={sensors}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul
          aria-describedby={describedBy}
          aria-labelledby={labelledBy}
          className="flex flex-col"
        >
          {items.map((member, index) => (
            <SortableRosterRow
              key={rosterItemId(member)}
              index={index}
              isDisabled={isDisabled}
              member={member}
              total={items.length}
              onMove={handleMove}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
