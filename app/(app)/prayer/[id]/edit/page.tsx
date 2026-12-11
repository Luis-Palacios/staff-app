import type { Metadata } from "next";

import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { RequestForm } from "../../_components/request-form";

import { ApiError } from "@/api/api-client";
import { getPrayerRequest } from "@/api/prayer-requests-api/client";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { getPermissions } from "@/lib/auth/get-permissions";
import { can } from "@/lib/auth/permissions";
import { getChurchTimeZone, getChurchToday } from "@/lib/church-time";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Prayer.form");

  return { title: t("editTitle") };
}

/** *Edit a prayer request*: only when the API says `canChange`; the text only with no report. */
export default async function EditPrayerRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const permissions = await getPermissions();

  if (!can(permissions, { prayerRequest: ["update"] })) redirect("/prayer");

  const { id } = await params;
  const numeric = Number(id);

  if (!Number.isSafeInteger(numeric) || numeric <= 0) notFound();

  const request = await getPrayerRequest(numeric).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();

    throw error;
  });

  if (!request.canChange) redirect(`/prayer/${request.id}`);

  const t = await getTranslations("Prayer");

  return (
    <>
      <StaffAppPageHeader eyebrow={t("eyebrow")} title={t("form.editTitle")} />
      <RequestForm
        groups={[]}
        request={request}
        textLocked={request.source !== null}
        today={getChurchToday(await getChurchTimeZone())}
      />
    </>
  );
}
