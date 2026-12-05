import "server-only";

import type { Metadata } from "next";

import { getTranslations } from "next-intl/server";

/**
 * A page's metadata, or the not-found title when the page will refuse the visitor with
 * `notFound()`. Metadata is built before the page runs, so without this a refused page keeps its
 * own title in the tab ("Leader activity") over the 404 card. Pass the same check the page makes.
 */
export async function pageTitle(
  allowed: boolean,
  title: string,
): Promise<Metadata> {
  if (allowed) return { title };

  const t = await getTranslations("NotFound");

  return { title: t("title") };
}
