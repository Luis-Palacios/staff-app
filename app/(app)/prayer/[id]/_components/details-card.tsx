"use client";

import type { PrayerVisibility } from "@/api/prayer-requests-api/types";

import { Button, Label, Modal, TextField, Input } from "@heroui/react";
import { PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";

import {
  deletePrayerRequestAction,
  updatePrayerRequestAction,
} from "@/app/(app)/_actions/prayer-actions";
import { ChoiceCards } from "@/components/prayer/choice-cards";
import {
  useVisibilityChoices,
  useVisibilityLabel,
} from "@/components/prayer/use-visibility-choices";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { showToast } from "@/components/toast-host";

const OTHERS_MAX = 200;

type Dialog = "visibility" | "others" | "delete" | null;

/**
 * The details card (rules 8, 9, 18, 20): requested on and by, the group, who can see it and
 * *Others*, where it came from, and *Delete request* for one with no report. Changing is offered
 * only with `canChange`. When a leader makes a group request *Elders only*, the API answers 200
 * with `canChange` false and the request is no longer theirs to see: the page leaves for the
 * Prayer page with a note (rule 18).
 */
export function DetailsCard({
  request,
  others,
  source,
  unlinked,
  editInReport,
  canChange,
  canDelete,
}: {
  request: {
    id: number;
    visibility: PrayerVisibility;
    groupName: string | null;
    requestedOn: string;
    author: string;
  };
  others: string | null;
  source: { reportId: number; label: string } | null;
  /** Its report item was removed after someone touched it (rule 9). */
  unlinked: boolean;
  editInReport: boolean;
  canChange: boolean;
  canDelete: boolean;
}) {
  const t = useTranslations("Prayer.detail");
  const router = useRouter();
  const visLabel = useVisibilityLabel();
  const choices = useVisibilityChoices({
    groupName: request.groupName,
    voice: "author",
  });
  const [dialog, setDialog] = useState<Dialog>(null);
  const current = choices.find((choice) => choice.value === request.visibility);

  return (
    <aside aria-label={t("details")} className="flex flex-col gap-4">
      <section className="rounded-card border border-border bg-surface px-5 py-4">
        <dl className="flex flex-col gap-4 text-[14px]">
          <Row label={t("requested")}>
            <dd className="text-heading">{request.requestedOn}</dd>
            <dd className="text-muted">{t("by", { name: request.author })}</dd>
          </Row>
          <Row label={t("group")}>
            <dd className="text-heading">{request.groupName ?? t("church")}</dd>
          </Row>
          <Row label={t("who")}>
            <dd className="font-semibold text-heading">
              {visLabel(request.visibility, request.groupName)}
            </dd>
            <dd className="text-muted">{current?.description}</dd>
            {canChange && (
              <dd>
                <button
                  className="text-[13.5px] font-semibold text-heading underline underline-offset-[3px]"
                  type="button"
                  onClick={() => setDialog("visibility")}
                >
                  {t("changeVis")}
                </button>
              </dd>
            )}
          </Row>
          <Row label={t("others")}>
            <dd className="text-heading">{others ?? t("othersNone")}</dd>
            <dd className="text-muted">{t("othersHint")}</dd>
            {canChange && (
              <dd>
                <button
                  className="text-[13.5px] font-semibold text-heading underline underline-offset-[3px]"
                  type="button"
                  onClick={() => setDialog("others")}
                >
                  {others ? t("editOthers") : t("addOthers")}
                </button>
              </dd>
            )}
          </Row>
          {source && (
            <Row label={t("fromReport")}>
              <dd>
                <NextLink
                  className="font-semibold text-heading underline underline-offset-[3px]"
                  href={`/groups/reports/${source.reportId}`}
                >
                  {source.label}
                </NextLink>
              </dd>
              {editInReport && (
                <>
                  <dd>
                    <NextLink
                      className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-heading underline underline-offset-[3px]"
                      href={`/groups/reports/${source.reportId}/edit`}
                    >
                      <PencilSquareIcon
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.8}
                      />
                      {t("editInReport")}
                    </NextLink>
                  </dd>
                  <dd className="text-muted">{t("editInReportHint")}</dd>
                </>
              )}
            </Row>
          )}
          {unlinked && (
            <Row label={t("fromReport")}>
              <dd className="text-heading">{t("removedItem")}</dd>
              <dd className="text-muted">{t("removedHint")}</dd>
              {canChange && (
                <dd>
                  <NextLink
                    className="text-[13.5px] font-semibold text-heading underline underline-offset-[3px]"
                    href={`/prayer/${request.id}/edit`}
                  >
                    {t("editText")}
                  </NextLink>
                </dd>
              )}
            </Row>
          )}
          {!source && !unlinked && (
            <Row label={t("text")}>
              <dd className="text-muted">{t("ownHint")}</dd>
              {canChange && (
                <dd>
                  <NextLink
                    className="text-[13.5px] font-semibold text-heading underline underline-offset-[3px]"
                    href={`/prayer/${request.id}/edit`}
                  >
                    {t("editText")}
                  </NextLink>
                </dd>
              )}
            </Row>
          )}
        </dl>
      </section>
      {canDelete && (
        <Button
          className="h-11 gap-2 font-semibold"
          variant="outline"
          onPress={() => setDialog("delete")}
        >
          <TrashIcon
            aria-hidden="true"
            className="size-[18px]"
            strokeWidth={1.7}
          />
          {t("deleteRequest")}
        </Button>
      )}
      {dialog === "visibility" && (
        <VisibilityDialog
          choices={choices}
          current={request.visibility}
          requestId={request.id}
          onClose={() => setDialog(null)}
          onLeft={() => {
            showToast(t("noLongerOpen"));
            router.replace("/prayer");
          }}
          onSaved={() => {
            setDialog(null);
            showToast(t("toast.visibility"));
          }}
        />
      )}
      {dialog === "others" && (
        <OthersDialog
          current={others ?? ""}
          requestId={request.id}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            showToast(t("toast.others"));
          }}
        />
      )}
      <ConfirmDialog
        confirmLabel={t("delete")}
        isOpen={dialog === "delete"}
        title={t("deleteDialog.title")}
        tone="danger"
        onConfirm={() => {
          void deletePrayerRequestAction(request.id).then((result) => {
            if (result.ok) {
              showToast(t("toast.deleted"));
              router.replace("/prayer");
            } else {
              showToast(result.message, "danger");
            }
          });
        }}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        {t("deleteDialog.body")}
      </ConfirmDialog>
    </aside>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-muted">
        {label}
      </dt>
      {children}
    </div>
  );
}

