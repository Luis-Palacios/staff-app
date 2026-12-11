"use client";

import type { ChurchPerson, OpenInvitation } from "../_lib/church-users";
import type { Locale } from "@/lib/locale-shared";

import { useMemo, useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { Button, Table } from "@heroui/react";
import { useLocale, useTranslations } from "next-intl";

import { PersonMenu, useCanActOn } from "./person-menu";
import { RoleBadges } from "./role-badge";

import { DataTableFooter, dataTable } from "@/components/data-table";
import { InitialsAvatar } from "@/components/initials-avatar";
import { SavedToast } from "@/components/saved-toast";
import { SearchField } from "@/components/search-field";
import { StatusBadge } from "@/components/status-badge";
import { card, title } from "@/components/primitives";
import { authClient } from "@/lib/auth/auth-client";
import { can } from "@/lib/auth/permissions";
import { useAuthErrorMessage } from "@/lib/auth/use-auth-error-message";
import { useCurrentUser, usePermissions } from "@/lib/contexts/user-context";
import { formatLocalDate } from "@/lib/format-date";
import { normalizeText } from "@/lib/normalize-text";

type Notice = (message: string, tone?: "success" | "danger") => void;

function RowActions({
  person,
  onNotice,
}: {
  person: ChurchPerson;
  onNotice: Notice;
}) {
  const allowed = useCanActOn(person);

  return allowed ? <PersonMenu person={person} onNotice={onNotice} /> : null;
}

function PersonName({ person }: { person: ChurchPerson }) {
  const t = useTranslations("ChurchUsers");
  const me = useCurrentUser();

  return (
    <span className="flex min-w-0 flex-col">
      <span className="flex flex-wrap items-center gap-2">
        <NextLink
          className="text-[14.5px] font-semibold text-heading hover:underline"
          href={`/users/${encodeURIComponent(person.userId)}`}
        >
          {person.name}
        </NextLink>
        {person.userId === me.id && (
          <StatusBadge tone="accent">{t("you")}</StatusBadge>
        )}
        {person.banned && (
          <StatusBadge tone="danger">{t("banned")}</StatusBadge>
        )}
      </span>
      <span className="break-all text-[12.5px] text-muted">{person.email}</span>
    </span>
  );
}

function PeopleTable({
  people,
  onNotice,
}: {
  people: ChurchPerson[];
  onNotice: Notice;
}) {
  const t = useTranslations("ChurchUsers");
  const locale = useLocale() as Locale;
  const { root, column, row, cell } = dataTable();

  return (
    <Table
      aria-label={t("tableLabel")}
      className={root()}
      id="church-people-table"
      variant="secondary"
    >
      <Table.ScrollContainer>
        <Table.Content aria-label={t("tableLabel")} className="min-w-[720px]">
          <Table.Header>
            <Table.Column isRowHeader className={column()}>
              {t("person")}
            </Table.Column>
            <Table.Column className={column()}>{t("roles")}</Table.Column>
            <Table.Column className={column()}>{t("joined")}</Table.Column>
            <Table.Column className={column({ className: "text-right" })}>
              <span className="sr-only">{t("actions")}</span>
            </Table.Column>
          </Table.Header>
          <Table.Body
            renderEmptyState={() => (
              <p className="px-[22px] py-6 text-sm text-muted">
                {t("noMatches")}
              </p>
            )}
          >
            {people.map((person) => (
              <Table.Row key={person.userId} className={row()}>
                <Table.Cell className={cell()}>
                  <span className="flex items-center gap-3">
                    <InitialsAvatar name={person.name} />
                    <PersonName person={person} />
                  </span>
                </Table.Cell>
                <Table.Cell className={cell()}>
                  <RoleBadges roles={person.roles} />
                </Table.Cell>
                <Table.Cell className={cell()}>
                  {formatLocalDate(person.joinedAt, locale)}
                </Table.Cell>
                <Table.Cell className={cell({ className: "text-right" })}>
                  <RowActions person={person} onNotice={onNotice} />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
      <DataTableFooter total={people.length} />
    </Table>
  );
}

function PeopleCards({
  people,
  onNotice,
}: {
  people: ChurchPerson[];
  onNotice: Notice;
}) {
  const t = useTranslations("ChurchUsers");
  const locale = useLocale() as Locale;

  if (people.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted">{t("noMatches")}</p>
    );
  }

  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {people.map((person) => (
        <li
          key={person.userId}
          className={card({ className: "flex flex-col gap-3 p-4" })}
        >
          <div className="flex items-start gap-3">
            <InitialsAvatar name={person.name} />
            <div className="min-w-0 flex-1">
              <PersonName person={person} />
            </div>
            <RowActions person={person} onNotice={onNotice} />
          </div>
          <RoleBadges roles={person.roles} />
          <p className="text-[13px] text-muted">
            {t("joined")} {formatLocalDate(person.joinedAt, locale)}
          </p>
        </li>
      ))}
    </ul>
  );
}

function CancelInvitation({
  invitation,
  onNotice,
}: {
  invitation: OpenInvitation;
  onNotice: Notice;
}) {
  const t = useTranslations("ChurchUsers");
  const router = useRouter();
  const authErrorMessage = useAuthErrorMessage();
  const [isPending, setIsPending] = useState(false);

  if (!can(usePermissions(), { invitation: ["cancel"] })) return null;

  async function cancel() {
    setIsPending(true);

    const { error } = await authClient.organization.cancelInvitation({
      invitationId: invitation.id,
    });

    setIsPending(false);

    if (error) {
      onNotice(authErrorMessage(error), "danger");

      return;
    }

    onNotice(t("cancelToast", { email: invitation.email }));
    router.refresh();
  }

  return (
    <Button
      aria-label={t("cancelAria", { email: invitation.email })}
      className="h-[34px] px-3 text-[13px] font-semibold md:h-[34px]"
      isPending={isPending}
      size="sm"
      variant="outline"
      onPress={cancel}
    >
      {t("cancel")}
    </Button>
  );
}

function Invitations({
  invitations,
  onNotice,
}: {
  invitations: OpenInvitation[];
  onNotice: Notice;
}) {
  const t = useTranslations("ChurchUsers");
  const locale = useLocale() as Locale;

  return (
    <section aria-labelledby="open-invitations" className="flex flex-col gap-3">
      <h2 className={title({ size: "sm" })} id="open-invitations">
        {t("invitations")}
      </h2>
      {invitations.length === 0 ? (
        <p className="text-sm text-muted">{t("noInvitations")}</p>
      ) : (
        <ul
          className={card({
            className: "m-0 flex list-none flex-col p-0",
          })}
        >
          {invitations.map((invitation) => (
            <li
              key={invitation.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-separator px-[22px] py-3 last:border-b-0"
            >
              <span className="flex min-w-0 flex-col gap-1">
                <span className="break-all text-[14.5px] font-semibold text-heading">
                  {invitation.email}
                </span>
                <RoleBadges roles={invitation.roles} />
              </span>
              <span className="flex items-center gap-4">
                {invitation.sentAt && (
                  <span className="text-[13px] text-muted">
                    {t("sent")} {formatLocalDate(invitation.sentAt, locale)}
                  </span>
                )}
                <CancelInvitation invitation={invitation} onNotice={onNotice} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// The church's people with a filter, the roles they hold and a row menu, then the open
// invitations (`null` without `invitation: create`).
export function ChurchUsers({
  people,
  invitations,
}: {
  churchName: string;
  people: ChurchPerson[];
  invitations: OpenInvitation[] | null;
}) {
  const t = useTranslations("ChurchUsers");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    tone: "success" | "danger";
  } | null>(null);
  const notice: Notice = (message, tone = "success") =>
    setToast((current) => ({ id: (current?.id ?? 0) + 1, message, tone }));
  const visible = useMemo(() => {
    const normalized = normalizeText(query);

    return normalized
      ? people.filter(
          (person) =>
            normalizeText(person.name).includes(normalized) ||
            normalizeText(person.email).includes(normalized),
        )
      : people;
  }, [people, query]);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <SearchField
            label={t("filterLabel")}
            placeholder={t("filterPlaceholder")}
            value={query}
            onChange={setQuery}
          />
          <p aria-live="polite" className="text-sm text-muted">
            {t("count", { count: visible.length })}
          </p>
        </div>
        <div className="hidden md:block">
          <PeopleTable people={visible} onNotice={notice} />
        </div>
        <div className="md:hidden">
          <PeopleCards people={visible} onNotice={notice} />
        </div>
      </section>
      {invitations && (
        <Invitations invitations={invitations} onNotice={notice} />
      )}
      {toast && (
        <SavedToast key={toast.id} message={toast.message} tone={toast.tone} />
      )}
    </div>
  );
}
