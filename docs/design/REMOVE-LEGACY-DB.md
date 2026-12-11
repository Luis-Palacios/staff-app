# Remove membership applications and `/people` (legacy SQL Server DB)

Implementation spec for the staff-app part of **remove-legacy-db** (cross-repo spec:
`docs/specs/remove-legacy-db.md` in the workspace repo, "Implementation order" step 1). Today:

- `/applications` and `/applications/[id]` list and show membership applications read from the legacy
  SQL Server DB through membership-management; the detail page shows a person timeline from
  `GET /people/{id}/events` and `/people/{id}/first-assistance`.
- The staff dashboard shows two application stat tiles and a "Recent applications" card.
- The sidebar has an Applications item behind `membershipApplications: ["view"]`.

After this: all of that is gone. Nothing new is added.

**Decided (spec rules 1 to 5, don't reopen):** applications are removed, not moved; no data migration;
no design (a page and a nav item go away; the canvas boards are deleted from `design-canvas/` by the
workspace, not here).

**Depends on the API:** nothing. The contract is "these routes and this permission stop existing":
membership-management returns 404 for `/applications*` and `/people/*`, auth-server stops granting
`membershipApplications`. Deploy order: staff-app first.

Work through it **stage by stage**, one reviewable commit per stage, on the
**`feature/remove-legacy-db`** branch. Each stage must lint (`pnpm lint`), type-check
(`pnpm exec tsc --noEmit`) and build (`pnpm build`) before the next one starts. There is no test runner.

## Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| 1. Move `DetailCardHeading` to `components/` | ✅ | `cf92907` |
| 2. Dashboard card and tiles, nav item, church-switch path | ✅ | `a264cad` |
| 3. Remove pages, API client, person timeline, breadcrumb, permission, messages | ✅ | `fd777d3` |
| 4. Docs | ✅ | `5fc7958` |

### Browser checks

Dec 10, 2026, local (`pnpm dev` against membership-management and auth-server on this feature),
signed in as admin, en and es, light and dark. `pnpm build` passes (run by the user).

| Check | Result |
| --- | --- |
| `/dashboard/staff`: only "Waiting for a role" and "Open invites" tiles, no application tiles or Recent applications card, "Needs your attention" alone and left-aligned; light and dark | PASS |
| Tab title "Staff access" / "Acceso del personal" | PASS |
| Sidebar: Dashboard ▸ … Prayer & follow-up · Staff access (es: … Oración y seguimiento · Acceso del personal); no Applications item; top-level Access group (Users, Invites) intact | PASS |
| `/applications`, `/applications/1`, `/applications?status=pending`: "Page not found" inside the shell | PASS |
| Card headings after the `DetailCardHeading` move: `/members/1`, `/groups/1`, `/guests/1`, `/users/me`, `/users/<id>` | PASS |
| No requests to `/applications*` or `/people/*`; no 4xx/5xx, no console errors | PASS |
| First load of `/users` showed "Something went wrong"; a reload worked | Not a bug: auth-server's dev server restarted at that moment (branch switch during the merge of auth-server #47); the page isn't changed by this branch |

Not checked: the 1440 / 1024 / 390 layouts (the Chrome window didn't resize; the dashboard was seen at
about 1755 px), church switching (would change a persisted setting), the `/sign-in` text (redirects
when signed in), other roles (no way to act as them without signing out).

### Decisions and deviations

- **User decision (stage 2):** the dashboard item at `/dashboard/staff` is renamed now that it no
  longer shows applications: *Applications & access* → **Access** (en), *Solicitudes y acceso* →
  **Acceso** (es). The message key `Nav.dashboardApplicationsAccess` becomes `Nav.dashboardAccess`.
  Applies to the sidebar item and the tab/page title (metadata). The page has no breadcrumb and its
  heading is the greeting, so nothing else carries the label. The route stays.
- **User decision (review):** the sidebar's top-level "Access" group (users, invites) has the same
  word, so the dashboard item became **Staff access** (en) / **Acceso del personal** (es); same key.
- Stage 2 also trims `Metadata.description` ("... applications ..." removed) and the manifest
  description, and drops the dashboard keys `newApplications*` / `awaitingFulfilment*` and the
  `RecentApplicationsCard` namespace.
- Dashboard layout: with the recent-applications card gone, the needs-attention card sits alone
  below the tiles, capped at `max-w-xl` so it doesn't stretch across the page. Needs a browser look.
- Stage 3 also reworded the sign-in panel copy (`AuthLayout.body`: "Membership applications,
  groups and ..." → "Groups, members and ..."; es "Grupos, miembros y ...") and dropped
  `Loading.timeline` (only the removed person-timeline skeleton used it).
- `tsc` reports errors only in the stale generated `.next/types/validator.ts` (it still lists the
  deleted `/applications` pages). They vanish after the next `pnpm dev`/`pnpm build` regenerates
  `.next`; no source file is affected.
- No API types were regenerated: staff-app's types are hand-written (no OpenAPI step in
  `package.json`); the applications ones were deleted with `api/applications-membership-api/`.
- `lib/path-after-church-switch.ts` keeps its function with an empty section list (the other
  detail pages were never in it), so the hook stays for future sections.
- `pnpm build` can't run in the agent sandbox (SWC native binding: `ERR_SWC_NATIVE_CACHE`, a
  permissions error on `%LOCALAPPDATA%\swc`), so `messages/en.d.json.ts` (normally regenerated by
  `pnpm dev`/`pnpm build`) was edited by hand to mirror `en.json`; regenerate on the next build and
  commit any difference. **Resolved at review:** the user ran `pnpm build` outside the sandbox. The
  first run failed type-checking the dev server's stale `.next/dev/types/validator.ts` (still
  listing `/applications`); after removing `.next/dev` it passed, and the regenerated
  `en.d.json.ts` matched the hand edit (no diff).

