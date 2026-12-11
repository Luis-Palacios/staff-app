import "server-only";

import type { ChurchContext } from "@/config/site";

import { cache } from "react";
import { redirect } from "next/navigation";

import { getServerSession } from "@/api/auth-api/helpers/get-server-session";

/**
 * The ministry and church this request works in, from the session (`church` is the session's
 * active church, `churches` every church the user holds a role in). The only way the app reads
 * them.
 *
 * A user with no church has none: they go to the no-church page (as `requireStaffSession` does;
 * a page can run before the layout's redirect lands, so this redirects too, never throws).
 *
 * The session is read once per request (`getServerSession`), so this adds no round trip.
 */
export const getChurchContext = cache(async (): Promise<ChurchContext> => {
  const session = await getServerSession();

  if (!session?.church) redirect("/needs-role");

  const { id, name, slug, ministry } = session.church;

  return {
    ministry,
    church: { id, name, slug, ministry },
    churches: session.churches,
  };
});
