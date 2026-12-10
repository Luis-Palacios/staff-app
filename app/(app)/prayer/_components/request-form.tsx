"use client";

import type {
  PrayerRequestDetail,
  PrayerVisibility,
} from "@/api/prayer-requests-api/types";
import type { DraftSegment } from "@/app/(app)/groups/reports/_lib/report-items-draft";

import { Button, Input, Label, TextField } from "@heroui/react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import {
  createPrayerRequestAction,
  updatePrayerRequestAction,
} from "@/app/(app)/_actions/prayer-actions";
import { ReportItemEditor } from "@/app/(app)/groups/reports/_components/report-item-editor";
import {
  isEmptyItem,
  mergeText,
  toItemInput,
} from "@/app/(app)/groups/reports/_lib/report-items-draft";
import { CareDatePicker } from "@/components/care/care-date-picker";
import { FilterSelect } from "@/components/filter-select";
import { ChoiceCards } from "@/components/prayer/choice-cards";
import { useVisibilityChoices } from "@/components/prayer/use-visibility-choices";
import { showToast } from "@/components/toast-host";

const OTHERS_MAX = 200;
const CHURCH = "church";

type Errors = Partial<
  Record<"text" | "others" | "visibility" | "requestedOn" | "form", string>
>;

/**
 * *Add a prayer request* and *Edit* (rules 1-9, 18): the text (with `@` tags when a group is
 * chosen), *Others*, the group, the date asked and who can see it (nothing is chosen for you). The
 * text is locked while the request is tied to a report (409 `report`). A member with no link gets
 * the 409 `link` alert (rule 4).
 */