## Stage 1: move `DetailCardHeading`

`app/(app)/applications/[id]/_components/detail-card-heading.tsx` is imported by about 20 detail cards
(groups, guests, members, users, report-timeline). Move it with `git mv` to
`components/detail-card-heading.tsx` (shared components live in `components/`) and update every import.
No behavior change.

## Stage 2: dashboard, nav, church switch

- `app/(app)/_components/staff-dashboard.tsx`: drop `getRecentApplications`, the applications
  permission check, the "new applications" and "awaiting fulfilment" tiles, `RecentApplicationsCard`
  and the doc comment's mention of applications. Users and invites tiles and the needs-attention card
  stay; check the layout with one card fewer.
- Delete `recent-applications-card.tsx`.
- `config/site.ts`: remove the Applications nav item (and the `applications` icon key);
  `lib/path-after-church-switch.ts`: remove `/applications`.
- `app/manifest.ts`: description no longer says applications.

## Stage 3: remove the rest

- Delete `app/(app)/applications/**` and `api/applications-membership-api/`.
- `components/person_timeline/` only served the application detail: delete it.
- Remove `applicationsBreadcrumb`, the `membershipApplications` resource in `lib/auth/permissions.ts`,
  and every message key that is no longer used (en and es), plus `ApplicationsBrowser` in
  `CLIENT_NAMESPACES`. Reword comments that point to the removed page.
- `APPLICATIONS_MEMBERSHIP_API_URL` stays: despite its name it is the base URL of
  membership-management, used by every API client.

## Stage 4: docs

`CLAUDE.md` (overview, `components/person_timeline/` mention) and the permission sentence in
`ROLES-PERMISSIONS.md`. `README.md`, `AGENTS.md` and `.github/copilot-instructions.md` had nothing
to change. Historic handoffs and the roadmaps in `docs/infrastructure/` stay as they are (they
describe what was built at the time).

## Not in this spec

- Renaming `APPLICATIONS_MEMBERSHIP_API_URL` (a rename touches deployment config in every
  environment; a separate chore if wanted).
- Native membership applications, if they ever come back (own spec).
