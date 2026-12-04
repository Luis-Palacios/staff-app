"use client";

import type { CareLogPerson } from "@/components/care/care-log-form";

import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { Button, buttonVariants } from "@heroui/react";
import clsx from "clsx";
import NextLink from "next/link";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { CareFormDialog } from "@/components/care/care-form";
import { LogCareButton } from "@/components/care/log-care-button";
import { can } from "@/lib/auth/permissions";
import { usePermissions, useViewerMemberId } from "@/lib/contexts/user-context";

/**
 * *Log care*, *Start care* and *Timeline* on a row of People to check on (rule 14). Each follows
 * its own rule and is left out, not disabled, when the viewer can't: *Log care* needs `careLog:
 * create` and a linked member (the API answers 409 `link` otherwise), *Start care* `care: create`,
 * *Timeline* a person the viewer may open. `compact` is the dashboard block's one small *Log care*.
 */
export function PersonCareActions({
  person,
  timelineHref,
  today,
  open = true,
  compact = false,
  returnFocusId,
}: {
  person: CareLogPerson;
  /** The person's Timeline tab; null when the viewer can't open them. */
  timelineHref: string | null;
  /** The church's today, "YYYY-MM-DD". */
  today: string;
  /** An open row has the filled *Log care*; a checked-on row an outline one. */
  open?: boolean;
  compact?: boolean;
  /** The heading that gets the focus when a save moves the row away. */
  returnFocusId: string;
}) {
  const t = useTranslations("PeopleToCheckOn");
  const permissions = usePermissions();
  const viewerMemberId = useViewerMemberId();
  const [starting, setStarting] = useState(false);
  const startTrigger = useRef<HTMLButtonElement>(null);
  const canLog =
    viewerMemberId !== null && can(permissions, { careLog: ["create"] });
  // A checked-on row only offers *Log care* and *Timeline* (the board).
  const canStart = open && !compact && can(permissions, { care: ["create"] });

  function changeStarting(next: boolean) {
    setStarting(next);

    if (!next) {
      window.requestAnimationFrame(() => startTrigger.current?.focus());
    }
  }

  return (
    <>
      {canLog && (
        <LogCareButton
          withIcon
          ariaLabel={t("logCareFor", { name: person.name })}
          className={clsx(
            "justify-center whitespace-nowrap",
            compact
              ? "h-10 px-3.5 text-sm"
              : "h-11 px-3.5 text-sm max-md:flex-1",
          )}
          label={t("logCare")}
          people={[person]}
          returnFocusId={returnFocusId}
          today={today}
          variant={open && !compact ? "primary" : "outline"}
        />
      )}
      {canStart && (
        <Button
          ref={startTrigger}
          aria-label={t("startCareFor", { name: person.name })}
          className="h-11 whitespace-nowrap px-3.5 text-sm font-semibold max-md:flex-1"
          variant="outline"
          onPress={() => setStarting(true)}
        >
          {t("startCare")}
        </Button>
      )}
      {!compact && timelineHref && (
        <NextLink
          aria-label={t("timelineFor", { name: person.name })}
          className={buttonVariants({
            variant: "outline",
            className:
              "h-11 gap-1.5 whitespace-nowrap px-3.5 text-sm font-semibold text-heading max-md:flex-1",
          })}
          href={timelineHref}
        >
          {t("timeline")}
          <ChevronRightIcon
            aria-hidden="true"
            className="size-3.5"
            strokeWidth={2}
          />
        </NextLink>
      )}
      {starting && (
        <CareFormDialog
          isElder={can(permissions, { care: ["all"] })}
          mode={{ type: "start", people: [person] }}
          today={today}
          viewerMemberId={viewerMemberId}
          onOpenChange={changeStarting}
        />
      )}
    </>
  );
}