export function RequestForm({
  groups,
  today,
  request,
  textLocked = false,
}: {
  groups: { id: number; name: string }[];
  today: string;
  request?: PrayerRequestDetail;
  textLocked?: boolean;
}) {
  const t = useTranslations("Prayer.form");
  const tErrors = useTranslations("Prayer.errors");
  const tDetail = useTranslations("Prayer.detail");
  const router = useRouter();
  const editing = request !== undefined;
  const [segments, setSegments] = useState<DraftSegment[]>(
    request ? mergeText(request.segments) : [],
  );
  const [others, setOthers] = useState(request?.others ?? "");
  const [group, setGroup] = useState(
    request?.smallGroup ? String(request.smallGroup.id) : CHURCH,
  );
  const [requestedOn, setRequestedOn] = useState(request?.requestedOn ?? today);
  const [visibility, setVisibility] = useState<PrayerVisibility | null>(
    request?.visibility ?? null,
  );
  const [errors, setErrors] = useState<Errors>({});
  const [linkProblem, setLinkProblem] = useState(false);
  // The API sends no source for a report the viewer can't open, so a 409 `report` locks the text.
  const [lockedByReport, setLockedByReport] = useState(textLocked);
  const [original] = useState(() =>
    JSON.stringify(toItemInput({ segments: mergeText(segments) }).segments),
  );
  const [saving, setSaving] = useState(false);
  const groupId = group === CHURCH ? null : Number(group);
  const groupName =
    groups.find((g) => g.id === groupId)?.name ??
    request?.smallGroup?.name ??
    null;
  const choices = useVisibilityChoices({ groupName, voice: "you" });
  const tagging = useMemo(
    () =>
      groupId === null || groupName === null || lockedByReport
        ? undefined
        : {
            context: { groupId, groupName, roster: [] },
            itemLabel: t("text"),
          },
    [groupId, groupName, lockedByReport, t],
  );

  function onGroup(next: string) {
    setGroup(next);
    // `group` is only valid with a group.
    if (next === CHURCH && visibility === "group") setVisibility(null);
    // Tagging needs a group: tagged people stay in the sentence as plain names.
    if (next === CHURCH)
      setSegments((s) =>
        mergeText(
          s.map((x) =>
            x.type === "person" ? { type: "text", text: x.person.name } : x,
          ),
        ),
      );
  }

  async function save() {
    const next: Errors = {};

    if (isEmptyItem({ segments })) next.text = tErrors("text");
    if (visibility === null) next.visibility = tErrors("visibility");
    if (requestedOn > today) next.requestedOn = tErrors("requested_on");
    setErrors(next);
    setLinkProblem(false);

    if (Object.keys(next).length > 0 || visibility === null) return;

    setSaving(true);

    const text = toItemInput({ segments }).segments;
    const result = editing
      ? await updatePrayerRequestAction(request.id, {
          ...(lockedByReport || JSON.stringify(text) === original
            ? {}
            : { segments: text }),
          others: others.trim() || null,
          visibility,
          requestedOn,
        })
      : await createPrayerRequestAction({
          smallGroupId: groupId,
          requestedOn,
          segments: text,
          others: others.trim() || null,
          visibility,
        });

    if (result.ok) {
      // A leader who made a group request Elders only can't open it any more (rule 18).
      if (!result.value.canChange) {
        showToast(tDetail("noLongerOpen"));
        router.replace("/prayer");

        return;
      }

      showToast(t(editing ? "saved" : "added"));
      router.push(`/prayer/${result.value.id}`);

      return;
    }

    setSaving(false);

    if (result.code === "link") setLinkProblem(true);
    else if (result.code === "report") {
      setLockedByReport(true);
      setErrors({ form: result.message });
    } else if (result.code === "visibility")
      setErrors({ visibility: result.message });
    else if (result.code === "others") setErrors({ others: result.message });
    else if (result.code === "requested_on")
      setErrors({ requestedOn: result.message });
    else if (result.code === "text" || result.code === "tag")
      setErrors({ text: result.message });
    else setErrors({ form: result.message });
  }

  return (
    <form
      className="flex max-w-[680px] flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {linkProblem && (
        <p
          className="rounded-xl bg-warning-soft px-4 py-3 text-[14px] leading-[1.5] text-warning-soft-foreground"
          role="alert"
        >
          {t("notLinked")}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-heading" id="pr-text">
          {t("text")}
        </span>
        {lockedByReport ? (
          <p className="rounded-xl bg-surface-secondary px-3.5 py-3 text-[14px] text-muted">
            {t("textLocked")}
          </p>
        ) : (
          <div className="rounded-xl border border-border bg-surface px-3 py-2">
            <ReportItemEditor
              ariaLabel={t("text")}
              canBreak={false}
              placeholder={t("textPh")}
              segments={segments}
              tagging={tagging}
              onBreak={() => undefined}
              onChange={setSegments}
              onMergeUp={() => undefined}
            />
          </div>
        )}
        <span className="text-[13px] text-muted">
          {tagging ? t("textHintGroup") : t("textHint")}
        </span>
        {errors.text && (
          <p className="text-[13px] text-danger" role="alert">
            {errors.text}
          </p>
        )}
      </div>
      <TextField
        className="gap-1.5"
        isDisabled={saving}
        maxLength={OTHERS_MAX}
        value={others}
        onChange={(value) => setOthers(value)}
      >
        <Label className="text-sm font-semibold text-heading">
          {t("others")}{" "}
          <span className="font-normal text-muted">{t("optional")}</span>
        </Label>
        <Input className="h-11" placeholder={t("othersPh")} />
        <span className="text-[13px] text-muted">{t("othersHint")}</span>
        {errors.others && (
          <p className="text-[13px] text-danger" role="alert">
            {errors.others}
          </p>
        )}
      </TextField>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-heading">{t("group")}</span>
        {editing ? (
          <span className="text-[15px] text-heading">
            {groupName ?? t("church")}
          </span>
        ) : (
          <FilterSelect
            label={t("group")}
            options={[
              { key: CHURCH, label: t("church") },
              ...groups.map((g) => ({ key: String(g.id), label: g.name })),
            ]}
            value={group}
            onChange={onGroup}
          />
        )}
        <span className="text-[13px] text-muted">
          {editing ? t("groupFixed") : t("groupHint")}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <CareDatePicker
          isInvalid={Boolean(errors.requestedOn)}
          label={t("requestedOn")}
          max={today}
          value={requestedOn}
          onChange={(value) => setRequestedOn(value)}
        />
        {errors.requestedOn && (
          <p className="text-[13px] text-danger" role="alert">
            {errors.requestedOn}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <ChoiceCards
          choices={choices}
          hint={visibility === null ? t("visRequired") : t("visGuide")}
          isDisabled={saving}
          legend={t("visQ")}
          value={visibility}
          onChange={(value) => {
            setVisibility(value);
            setErrors((e) => ({ ...e, visibility: undefined }));
          }}
        />
        {errors.visibility && (
          <p className="text-[13px] text-danger" role="alert">
            {errors.visibility}
          </p>
        )}
      </div>
      {errors.form && (
        <p className="text-[13px] text-danger" role="alert">
          {errors.form}
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <Button
          className="h-11 px-5 font-semibold"
          isPending={saving}
          type="submit"
        >
          {t(editing ? "save" : "add")}
        </Button>
        <NextLink
          className="inline-flex h-11 items-center rounded-control border border-border px-5 text-[15px] font-semibold text-heading"
          href={editing ? `/prayer/${request.id}` : "/prayer"}
        >
          {t("cancel")}
        </NextLink>
      </div>
    </form>
  );
}
