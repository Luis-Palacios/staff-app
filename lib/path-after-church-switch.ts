// Sections with detail pages (`/section/[id]`) that show a record of one church: members, guests,
// groups, reports, care, the care log, prayer, conversations and users. Add a section here (its list
// path) when it gets a detail page, so it goes back to its list on a church switch (multi-tenancy
// rule 9). A longer list goes before the shorter one it starts with (`/groups/reports` before
// `/groups`): the first match wins.
const sectionsWithDetailPages = [
  "/members",
  "/guests",
  "/groups/reports",
  "/groups",
  "/care-log",
  "/care",
  "/prayer",
  "/conversations",
  "/users",
];

// Pages under those prefixes that are lists or the caller's own, not a record of the old church:
// they stay put and reload for the new church.
const stayPut = ["/care/calendar", "/users/me"];

/**
 * Where to go after switching church. A detail page in one of the sections above shows a record
 * of the old church, so it goes back to its section's list. Every other page stays put: its data
 * simply reloads for the new church.
 */
export function pathAfterChurchSwitch(pathname: string): string {
  if (
    sectionsWithDetailPages.includes(pathname) ||
    stayPut.some((page) => pathname === page || pathname.startsWith(`${page}/`))
  ) {
    return pathname;
  }

  const section = sectionsWithDetailPages.find((list) =>
    pathname.startsWith(`${list}/`),
  );

  return section ?? pathname;
}