function DialogShell({
  title,
  body,
  saving,
  error,
  disabled,
  onClose,
  onSave,
  children,
}: {
  title: string;
  body: string;
  saving: boolean;
  error: string | null;
  disabled?: boolean;
  onClose: () => void;
  onSave: () => void;
  children: React.ReactNode;
}) {
  const t = useTranslations("Prayer.detail");

  return (
    <Modal.Backdrop
      isOpen
      isDismissable={!saving}
      isKeyboardDismissDisabled={saving}
      onOpenChange={(open) => !open && onClose()}
    >
      <Modal.Container size="md">
        <Modal.Dialog className="sm:max-w-[480px]">
          <Modal.Header className="flex-col items-start gap-1.5">
            <Modal.Heading className="font-display text-2xl font-medium text-heading">
              {title}
            </Modal.Heading>
            <p className="text-sm font-normal text-muted">{body}</p>
          </Modal.Header>
          <Modal.Body className="flex flex-col gap-3 overflow-visible p-1">
            {children}
            {error && (
              <p className="text-[13px] text-danger" role="alert">
                {error}
              </p>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button
              className="font-semibold"
              isDisabled={saving}
              variant="outline"
              onPress={onClose}
            >
              {t("cancel")}
            </Button>
            <Button
              className="font-semibold"
              isDisabled={disabled}
              isPending={saving}
              onPress={onSave}
            >
              {t("save")}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function VisibilityDialog({
  requestId,
  current,
  choices,
  onClose,
  onSaved,
  onLeft,
}: {
  requestId: number;
  current: PrayerVisibility;
  choices: ReturnType<typeof useVisibilityChoices>;
  onClose: () => void;
  onSaved: () => void;
  /** The change took the viewer's own access away (rule 18): leave the page. */
  onLeft: () => void;
}) {
  const t = useTranslations("Prayer.detail");
  const tForm = useTranslations("Prayer.form");
  const [value, setValue] = useState<PrayerVisibility>(current);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (value === current) {
      onClose();

      return;
    }

    setSaving(true);

    const result = await updatePrayerRequestAction(requestId, {
      visibility: value,
    });

    if (!result.ok) {
      setSaving(false);
      setError(result.message);

      return;
    }

    if (!result.value.canChange) {
      onLeft();

      return;
    }

    onSaved();
  }

  return (
    <DialogShell
      body={tForm("visGuide")}
      error={error}
      saving={saving}
      title={t("who")}
      onClose={onClose}
      onSave={() => void save()}
    >
      <ChoiceCards
        choices={choices}
        isDisabled={saving}
        legend={t("who")}
        value={value}
        onChange={setValue}
      />
    </DialogShell>
  );
}

function OthersDialog({
  requestId,
  current,
  onClose,
  onSaved,
}: {
  requestId: number;
  current: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("Prayer.detail");
  const tForm = useTranslations("Prayer.form");
  const [text, setText] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);

    const result = await updatePrayerRequestAction(requestId, {
      others: text.trim() || null,
    });

    if (!result.ok) {
      setSaving(false);
      setError(result.message);

      return;
    }

    onSaved();
  }

  return (
    <DialogShell
      body={t("othersHint")}
      error={error}
      saving={saving}
      title={t("others")}
      onClose={onClose}
      onSave={() => void save()}
    >
      <TextField
        className="gap-1.5"
        isDisabled={saving}
        maxLength={OTHERS_MAX}
        value={text}
        onChange={(value) => {
          setText(value);
          setError(null);
        }}
      >
        <Label className="text-sm font-semibold text-heading">
          {t("others")}{" "}
          <span className="font-normal text-muted">{tForm("optional")}</span>
        </Label>
        <Input className="h-11" placeholder={tForm("othersPh")} />
        <span className="text-[13px] text-muted">{t("othersCount")}</span>
      </TextField>
    </DialogShell>
  );
}
