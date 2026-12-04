"use client";

import type {
  CareCaseDetail,
  CareMovePreview,
  CareOwnerOption,
  CareSourceInput,
  CareUpdateInput,
  CareVisibility,
} from "@/api/care-cases-api/types";
import type { CareLogKind } from "@/api/care-log-api/types";
import type { CareLogPerson } from "./care-log-form";
import type { PickerOption } from "./care-picker-panel";
import type { RefObject } from "react";

import {
  LockClosedIcon,
  PlusIcon,
  UsersIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  Button,
  Description,
  Input,
  Label,
  Modal,
  TextArea,
  TextField,
} from "@heroui/react";
import clsx from "clsx";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import { CareDatePicker } from "./care-date-picker";
import { CarePickerPanel } from "./care-picker-panel";
import { MoveNote } from "./move-note";

import {
  createCareAction,
  getCareMovePreviewAction,
  listCareOwnerOptionsAction,
  updateCareAction,
} from "@/app/(app)/_actions/care-actions";
import { searchCareLogPeopleAction } from "@/app/(app)/_actions/care-log-actions";
import { showToast } from "@/components/toast-host";
import { addDays } from "@/lib/care-format";
import { firstNameOf } from "@/lib/report-items";
import { useMediaQuery } from "@/lib/use-media-query";

const MAX_PEOPLE = 20;
const SEARCH_DELAY_MS = 250;
const MAX_TITLE = 120;
const MAX_DESCRIPTION = 4000;
const MAX_PRAYER = 280;
/** What `checkInSuggestionDays` says before there is a detail to read it from (the API's 3 and 14). */
const URGENT_DAYS = 3;
const OPEN_DAYS = 14;

/** Where a care starts from: nothing, a report row, section or thread, or a care log entry. */
export interface CareFormSource {
  input: CareSourceInput;
  /** Already translated: "Attendance · Jóvenes Bello Horizonte, Thu, Sep 24". */
  label: string;
  /** Opens the source for whoever can see it. */
  href?: string;
  /** What the source says (an observation, an entry's text), shown under the label. */
  quote?: string;
  /** An entry's date, already formatted, for *Add to care…*. */
  entryDate?: string;
  /** An entry's kind and its people's first names, so the copy says "your call", "Marisol's". */
  entryKind?: CareLogKind;
  entryFirstNames?: string[];
}

/** The From card's heading follows what the care starts from. */
function fromKey(input: CareSourceInput) {
  switch (input.kind) {
    case "attendance":
      return "fromNote";
    case "section":
      return input.section === "followUp" ? "fromFollowUp" : "fromItem";
    case "conversation":
      return "fromThread";
    case "careLogEntry":
      return "fromEntry";
  }
}

export type CareFormMode =
  | {
      type: "start";
      people?: CareLogPerson[];
      /** An entry's own text, to start from. */
      description?: string;
      source?: CareFormSource;
    }
  | { type: "edit"; care: CareCaseDetail };

function personKey(person: Pick<CareLogPerson, "type" | "id">): string {
  return `${person.type}:${person.id}`;
}

/**
 * *Start care* and *Edit care* (the `StartCareForm` board): a dialog from `md` up, a sheet below.
 * Starting asks for who it is about, what is going on, who can see it (nothing is chosen for you),
 * the owners, whether it is urgent and the first check-in. Editing is the same form prefilled,
 * without owners, check-in or status, and sends only what changed. It mounts only while open.
 */
