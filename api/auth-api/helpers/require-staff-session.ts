import type { AuthSession } from "@/api/auth-api/types";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getServerSession } from "@/api/auth-api/helpers/get-server-session";
import { RETURN_PATH_HEADER, signInHref } from "@/lib/return-path";

// Returns the session of a user who may use the app: signed in, email verified and in a church.
// Anyone else is redirected to the page that explains what is missing.
//
// The (app) layout calls this, but a layout's redirect doesn't stop its page: the App Router
// renders both in parallel, so a page's fetches have already started by the time the layout
// redirects. authenticatedFetch calls it too, so no API request goes out for such a user.
export async function requireStaffSession(): Promise<AuthSession> {
  const session = await getServerSession();

  if (!session) {
    // A stale cookie (its session is gone): back to this page after signing in, as from the proxy.
    redirect(signInHref((await headers()).get(RETURN_PATH_HEADER)));
  }

  if (!session.user.emailVerified) {
    redirect("/needs-verification");
  }

  // No church, no app (multi-tenancy rule 11): the no-church page, and nothing else.
  if (!session.church) {
    redirect("/needs-role");
  }

  return session;
}
