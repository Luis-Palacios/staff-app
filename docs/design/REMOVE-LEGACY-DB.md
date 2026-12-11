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
| 1. Move `DetailCardHeading` to `components/` | ⬜ | |
| 2. Dashboard card and tiles, nav item, church-switch path | ⬜ | |
| 3. Remove pages, API client, person timeline, breadcrumb, permission, messages | ⬜ | |
| 4. Docs | ⬜ | |

### Decisions and deviations

- (none yet)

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

`CLAUDE.md`, `README.md`/`.github/copilot-instructions.md` where they describe applications as
current, and reference docs (`ROLES-PERMISSIONS.md`). Historic handoffs stay as they are.

## Not in this spec

- Renaming `APPLICATIONS_MEMBERSHIP_API_URL` (a rename touches deployment config in every
  environment; a separate chore if wanted).
- Native membership applications, if they ever come back (own spec).
