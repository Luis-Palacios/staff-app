"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ProgressBar, ProgressBarTrack, buttonVariants } from "@heroui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";

import { AuthHeading } from "../../_components/auth-heading";
import { authButton, authStack } from "../../_components/auth-styles";

import { authClient } from "@/lib/auth/auth-client";
import { useAuthErrorMessage } from "@/lib/auth/use-auth-error-message";

type AcceptState = { status: "loading" } | { status: "error"; message: string };

function AcceptInvitation({ invitationId }: { invitationId: string }) {
  const t = useTranslations("AcceptInvite");
  const authErrorMessage = useAuthErrorMessage();
  const router = useRouter();
  const [state, setState] = useState<AcceptState>({ status: "loading" });

  // Accepting is not repeatable (the second call would fail as already accepted), and React's
  // strict mode runs effects twice in development: a ref makes it once per mount.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;

    started.current = true;
    authClient.organization
      .acceptInvitation({ invitationId })
      .then(({ error }) => {
        if (error) {
          setState({ status: "error", message: authErrorMessage(error) });

          return;
        }

        // The invitation's church is now the active one: the dashboard reads it from the session.
        router.replace("/");
        router.refresh();
      });
    // The locale only matters for the message text, which is fine to keep from the first run.
  }, [invitationId, router]);

  if (state.status === "error") {
    return (
      <div className={authStack}>
        <AuthHeading title={t("invalidTitle")}>{state.message}</AuthHeading>
        <NextLink
          className={buttonVariants({
            fullWidth: true,
            variant: "outline",
            className: authButton,
          })}
          href="/"
        >
          {t("home")}
        </NextLink>
      </div>
    );
  }

  return (
    <ProgressBar isIndeterminate aria-label={t("checking")} className="w-full">
      <ProgressBarTrack>
        <ProgressBar.Fill />
      </ProgressBarTrack>
    </ProgressBar>
  );
}

export function AcceptInviteClient({
  invitationId,
  email,
  signedIn,
}: {
  invitationId: string | null;
  email: string | null;
  signedIn: boolean;
}) {
  const t = useTranslations("AcceptInvite");

  if (!invitationId) {
    return (
      <div className={authStack}>
        <AuthHeading title={t("invalidTitle")}>
          {t("missingInvitation")}
        </AuthHeading>
      </div>
    );
  }

  if (signedIn) return <AcceptInvitation invitationId={invitationId} />;

  // Both ways in come back here, so the invitation is accepted right after.
  const back = `/accept-invite?invitation=${encodeURIComponent(invitationId)}${
    email ? `&email=${encodeURIComponent(email)}` : ""
  }`;
  const emailQuery = email ? `email=${encodeURIComponent(email)}&` : "";

  return (
    <div className={authStack}>
      <AuthHeading title={t("title")}>{t("body")}</AuthHeading>
      <div className="flex flex-col gap-3 sm:flex-row">
        <NextLink
          className={buttonVariants({ fullWidth: true, className: authButton })}
          href={`/sign-up?${emailQuery}next=${encodeURIComponent(back)}`}
        >
          {t("createAccount")}
        </NextLink>
        <NextLink
          className={buttonVariants({
            fullWidth: true,
            variant: "outline",
            className: authButton,
          })}
          href={`/sign-in?${emailQuery}next=${encodeURIComponent(back)}`}
        >
          {t("signIn")}
        </NextLink>
      </div>
    </div>
  );
}
