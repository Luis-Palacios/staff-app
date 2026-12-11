import type { Metadata } from "next";

import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { RequestForm } from "../_components/request-form";

import { getMe } from "@/api/members-api/client";
import { StaffAppPageHeader } from "@/components/staff-app-page-header";
import { getPermissions } from "@/lib/auth/get-permissions";
import { can } from "@/lib/auth/permissions";
import { getCareGroupOptions } from "@/lib/care-groups";
import { getChurchTimeZone, getChurchToday } from "@/lib/church-time";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Prayer");

  return { title: t("add") };
}

/** *Add a prayer request*: needs `prayerRequest: create`. A group is picked from the viewer's reach. */
export default async function NewPrayerRequestPage() {
  const permissions = await getPermissions();

  if (!can(permissions, { prayerRequest: ["create"] })) redirect("/prayer");

  const [me, t] = await Promise.all([getMe(), getTranslations("Prayer")]);
  const groups = await getCareGroupOptions(
    can(permissions, { prayerRequest: ["all"] }),
    me.leads,
  ).catch(() => null);

  return (
    <>
      <StaffAppPageHeader eyebrow={t("eyebrow")} title={t("add")} />
      <RequestForm
        groups={groups ?? []}
        today={getChurchToday(await getChurchTimeZone())}
      />
    </>
  );
}
