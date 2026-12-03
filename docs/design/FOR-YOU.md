# For you: the elder dashboard split in two (For you · Report status)

Implementation spec for **For you** (Dashboard ▸ For you, `/`) and **Report status** (Dashboard ▸
Report status, `/dashboard/reports`) for admins and elders (`smallGroups: all`). Today `/` is one
page: *Waiting for your reply*, *Coming up*, *Needs follow-up*, the week and *My groups*. Read the
cross-repo spec first: `../docs/specs/for-you.md` (workspace folder `members-management/docs/specs/`);
its rules are referred to as *rule N*. After this work:

- **For you** (`/`, where full roles land): the greeting, a one-line **week line** about this week
  (linking to Report status), then *Waiting for your reply*, *Coming up* and *My groups* (only
  groups the user leads), or an empty state when none of them has anything.
- **Report status** (`/dashboard/reports`): the reports only, with *Needs follow-up*, the week (and
  the church-wide no meeting controls) and the "No groups yet" card.
- Leaders, deacons and plain users: nothing changes.

**Decided:** everything in the cross-repo spec's *Rules* (don't reopen them), plus the design review
notes: the week line is regular-weight text with bold counts; from `md` up a card (`card()`),
below `md` full width with no rounded corners or side borders; *Report status →* is the existing
`textLink()` (gold underline); the empty state is `EmptyState` (`as="h2"`, check-circle icon) with a
*Report status* button to `/dashboard/reports`; Report status' breadcrumb home crumb stays
`Nav.dashboard` ("Panel" in es; the canvas says "Inicio", the code's wins). Existing tokens and
components only.

**Depends on the API:** nothing new. auth-server and membership-management have nothing to do.

Work through it **stage by stage**, one reviewable commit per stage, on the **`feature/for-you`**
branch. Each stage must lint (`pnpm lint`), type-check (`pnpm exec tsc --noEmit`) and build
(`pnpm build`), and work in light and dark, at 1440 / 1024 / 390, in English and Spanish, before the
next one starts.

- **Design (source of truth for look):** [Staff App canvas](https://claude.ai/artifact/PLs9gdHVcigkRSAWJrsKs1),
  page "Dashboard & applications", row *Dashboard ▸ For you · admin and elder*.
- **Boards:** `LeaderDashboard` with `page: forYou | reportStatus` and `forYou: items | empty |
  noMeetingWeek`, `leads`; `ForYou-Elder`, `ForYou-Elder-Empty`, `ForYou-Elder-NoMeetingWeek`,
  `ForYou-Elder-Leads`, `ForYou-Elder-Phone-Dark-ES`, `Sidebar-ForYou` (`dashForYou`); the
  existing `LeaderDashboard-Elder*` boards now draw Report status.
  Local mirror: `design-canvas/project/`.

## Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| 1. Report status moves to `/dashboard/reports` (rules 1–4, 10–12) | ✅ | `4001048` |
| 2. For you at `/` (rules 5–9) | ✅ | `50a9798` |

### Browser checks

December 3, 2026, local stack, signed in as admin, at `d873eae` (browser-verifier):

| # | Check | Result |
| --- | --- | --- |
| 1 | Menu: For you · Report status · Prayer & follow-up · Applications & access (en/es), one active item per page | PASS |
| 2 | Tab titles *For you* / *Para ti*, *Report status* | PASS |
| 3 | For you header: date eyebrow, greeting, description (en/es) | PASS |
| 4 | Week line text (en/es), bold counts, link; counts match Report status (1 of 7 reported · 2 due · 3 need follow-up) | PASS at desktop width |
| 5 | Blocks: Waiting for your reply, Coming up; no My groups (admin leads none), no Needs follow-up or week table | PASS |
| 6 | Empty state | SKIPPED (blocks present; confirmed not shown) |
| 7 | Report status: breadcrumbs, title, no greeting, Needs follow-up + week only; stepper URLs; `?week=garbage` → current week | PASS |
| 8 | Church-wide no meeting → *No meeting this week for any group.*; undone afterwards | PASS |
| 9 | `/?week=2026-11-15` and `/?week=` redirect to `/dashboard/reports?week=…` | PASS |
| 10 | Prayer & follow-up links to `/dashboard/reports[?week=]` | PASS |
| 11 | Dark + es: readable, no horizontal scroll | PASS at desktop width |
| 12 | Console errors, failed requests | PASS (none) |

Not covered: 390 and 1024 px (the Chrome window didn't resize; the week line's full-width
layout below `md` is checked only in code review), leader / deacon / plain-user views, the empty
state (needs an account with nothing waiting and no plans).

### Decisions and deviations

- **Stage 1, `/` keeps the old page**: `ReportStatusDashboard` has a temporary `landing` prop
  (the greeting header and *Waiting for your reply* / *Coming up* / *My groups* around the same
  Report status body) that `/` passes for full roles; stage 2 removes it. The stepper links on that
  page already point at `/dashboard/reports`.
- **Stage 1, title**: Report status' title uses `Nav.dashboardReportStatus`, so no new
  `GroupsDashboard` key was added.
- **Stage 1, menu**: until stage 2 adds *For you*, the full-role menu has no item for `/`.
- **`pnpm build` could not run in the build sessions**: Next failed to load its SWC native
  binding (`ERR_SWC_NATIVE_CACHE`, the DACL on `C:\Users\luisz\AppData\Local` in that session's
  sandbox), before compiling anything. Lint and `tsc --noEmit` passed. Run the build locally.
  Because the build also generates `messages/en.d.json.ts`, stage 2 edited it by hand to mirror
  `en.json` (same two additions); a `pnpm build` or `pnpm dev` should leave it unchanged.
- **Stage 2, rule 9 vs rule 6**: `loadWaitingForReply()`, `loadComingUp()` (each returns a
  `Settled`, with `value: null` when the caller lacks the permission, which counts as answered and
  empty) and `loadMyGroups(ledOnly)` (throws as before; For you wraps it in `settle`). Each block
  takes an optional `data` promise defaulting to its own loader, so the leader page is unchanged.
  `MyGroupsSection` with `data` renders nothing when it failed.
- **Stage 2, copy**: the bold counts use `{n, number}` (a bare argument inside `<strong>` is typed
  `string` and clashes with the plural's number).
- **Stage 2, empty state source for My groups**: "leads no open group" = the summary answered
  and has no led open group, so a failed `/me` or summary keeps the empty state away.
- **Review fixes** (spec reviewer, after stage 2): links that now go to `/dashboard/reports` for
  full roles prefetch again (`prayer-dashboard.tsx`, `prayer/still-to-report-note.tsx`; only links
  to `/` keep `prefetch={false}`, rule 11); the week line's classes follow the
  `report-list-step.tsx` pattern (full width below `md`, card from `md`) and its `→` is
  `aria-hidden`; `MyGroupsSection` without `data` starts its read alongside the translations again;
  stale comments (`coming-up-card.tsx`, `page.tsx`, `LeaderDashboard`) updated.
- **Kept as the spec words it**: es `weekReported` agrees the verb with `total` ("1 de 5 grupos
  reportaron"), as in the spec and the board.

## Token changes

None.

## The API

No change. The week line reads `GET /small-group-reports/week` (no date) and
`GET /small-group-reports/summary`, the calls Report status already makes.

## Stage 1: Report status moves (`/dashboard/reports`)

**Files:** `app/(app)/dashboard/reports/page.tsx` (new), `app/(app)/page.tsx`,
`app/(app)/_components/groups-dashboard.tsx` (becomes `report-status-dashboard.tsx`),
`app/(app)/_components/report-week/week-stepper.tsx`, `report-week-section.tsx`,
`app/(app)/_components/prayer-dashboard.tsx`, `config/site.ts`, the four `revalidatePath("/")`
call sites, `messages/{en,es}.json`.

- **Route** (rule 3): `dashboard/reports/page.tsx` copies the `dashboard/staff` pattern:
  `requirePermission({ smallGroups: ["all"] })` (`notFound()` otherwise), metadata from
  `Nav.dashboardReportStatus`, `?week=` passed through to `parseWeekParam` exactly as today.
- **Dashboard component** (rules 10, 12): `GroupsDashboard` is renamed `ReportStatusDashboard`
  and loses *Waiting for your reply*, *Coming up* and *My groups*. Header: breadcrumbs
  `[{ href: "/dashboard/reports", labelKey: "dashboardReportStatus" }]`, title *Report status*, no
  greeting or date, description unchanged. The `GroupsDashboard` message namespace keeps its name.
- **Menu** (rule 1): the full-role group lists `dashboardReportStatus` at `/dashboard/reports`. The
  `/` item (*For you*) arrives in stage 2, so until then the full-role menu has no item for `/`
  (see Decisions). Sidebar activeness is unchanged: `/` matches only `pathname === "/"`, every
  other href matches itself and its sub-paths, so only one item is active.
- **Links** (rule 11): the week stepper's `basePath` is `/dashboard/reports` and its
  `basePath === "/"` prefetch special case goes away; Prayer & follow-up's *still to report* link
  points full roles at `/dashboard/reports` (with `?week=` when not current), scoped roles stay on
  `/`; `revalidatePath("/dashboard/reports")` sits next to every `revalidatePath("/")`.
- **Old links** (rule 4): until stage 2, `/` keeps rendering the old page for full roles (no
  redirect yet, or `?week=` would lose its page); in stage 2 `/?week=` redirects.

## Stage 2: For you (`/`)

**Files:** `app/(app)/page.tsx`, `app/(app)/_components/for-you-dashboard.tsx` (new),
`waiting-for-reply-card.tsx`, `coming-up-card.tsx`, `leader-dashboard.tsx` (`MyGroupsSection`),
`needs-follow-up-card.tsx` (`followUpItems` exported), `config/site.ts`,
`messages/{en,es}.json`.

- **Page** (rule 5): `/` for `full`: `?week=` present → `redirect("/dashboard/reports?week=…")`
  (same value), otherwise For you. Metadata title for `full` = `Nav.dashboardForYou`.
- **Order**: header (date eyebrow, greeting, `ForYouDashboard.description`), the week line, then
  the three blocks, then the empty state.
- **Rule 9 vs rule 6**: the blocks must show nothing different, yet the page has to know each
  source's settled result. Approach: each block's data call moves into an exported loader
  (`loadWaitingForReply()`, `loadComingUp()`, `loadMyGroups(ledOnly)`) returning a `Settled` (or,
  for My groups, the same throw-as-today behaviour on the leader page); the block takes an optional
  `data` promise and defaults to its own loader. The leader page passes nothing and renders exactly
  as today. For you starts the three loaders itself, hands each block its promise (so each call is
  made once) and passes the same promises to the empty-state component, which shows only when all
  three answered and are empty.
- **Week line** (rule 7): a component taking the week and summary settled promises. Counts come
  from `week.groups` (`reported` = `submitted` + `notHeld`; `total` = all but `noMeetingDay`;
  `due` = `notFiled`) and `followUpItems(summary).length` (the function *Needs follow-up* uses, so
  `FOLLOW_UP_MIN_NOT_FILED` is shared). Zero parts are left out except *reported of total*.
  Church-wide no meeting → the one-line message; no open groups → hidden; either call failed →
  the fallback line. It never affects the empty state.
- **Empty state** (rule 8): `EmptyState` (`as="h2"`) with the check-circle icon and an action
  button (`buttonVariants`) to `/dashboard/reports`.
- **Menu**: the full-role group gets `dashboardForYou` (`/`) first.

## Copy

| Namespace.key | English | Español |
| --- | --- | --- |
| `Nav.dashboardForYou` | For you | Para ti |
| `ForYouDashboard.description` | What needs you, and how the groups are doing this week. | Lo que necesita tu atención y cómo van los grupos esta semana. |
| `ForYouDashboard.weekReported` | This week: **{reported}** of **{total}** groups reported | Esta semana: **{reported}** de **{total}** grupos reportaron |
| `ForYouDashboard.weekDue` | **{count}** due | **{count}** pendientes |
| `ForYouDashboard.weekFollowUp` | **{count}** need follow-up | **{count}** necesitan seguimiento |
| `ForYouDashboard.weekNoMeeting` | No meeting this week for any group. | Esta semana no hay reunión en ningún grupo. |
| `ForYouDashboard.weekFallback` | See how the groups are doing this week. | Mira cómo van los grupos esta semana. |
| `ForYouDashboard.weekLink` | Report status | Estado de reportes |
| `ForYouDashboard.emptyTitle` | Nothing needs you right now | Nada necesita tu atención ahora |
| `ForYouDashboard.emptyBody` | Replies waiting for you, your upcoming care plans and your groups show up here. | Aquí aparecen las respuestas que esperan por ti, tus próximos planes de cuidado y tus grupos. |
| `ForYouDashboard.emptyAction` | Report status | Estado de reportes |

(ICU plurals on the counts; the link renders with a trailing arrow.)

## Not in this spec

- *Care needing attention* on For you (care Part 2, care rule 39).
- Renaming the leaders' page to For you; choosing a landing page per user.

## Design review checklist

- [ ] Boards match in light and dark: week line card from `md`, full width below; empty state.
- [ ] 1440 / 1024 / 390: nothing clipped, nothing scrolls sideways.
- [ ] No color, font, radius or shadow literals in the changed files; no new `dark:` overrides.
- [ ] English and Spanish both fit; no hard-coded strings.
- [ ] Only one sidebar item active on `/` and `/dashboard/reports`.
- [ ] `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass.
