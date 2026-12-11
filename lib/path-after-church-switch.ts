// Sections with detail pages that show a record of one church. Add a section here (its list path,
// e.g. "/things" for `/things/[id]`) when it gets one that should go back to its list on a church
// switch. None today.
const sectionsWithDetailPages: string[] = [];

/**
 * Where to go after switching church. A detail page in one of the sections above shows a record
 * of the old church, so it goes back to its section's list. Every other page stays put: its data
 * simply reloads for the new church.
 */
export function pathAfterChurchSwitch(pathname: string): string {
  const section = sectionsWithDetailPages.find((list) =>
    pathname.startsWith(`${list}/`),
  );

  return section ?? pathname;
}
