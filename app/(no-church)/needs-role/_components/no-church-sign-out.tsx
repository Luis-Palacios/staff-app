"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightStartOnRectangleIcon } from "@heroicons/react/24/outline";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";

import { authClient } from "@/lib/auth/auth-client";
import { removePushSubscriptionBeforeSignOut } from "@/lib/push/sign-out-cleanup";

/**
 * Sign out, and the quiet re-check of the session: when the person comes back to this tab (after
 * someone invited them and they accepted, say) the server page re-reads the session and sends them
 * on once they hold a church.
 */
export function NoChurchSignOut() {
  const t = useTranslations("NeedsRolePage");
  const router = useRouter();
  const [, startTransition] = useTransition();

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        startTransition(() => router.refresh());
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [router]);

  async function handleSignOut() {
    // This browser stops getting this account's pushes first; a failure doesn't stop the sign-out.
    await removePushSubscriptionBeforeSignOut();
    await authClient.signOut();
    router.push("/sign-in");
  }

  return (
    <Button
      className="h-11 gap-2 px-3.5 font-semibold"
      variant="outline"
      onPress={handleSignOut}
    >
      <ArrowRightStartOnRectangleIcon
        aria-hidden="true"
        className="size-[18px]"
        strokeWidth={1.8}
      />
      {t("signOut")}
    </Button>
  );
}