export function CareFormDialog({
  mode,
  today,
  isElder,
  viewerMemberId,
  onOpenChange,
}: {
  mode: CareFormMode;
  /** The church's today, "YYYY-MM-DD". */
  today: string;
  /** `care: all`: no warning about choosing *Elders and owners* without owning it. */
  isElder: boolean;
  viewerMemberId: number | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  return (
    <Modal.Backdrop isOpen onOpenChange={onOpenChange}>
      <Modal.Container
        className={isDesktop ? undefined : "p-0 sm:w-full sm:p-0"}
        placement={isDesktop ? "center" : "bottom"}
        size="lg"
      >
        <Modal.Dialog
          className={clsx(
            "flex max-h-[calc(100dvh-1.5rem)] flex-col gap-0 overflow-hidden p-0",
            isDesktop
              ? "sm:max-w-[640px]"
              : "max-w-none rounded-b-none rounded-t-panel",
          )}
        >
          <FormBody
            isDesktop={isDesktop}
            isElder={isElder}
            mode={mode}
            today={today}
            viewerMemberId={viewerMemberId}
            onClose={() => onOpenChange(false)}
          />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p className="text-[13px] text-danger" role="alert">
      {message}
    </p>
  );
}

type Errors = Partial<
  Record<
    | "title"
    | "description"
    | "people"
    | "others"
    | "visibility"
    | "nextCheckIn"
    | "prayer"
    | "owners",
    string
  >
>;

function FormBody({
  mode,
  today,
  isElder,
  viewerMemberId,
  isDesktop,
  onClose,
}: {
  mode: CareFormMode;
  today: string;
  isElder: boolean;
  viewerMemberId: number | null;
  isDesktop: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("Care.form");
  const tErrors = useTranslations("Care.errors");
  const tCare = useTranslations("Care");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const editing = mode.type === "edit";
  const care = mode.type === "edit" ? mode.care : null;
  const source = mode.type === "start" ? (mode.source ?? null) : null;

  const [title, setTitle] = useState(care?.title ?? "");
  const [description, setDescription] = useState(
    care?.description ??
      (mode.type === "start" ? (mode.description ?? "") : ""),
  );
  const [people, setPeople] = useState<CareLogPerson[]>(() =>
    care
      ? care.people.flatMap((person) => {
          const id = person.memberId ?? person.guestId;

          return id === null
            ? []
            : [
                {
                  type: person.memberId !== null ? "member" : "guest",
                  id,
                  name: person.name,
                } as const,
              ];
        })
      : mode.type === "start"
        ? (mode.people ?? []).slice(0, MAX_PEOPLE)
        : [],
  );
  const [others, setOthers] = useState(care?.others ?? "");
  const [othersOpen, setOthersOpen] = useState(Boolean(care?.others));
  const [visibility, setVisibility] = useState<CareVisibility | null>(
    care?.visibility ?? null,
  );
  const [urgent, setUrgent] = useState(care?.urgent ?? false);
  const [prayer, setPrayer] = useState(care?.prayerSummary?.text ?? "");
  const [prayerOpen, setPrayerOpen] = useState(Boolean(care?.prayerSummary));
  const [iOwn, setIOwn] = useState(false);
  const [extraOwners, setExtraOwners] = useState<CareOwnerOption[]>([]);
  const [nextCheckIn, setNextCheckIn] = useState(addDays(today, OPEN_DAYS));
  const [checkInTouched, setCheckInTouched] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [preview, setPreview] = useState<CareMovePreview | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  // The people picker.
  const [picker, setPicker] = useState<"people" | "owners" | null>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<PickerOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [ownerOptions, setOwnerOptions] = useState<CareOwnerOption[] | null>(
    null,
  );
  const searchSeq = useRef(0);
  const results = useRef(new Map<string, CareLogPerson>());
  const pickerInput = useRef<HTMLInputElement>(null);

  const memberIdsAbout = new Set(
    people.filter((p) => p.type === "member").map((p) => p.id),
  );
  const viewerIsAbout =
    viewerMemberId !== null && memberIdsAbout.has(viewerMemberId);
  const entryId =
    source?.input.kind === "careLogEntry" ? source.input.entryId : null;

  // The suggested check-in follows *Urgent* until someone picks a date.
  useEffect(() => {
    if (!checkInTouched) {
      setNextCheckIn(addDays(today, urgent ? URGENT_DAYS : OPEN_DAYS));
    }
  }, [urgent, checkInTouched, today]);

  // An owner can't be one of the people it is about (422 `owner`).
  useEffect(() => {
    if (viewerIsAbout) setIOwn(false);

    setExtraOwners((current) =>
      current.filter((owner) => !memberIdsAbout.has(owner.memberId)),
    );
  }, [people]);

  // An entry moving in: what the care's audience does to who sees it.
  useEffect(() => {
    // The old note is dropped at once, so it never describes the previous choice while the new one loads.
    setPreview(null);
    setPreviewFailed(false);

    if (entryId === null || visibility === null) return;

    let cancelled = false;

    void getCareMovePreviewAction(entryId, { visibility }).then((result) => {
      if (cancelled) return;

      setPreview(result.ok ? result.value : null);
      setPreviewFailed(!result.ok);
    });

    return () => {
      cancelled = true;
    };
  }, [entryId, visibility]);

  // An entry moves in only once the note has said who will see it for the chosen visibility: never
  // while it loads, and not when it couldn't be read (a private entry could otherwise widen unannounced).
  const waitingForPreview =
    entryId !== null && visibility !== null && preview === null;

  useEffect(() => {
    if (picker) pickerInput.current?.focus();
  }, [picker]);

  // People search, after a short pause; a late answer to an old query is dropped.
  useEffect(() => {
    if (picker !== "people") return;

    const text = query.trim();

    if (text.length < 2) {
      searchSeq.current += 1;
      setFound([]);
      setSearching(false);
      setSearchFailed(false);

      return;
    }

    const seq = ++searchSeq.current;

    setSearching(true);

    const timer = window.setTimeout(async () => {
      const result = await searchCareLogPeopleAction(text);

      if (seq !== searchSeq.current) return;

      setSearching(false);
      setSearchFailed(!result.ok);

      if (!result.ok) return;

      const chosen = new Set(people.map(personKey));

      results.current = new Map(
        result.value.map(({ person }) => [personKey(person), person]),
      );
      setFound(
        result.value
          .filter(({ person }) => !chosen.has(personKey(person)))
          .map(({ person, groups, phoneLast4 }) => ({
            key: personKey(person),
            name: person.name,
            tag: person.type === "guest" ? t("guestWord") : undefined,
            detail:
              [
                groups.map((group) => group.name).join(" · "),
                phoneLast4 ? t("phoneEnds", { last4: phoneLast4 }) : "",
              ]
                .filter(Boolean)
                .join(" · ") || undefined,
          })),
      );
    }, SEARCH_DELAY_MS);

    return () => {
      // Leaving (another query, or the owners picker) drops an answer still on its way, so it can't
      // overwrite the other picker's `searching`, `searchFailed` or list.
      searchSeq.current += 1;
      window.clearTimeout(timer);
    };
    // `people` only filters the list; a new chip doesn't need a new search.
  }, [picker, query]);

  // Members who can own a care, asked for as the query changes.
  useEffect(() => {
    if (picker !== "owners") return;

    let cancelled = false;

    setSearching(true);

    const timer = window.setTimeout(() => {
      void listCareOwnerOptionsAction(query.trim() || undefined).then(
        (result) => {
          if (cancelled) return;

          setSearching(false);
          setSearchFailed(!result.ok);
          if (result.ok) setOwnerOptions(result.value);
        },
      );
    }, SEARCH_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [picker, query]);

  function openPicker(next: "people" | "owners") {
    setQuery("");
    setFound([]);
    setSearchFailed(false);
    setPicker(next);
  }

  function closePicker() {
    setPicker(null);
  }

  function pick(key: string) {
    if (picker === "people") {
      const person = results.current.get(key);

      if (person && people.length < MAX_PEOPLE) {
        setPeople((current) => [...current, person]);
        setErrors((current) => ({ ...current, people: undefined }));
      }
    } else {
      const option = ownerOptions?.find((o) => String(o.memberId) === key);

      if (option) setExtraOwners((current) => [...current, option]);
    }

    setQuery("");
    setFound([]);
    pickerInput.current?.focus();
  }

  const optionList: PickerOption[] =
    picker === "owners"
      ? (ownerOptions ?? [])
          .filter(
            (option) =>
              !extraOwners.some((o) => o.memberId === option.memberId) &&
              option.memberId !== viewerMemberId &&
              !memberIdsAbout.has(option.memberId),
          )
          .map((option) => ({
            key: String(option.memberId),
            name: option.name,
          }))
      : found;
  const pickerStatus = searchFailed
    ? t("searchFailed")
    : picker === "people" && query.trim().length < 2
      ? t("searchHint")
      : searching
        ? t("searching")
        : optionList.length === 0
          ? picker === "owners"
            ? t("ownerNone")
            : t("noResults")
          : null;

  function fail(code: string, message: string) {
    if (code === "title") setErrors({ title: message });
    else if (code === "description") setErrors({ description: message });
    else if (code === "people") setErrors({ people: message });
    else if (code === "others") setErrors({ others: message });
    else if (code === "visibility") setErrors({ visibility: message });
    else if (code === "check_in") setErrors({ nextCheckIn: message });
    else if (code === "prayer_summary") setErrors({ prayer: message });
    else if (code === "owner_invalid") setErrors({ owners: message });
    else setBanner(message);
  }

  function save() {
    const next: Errors = {};
    const text = title.trim();
    const body = description.trim();

    if (!text || text.length > MAX_TITLE) next.title = tErrors("title");
    if (!body || body.length > MAX_DESCRIPTION) {
      next.description = tErrors("description");
    }

    if (people.length < 1 || people.length > MAX_PEOPLE) {
      next.people = tErrors("people");
    }

    if (visibility === null) next.visibility = tErrors("visibility");
    if (!editing && nextCheckIn < today) next.nextCheckIn = tErrors("check_in");
    if (prayerOpen && prayer.trim().length > MAX_PRAYER) {
      next.prayer = tErrors("prayer_summary");
    }

    setErrors(next);
    setBanner(null);

    if (
      Object.keys(next).length > 0 ||
      visibility === null ||
      waitingForPreview
    ) {
      return;
    }

    const personInputs = people.map((person) =>
      person.type === "member"
        ? { memberId: person.id }
        : { guestId: person.id },
    );

    startTransition(async () => {
      if (care) {
        const changes: CareUpdateInput = {};

        if (text !== care.title) changes.title = text;
        if (body !== care.description) changes.description = body;
        if (others.trim() !== (care.others ?? "")) {
          changes.others = others.trim() || null;
        }

        if (visibility !== care.visibility) changes.visibility = visibility;
        if (urgent !== care.urgent) changes.urgent = urgent;

        const before = care.people
          .map((p) =>
            p.memberId !== null ? `member:${p.memberId}` : `guest:${p.guestId}`,
          )
          .sort()
          .join();

        if (people.map(personKey).sort().join() !== before) {
          changes.people = personInputs;
        }

        const prayerText = prayerOpen ? prayer.trim() : "";

        if (prayerText !== (care.prayerSummary?.text ?? "")) {
          changes.prayerSummary = prayerText || null;
        }

        if (Object.keys(changes).length === 0) {
          onClose();

          return;
        }

        const result = await updateCareAction(care.id, changes);

        if (result.ok) {
          onClose();

          // An edit can take the viewer's own access away (a narrower audience).
          if (!result.value.canOpen) {
            showToast(tCare("noLongerOpen"));
            router.replace("/care");

            return;
          }

          // The action's revalidation already re-rendered the page.
          showToast(t("toastSaved"));
        } else {
          fail(result.code, result.message);
        }

        return;
      }

      const owners = [
        ...(iOwn && viewerMemberId !== null ? [viewerMemberId] : []),
        ...extraOwners.map((owner) => owner.memberId),
      ];
      const result = await createCareAction({
        title: text,
        description: body,
        people: personInputs,
        others: others.trim() || null,
        visibility,
        owners,
        urgent,
        nextCheckInOn: nextCheckIn,
        prayerSummary: prayerOpen && prayer.trim() ? prayer.trim() : null,
        source: source?.input ?? null,
      });

      if (result.ok) {
        onClose();
        showToast(t("toastStarted"));
        router.push(
          result.value.canOpen ? `/care/${result.value.id}` : "/care",
        );
      } else {
        fail(result.code, result.message);
      }
    });
  }

  const hasOwner = iOwn || extraOwners.length > 0;
  const suggestedDays = urgent ? URGENT_DAYS : OPEN_DAYS;

  return (
    <>
      {!isDesktop && (
        <span
          aria-hidden="true"
          className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border"
        />
      )}
      <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-4 md:px-6 md:pt-6">
        <div className="flex flex-col gap-1">
          <span className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-eyebrow">
            {tCare("eyebrow")}
          </span>
          <Modal.Heading className="font-display text-2xl font-medium leading-[1.15] text-heading md:text-[28px]">
            {editing ? t("editTitle") : t("startTitle")}
          </Modal.Heading>
        </div>
        <button
          aria-label={t("close")}
          className="-mr-2.5 -mt-1.5 flex size-11 shrink-0 items-center justify-center rounded-[10px] text-heading"
          type="button"
          onClick={onClose}
        >
          <XMarkIcon aria-hidden="true" className="size-5" strokeWidth={1.8} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto px-4 pb-5 pt-2.5 md:px-6 md:pb-6">
        {banner && (
          <p
            className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-soft-foreground"
            role="alert"
          >
            {banner}
          </p>
        )}
        {!editing && (
          <p className="text-[14px] leading-[1.5] text-muted">
            {t("guidance")}
          </p>
        )}
        {source && (
          <div className="flex flex-col gap-1 rounded-xl border border-border px-3.5 py-3">
            <span className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-muted">
              {t(fromKey(source.input))}
            </span>
            {source.href ? (
              <NextLink
                className="text-[14px] font-semibold text-link underline decoration-gold-500 underline-offset-[3px]"
                href={source.href}
                prefetch={false}
                target="_blank"
              >
                {source.label}
              </NextLink>
            ) : (
              <span className="text-[14px] text-heading">{source.label}</span>
            )}
            {source.quote && (
              <span className="line-clamp-3 text-[14px] italic text-muted">
                {`“${source.quote}”`}
              </span>
            )}
          </div>
        )}

        <TextField
          className="gap-1.5"
          isInvalid={Boolean(errors.title)}
          maxLength={MAX_TITLE}
          value={title}
          onChange={(value) => {
            setTitle(value);
            setErrors((current) => ({ ...current, title: undefined }));
          }}
        >
          <Label className="text-sm font-semibold text-heading">
            {t("title")}
          </Label>
          <Input
            autoComplete="off"
            className="h-11 text-[15px]"
            placeholder={t("titlePlaceholder")}
          />
          <Description className="text-[12.5px] text-muted">
            {t("titleHint")}
          </Description>
          <FieldError message={errors.title} />
        </TextField>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-heading" id="care-about">
            {t("about")}
          </span>
          <div
            aria-labelledby="care-about"
            className="flex flex-wrap items-center gap-2"
            role="group"
          >
            {people.map((person) => (
              <span
                key={personKey(person)}
                className="inline-flex h-9 items-center gap-0.5 rounded-full bg-accent-soft pl-3 pr-0.5 text-sm font-semibold text-accent-soft-foreground"
              >
                {person.name}
                <button
                  aria-label={t("removePerson", { name: person.name })}
                  className="flex size-8 items-center justify-center rounded-full"
                  type="button"
                  onClick={() =>
                    setPeople((current) =>
                      current.filter((p) => personKey(p) !== personKey(person)),
                    )
                  }
                >
                  <XMarkIcon
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={2}
                  />
                </button>
              </span>
            ))}
            {people.length < MAX_PEOPLE && (
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-field-border px-3 text-sm font-semibold text-heading hover:bg-surface-secondary"
                type="button"
                onClick={() => openPicker("people")}
              >
                <PlusIcon
                  aria-hidden="true"
                  className="size-[15px]"
                  strokeWidth={2}
                />
                {t("addPerson")}
              </button>
            )}
          </div>
          {picker === "people" && (
            <CarePickerPanel
              closeLabel={t("closePicker")}
              inputRef={pickerInput as RefObject<HTMLInputElement | null>}
              label={t("searchLabel")}
              options={optionList}
              placeholder={t("searchPlaceholder")}
              query={query}
              status={pickerStatus}
              onClose={closePicker}
              onPick={pick}
              onQueryChange={setQuery}
            />
          )}
          <FieldError message={errors.people} />
          {othersOpen ? (
            <TextField
              className="mt-1 gap-1.5"
              isInvalid={Boolean(errors.others)}
              maxLength={200}
              value={others}
              onChange={setOthers}
            >
              <Label className="text-[13.5px] font-semibold text-heading">
                {t("othersLabel")}{" "}
                <span className="font-medium text-muted">
                  {t("othersHint")}
                </span>
              </Label>
              <Input
                autoComplete="off"
                className="h-11 text-[15px]"
                placeholder={t("othersPlaceholder")}
              />
              <FieldError message={errors.others} />
            </TextField>
          ) : (
            <button
              className="inline-flex min-h-9 items-center self-start text-[13.5px] font-semibold text-heading underline decoration-gold-500 underline-offset-4"
              type="button"
              onClick={() => setOthersOpen(true)}
            >
              {t("othersToggle")}
            </button>
          )}
        </div>

        <TextField
          className="gap-1.5"
          isInvalid={Boolean(errors.description)}
          maxLength={MAX_DESCRIPTION}
          value={description}
          onChange={(value) => {
            setDescription(value);
            setErrors((current) => ({ ...current, description: undefined }));
          }}
        >
          <Label className="text-sm font-semibold text-heading">
            {t("description")}
          </Label>
          <TextArea
            className="text-[15px] leading-[1.55]"
            placeholder={t("descriptionPlaceholder")}
            rows={isDesktop ? 4 : 5}
          />
          <div className="flex justify-between gap-3">
            <Description className="text-[12.5px] text-muted">
              {t("descriptionHint")}
            </Description>
            <span className="shrink-0 text-[12.5px] tabular-nums text-muted">
              {t("counter", { count: description.length })}
            </span>
          </div>
          <FieldError message={errors.description} />
        </TextField>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="pb-1 text-sm font-semibold text-heading">
            {t("visQ")}
          </legend>
          <p
            className={clsx(
              "text-[13px]",
              visibility === null
                ? "font-semibold text-warning-soft-foreground"
                : "text-muted",
            )}
          >
            {visibility === null ? t("visRequired") : t("visLater")}
          </p>
          {(["private", "peoplesLeaders", "allLeaders"] as const).map(
            (value) => {
              const on = visibility === value;
              const Icon = value === "allLeaders" ? UsersIcon : LockClosedIcon;

              return (
                <div
                  key={value}
                  className={clsx(
                    "relative flex items-start gap-3 rounded-xl border-[1.5px] px-3.5 py-3",
                    on
                      ? "border-accent bg-surface-secondary"
                      : "border-border bg-surface",
                  )}
                >
                  <input
                    aria-describedby={`care-vis-${value}-desc`}
                    checked={on}
                    className="mt-0.5 size-[18px] shrink-0 accent-accent"
                    id={`care-vis-${value}`}
                    name="care-visibility"
                    type="radio"
                    onChange={() => {
                      setVisibility(value);
                      setErrors((current) => ({
                        ...current,
                        visibility: undefined,
                      }));
                    }}
                  />
                  <span className="flex flex-col gap-0.5">
                    <label
                      className="inline-flex cursor-pointer items-center gap-1.5 text-[15px] font-semibold text-heading after:absolute after:inset-0 after:content-['']"
                      htmlFor={`care-vis-${value}`}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={1.8}
                      />
                      {value === "private"
                        ? t("visPrivate")
                        : value === "allLeaders"
                          ? t("visAllLeaders")
                          : people.length === 1
                            ? t("visPeoplesLeaders", {
                                name: firstNameOf(people[0].name),
                              })
                            : t("visPeoplesLeadersMany")}
                    </label>
                    <span
                      className="text-[13.5px] leading-[1.45] text-muted"
                      id={`care-vis-${value}-desc`}
                    >
                      {value === "private"
                        ? t("visPrivateDesc")
                        : value === "allLeaders"
                          ? t("visAllLeadersDesc")
                          : t("visPeoplesLeadersDesc")}
                    </span>
                  </span>
                </div>
              );
            },
          )}
          <FieldError message={errors.visibility} />
          {!editing && !isElder && visibility === "private" && !iOwn && (
            <p className="rounded-xl bg-warning-soft px-3.5 py-3 text-[13.5px] leading-[1.45] text-warning-soft-foreground">
              {t("warnPrivate")}
            </p>
          )}
          {preview && (
            <MoveNote
              firstNames={source?.entryFirstNames}
              kind={source?.entryKind}
              preview={preview}
            />
          )}
          {previewFailed && (
            <p className="text-[13px] text-danger" role="alert">
              {tCare("move.failed")}
            </p>
          )}
        </fieldset>

        {!editing && (
          <div className="flex flex-col gap-2">
            <span
              className="text-sm font-semibold text-heading"
              id="care-owners"
            >
              {t("owners")}
            </span>
            <div
              aria-labelledby="care-owners"
              className="flex flex-wrap items-center gap-2"
              role="group"
            >
              {viewerMemberId !== null && !viewerIsAbout && (
                <span className="flex basis-full flex-col gap-0.5">
                  <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-[14.5px] font-semibold text-heading">
                    <input
                      aria-describedby="care-i-own-desc"
                      checked={iOwn}
                      className="size-[18px] accent-accent"
                      type="checkbox"
                      onChange={(event) => setIOwn(event.target.checked)}
                    />
                    {t("iOwn")}
                  </label>
                  <span
                    className="pl-[26px] text-[13px] leading-[1.45] text-muted"
                    id="care-i-own-desc"
                  >
                    {t("iOwnDesc")}
                  </span>
                </span>
              )}
              {extraOwners.map((owner) => (
                <span
                  key={owner.memberId}
                  className="inline-flex h-9 items-center gap-0.5 rounded-full border border-border bg-surface pl-3 pr-0.5 text-sm font-semibold text-heading"
                >
                  {owner.name}
                  <button
                    aria-label={t("removeOwner", { name: owner.name })}
                    className="flex size-8 items-center justify-center rounded-full"
                    type="button"
                    onClick={() =>
                      setExtraOwners((current) =>
                        current.filter((o) => o.memberId !== owner.memberId),
                      )
                    }
                  >
                    <XMarkIcon
                      aria-hidden="true"
                      className="size-3.5"
                      strokeWidth={2}
                    />
                  </button>
                </span>
              ))}
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-field-border px-3 text-sm font-semibold text-heading hover:bg-surface-secondary"
                type="button"
                onClick={() => openPicker("owners")}
              >
                <PlusIcon
                  aria-hidden="true"
                  className="size-[15px]"
                  strokeWidth={2}
                />
                {t("addOwner")}
              </button>
            </div>
            {picker === "owners" && (
              <CarePickerPanel
                closeLabel={t("closePicker")}
                inputRef={pickerInput as RefObject<HTMLInputElement | null>}
                label={t("ownerSearch")}
                options={optionList}
                placeholder={t("ownerSearch")}
                query={query}
                status={pickerStatus}
                onClose={closePicker}
                onPick={pick}
                onQueryChange={setQuery}
              />
            )}
            <FieldError message={errors.owners} />
            <p className="text-[13px] text-muted">
              {!hasOwner
                ? t("ownersHintNone")
                : visibility === "allLeaders"
                  ? t("ownersHintAll")
                  : t("ownersHint")}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-[14.5px] font-semibold text-heading">
            <input
              checked={urgent}
              className="size-[18px] accent-accent"
              type="checkbox"
              onChange={(event) => setUrgent(event.target.checked)}
            />
            {t("urgent")}
          </label>
          <p className="text-[13px] text-muted">{t("urgentHint")}</p>
        </div>

        {!editing && (
          <div className="flex flex-col gap-1.5">
            <CareDatePicker
              isInvalid={Boolean(errors.nextCheckIn)}
              label={t("nextCheck")}
              min={today}
              value={nextCheckIn}
              onChange={(value) => {
                setNextCheckIn(value);
                setCheckInTouched(true);
                setErrors((current) => ({
                  ...current,
                  nextCheckIn: undefined,
                }));
              }}
            />
            <p className="text-[13px] text-muted">
              {t(urgent ? "nextHintUrgent" : "nextHint", {
                days: suggestedDays,
              })}
            </p>
            <FieldError message={errors.nextCheckIn} />
          </div>
        )}

        {prayerOpen ? (
          <TextField
            className="gap-1.5"
            isInvalid={Boolean(errors.prayer)}
            maxLength={MAX_PRAYER}
            value={prayer}
            onChange={(value) => {
              setPrayer(value);
              setErrors((current) => ({ ...current, prayer: undefined }));
            }}
          >
            <Label className="text-sm font-semibold text-heading">
              {t("prayerLabel")}{" "}
              <span className="font-medium text-muted">
                {t("prayerOptional")}
              </span>
            </Label>
            <TextArea
              className="text-[15px] leading-[1.55]"
              placeholder={t("prayerPlaceholder")}
              rows={2}
            />
            <Description className="text-[12.5px] text-muted">
              {t("prayerHint")}
            </Description>
            <FieldError message={errors.prayer} />
            <button
              className="inline-flex min-h-9 items-center self-start text-[13.5px] font-semibold text-heading underline decoration-gold-500 underline-offset-4"
              type="button"
              onClick={() => {
                setPrayerOpen(false);
                setPrayer("");
              }}
            >
              {t("prayerRemove")}
            </button>
          </TextField>
        ) : (
          <button
            className="inline-flex min-h-9 items-center gap-1.5 self-start text-[13.5px] font-semibold text-heading underline decoration-gold-500 underline-offset-4"
            type="button"
            onClick={() => setPrayerOpen(true)}
          >
            <PlusIcon
              aria-hidden="true"
              className="size-[15px]"
              strokeWidth={2}
            />
            {t("prayerAdd")}
          </button>
        )}
      </div>
      <div className="flex flex-col-reverse gap-2.5 border-t border-separator px-4 py-3.5 md:flex-row md:justify-end md:px-6">
        <Button
          className="h-[46px] font-semibold"
          isDisabled={isPending}
          variant="outline"
          onPress={onClose}
        >
          {t("cancel")}
        </Button>
        <Button
          className="h-[46px] font-semibold"
          isDisabled={waitingForPreview}
          isPending={isPending}
          onPress={save}
        >
          {editing ? t("save") : t("start")}
        </Button>
      </div>
    </>
  );
}
