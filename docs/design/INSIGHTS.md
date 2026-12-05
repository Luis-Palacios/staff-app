# Insights: People to check on (Part 1), Leader activity and My activity (Part 2)

Implementation spec for **People to check on** (*Personas para contactar*, Dashboard, `/dashboard/people`)
and the **People to check on block** on *My groups* and *For you*, which don't exist today:

- **The page:** header, a group filter and reason chips (both in the URL), the open rows, a collapsed
  **Checked on · N** section, and the empty states.
- **The block:** the first 3 open rows with *See all {n}* on the leader's *My groups* and the elder's
  *For you* (and *For you*'s empty-state check).
- **Menu:** *People to check on* under Dashboard for everyone with small group access.

**Part 2** (*Leader activity* `/dashboard/leaders`, *My activity* `/dashboard/activity`, spec rules 22–32)
is in this handoff, below *Part 2* (Part 1 is merged). Its boards: `LeaderActivity` (component, with tweaks for
language, size, user, state and weeks), `LeaderActivity-Phone-Dark-ES`, `-My`, `-My-Empty`, `-My-Phone-ES`,
`-My-NoLink`, `-My-NoGroup-Phone-ES`, and the menu `Sidebar-Activity`, `Sidebar-Activity-Leader`; the rules note
is `canvas.json` → `notes.activityRules`.

**Decided** (cross-repo spec `../docs/specs/insights.md`, Part 1 rules 1–21 and 33; don't reopen): a
**pastoral touch** is never shown as words ("noted"); logging care (or writing the observation) is how a
row is answered, there is no dismiss or snooze (rule 11); a person in two groups shows once (rule 4); the
leader's own groups and the elder's whole church are decided by the API, this app only picks the wording.

**Depends on the API:** `membership-management/docs/INSIGHTS-API-HANDOFF.md` (Part 1, merged on `main`):
`GET /insights/people-to-check-on?groupId=`. No new permission (rule 33); auth-server is untouched.

Work through it **stage by stage**, one reviewable commit per stage, on the **`feature/insights`** branch.
Each stage must lint (`pnpm lint`), type-check (`pnpm exec tsc --noEmit`) and work in light and dark, at
1440 / 1024 / 390, in English and Spanish, before the next one starts. After each stage, write a short
summary of what changed and anything that differs from the canvas in the progress log below.

- **Design (source of truth for look):** [Staff App canvas](https://claude.ai/artifact/PLs9gdHVcigkRSAWJrsKs1),
  page **"Insights"**. Each row has a blue rules note that matches the cross-repo spec.
- **Boards, Part 1:** `PeopleToCheckOn` (component), `PeopleToCheckOn-Leader`, `-Checked`, `-Empty`,
  `-Filtered`, `-Phone-Dark-ES`; the block: `LeaderDashboard-People`, `ForYou-Elder-People`; the menu:
  `Sidebar-People`, `Sidebar-People-Leader`.
- **Design system:** [ekklesiaio Design System](https://claude.ai/artifact/3cQCVY9F8FWnLpggLknxh9). No new
  tokens (see *Token changes*).

## Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| 0. Handoff (this file) | ✅ | `4c5be74` |
| **Part 1, branch `feature/insights`** | | |
| 1. API client and types (`api/insights-api/`) | ✅ | `d006ca2` |
| 2. The page `/dashboard/people` | ✅ | `eac8f0d` |
| 3. The block on *My groups* and *For you* (+ For you's empty-state check) | ✅ | `c0638e5` |
| 4. Menu and revalidation | ✅ | `75f0551` |
| Spec review fixes: full-roles nav item needs `smallGroups: all` (leaders got a second Dashboard group), reason keys unique per group, `aria-controls` target always rendered | ✅ | `38bb52b` |
| Browser check fix: `REASON_KINDS` moved out of the `"use client"` filters file (the page crashed: a client reference on the server) | ✅ | `b93d468` |
| PR #125 bot review: care log writes also revalidate `/`, plural "See 1" / "Ver 1", the block guards `reasons[0]` | ✅ | `e722fe3` |
| 5. Design review fixes (Part 1): the not-found tab title on `/dashboard/people`, the gold ring on native selects | ✅ | `210c441`, `d3d018e` |
| **Part 2, branch `feature/insights` (new, from `main`), spec rules 22–32** | | |
| 6. Handoff, Part 2 (this section) | ✅ | `56f02be` |
| 7. API client and types for the two activity routes, `?weeks=` parsing | ✅ | `40c95b1` |
| 8. The shared figures and *Leader activity* `/dashboard/leaders` (+ church totals, group filter, number formats) | ✅ | `77c834b` |
| 9. *My activity* `/dashboard/activity` (409 and no-group notices) | ✅ | `68b1486` |
| 10. Menu items (both Dashboard groups) | ✅ | `bf87302` |
| Spec review fixes (Part 2): empty lists say so, a hidden filter never narrows, whole numbers formatted, chips keyed by id | ✅ | `adee3a2` |
| PR #126 bot review: `Meter` is full width with a fixed height by default (in the totals' column it could collapse or stretch), `sizing="grow"` in rows; "1 vencida" singular; `rounded-control` instead of `rounded-[10px]` | ✅ | the commit "Address the PR #126 review" |
| 11. Design review fixes (Part 2), branch `fix/insights-design-review`: solid segment tokens, the not-found tab title, the gold ring on native selects | ✅ | `795396c`, `210c441`, `d3d018e` |

### Browser checks (Part 2, Dec 4 2026)

Local stack, `browser-verifier` in the signed-in Chrome as **admin**, Spanish and English, light, dark once.
The window couldn't be resized (1755 px): 1024 and 390 were checked in a same-origin iframe.

| # | Check | Result |
| --- | --- | --- |
| 1 | Sidebar: … People to check on · Leader activity · Prayer & follow-up …, no My activity, one Dashboard group | PASS |
| 2 | Header en/es, group select, period links (8 active), date range | PASS |
| 3 | Church totals: 43 of 52 reports, 48 of 53 reached, 3 cares, 1 overdue with the red badge | PASS |
| 4 | Headings; groups by name; leaders by name | FAIL (API order, see below) |
| 5 | Group card: role tags, badges, bar and legend, tiles, gold unanswered, dots, "—" | PASS |
| 6 | Leader card: chips, tiles, red overdue only above 0, planned care | PASS |
| 7 | Numbers: "0.7" / "100%" in en, "0,7" / "100 %" in es | PASS |
| 8 | Red only on not filed, past due, overdue | PASS |
| 9 | Group filter `?groupId=4`: only GP - #4 and its two leaders, totals 5 of 7, 6 of 6, 1, 1 | PASS |
| 10 | Period links `?weeks=4` / `26` / none for 8, date range follows | PASS |
| 11 | `?weeks=7`, `?weeks=abc` read as 8; `?groupId=999999` loads all groups | PASS |
| 12 | `/dashboard/activity` is a 404 for a full role | PASS |
| 16 | No sideways scroll at 1024 and 390 | PASS |
| 17 | Tab reaches the select and the period links, focus ring visible | PASS |
| 18 | No console errors, no failed requests | PASS |

Check 4: leaders come back from the API in code-point order (`name.casefold()`), so "Álvaro" sorts last and
"Fátima" after "Freddy". This page shows the API's order (rule 32), so the fix is in membership-management's
sort key, not here. Fixed there in membership-management#89 (names sort without accents), merged.

The first run hit a 404 on `/insights/leader-activity`: the local API process predated the merge. It was
restarted and the run repeated.

Second run, as a **leader** (`lrpalaciosdev+2`, Harold Zeledón Cerda, GP - #1), Spanish and English, dark once,
1024 and 390 in an iframe:

| # | Check | Result |
| --- | --- | --- |
| 13 | Sidebar: one Dashboard group, My groups · People to check on · Prayer & follow-up · My activity (last), no Leader activity | PASS |
| 14 | `/dashboard/activity`: header en/es, no group select, no totals row; *Your groups* only GP - #1 (6 / 1 / 1 bar, "1 sin reporte", "1 sin responder", 10 of 13 reached), *You* only Harold; period links and `?weeks=abc` → 8 | PASS |
| 15 | `/dashboard/leaders` is a 404 | PASS |
| — | Numbers "0,7" / "100 %" in es, "0.7" / "100%" in en; red only on "1 sin reporte"; no sideways scroll at 1024 / 390; no console errors | PASS |

Noted: the 404 for `/dashboard/leaders` keeps the tab title "Actividad de líderes", because the page's metadata is
built before `notFound()`. The same happens for `/dashboard/activity` as a full role. This is cosmetic.

Not checked: the deacon variant, the unlinked and no-group notices (no test account fits), a real 1440 / 1024 / 390
window, the overdue badges ("1 vencida") and the overdue badge at 0 (no data).

### Browser checks (Part 1, Dec 4 2026)

Local stack, freshly reseeded, `browser-verifier` in the signed-in Chrome as **admin** (linked to
member Ricardo Zeledón Pérez), Spanish and English, light, dark at phone width.

| # | Check | Result |
| --- | --- | --- |
| 1 | Sidebar: For you · Report status · People to check on · Prayer & follow-up · Applications & access, no badge, current item | PASS |
| 2 | Header en/es (breadcrumbs, title, description) | PASS |
| 3 | Rows, order and copy en/es (missed 6 then 4, no church, new, quiet; Guest label; last-touch line; name links) | PASS |
| 4 | Group filter, `?groupId=` fallback for 999999 and `abc` | PASS |
| 5 | Reason chips (counts, `aria-pressed`, repeated `?reason=`), no-match empty state and Clear filters | PASS |
| 6 | *Checked on* section: collapsed, `aria-expanded`, care log (→ `/care-log/{id}`) and observation (→ report) rows | PASS |
| 7 | Actions: open rows Log care, Start care (prefilled, closed unsaved), Timeline; checked-on rows Log care and Timeline | PASS |
| 8 | 1024 and 454 px (same-origin iframe; the window couldn't be resized): no page scroll, buttons wrap, chips scroll inside their row; dark at 454 | PASS |
| 9 | Log care on Omar (one write): row moved to *Checked on* "Checked on · Dec 4, call by Ricardo Zeledón Pérez", count 2 → 3 | PASS |
| 10 | Block on For you: below Care needing attention and Waiting for your reply, 3 open rows, "See all 8" → 7 after check 9, es copy | PASS |
| 11 | Console and network after the fix: no errors, no 4xx/5xx | PASS |

The first run failed on check 0 (the page crashed); fixed in `b93d468` and run again.

Not checked: the leader and deacon variants (only an admin was signed in: *My groups*, one
Dashboard group, "All my groups", "People in your groups…"); a real 1440 px window and desktop dark
mode; the English no-match empty state (seen in Spanish only); the position against *Coming up*
(not shown for this account).

Noted: a person who is `new` can still show "Last noted {date}" when that touch is from before
they joined (rule 7 counts touches since joining; the last-touch line shows any). Josué Barrera
(joined Nov 15, noted Oct 28) reads "New in the group since Nov 15 · nothing noted yet" with
"Last noted Oct 28". As the spec says; raised for the design review.

### Decisions and deviations

- **Stage 2.** The chips and group picker are plain buttons and a native `<select>` (as `CareFilters`), not
  HeroUI components. *Clear filters* is a link to `/dashboard/people` (it clears the group as well as the
  reasons; the board's button only reset the reasons). A checked-on row offers *Log care* (outline) and
  *Timeline* only, as the board; *Start care* is for open rows. The *Checked on* kind words (`call`,
  `visit`, …) are their own lowercase `PeopleToCheckOn.kinds` keys, since the `CareLog` ones are capitalised
  labels (`heard` reads "something heard" / "algo que supimos"). `PeopleToCheckOn` joins
  `CLIENT_NAMESPACES` (the filters and the care actions are client components).
- **Stage 4, revalidation.** `revalidatePath("/dashboard/people")` is added to `revalidateReports`
  (create, save, submit, delete, no meeting), `revalidateConversations` (add, edit, delete a comment,
  resolve, reopen) and the care log actions (create, edit, complete, cancel, delete, through
  `runEntryWrite`; notes and report care drafts are not touches). Care actions already revalidate
  `/` (layout) and need nothing more. Marking a conversation read does not revalidate it.
- **Build environment.** `pnpm build` on this machine needs `SWC_NATIVE_BINDING_CACHE` pointing outside
  `%LOCALAPPDATA%` (e.g. `C:\Users\luisz\.swc-cache`), or SWC refuses its native addon (a DACL check). Not a
  repo change.

## Token changes

None. The page uses `card()`, `StatusBadge`, `InitialsAvatar`, `EmptyState` and the semantic tokens. New
Tailwind utilities needed: none.

## The API

`GET /insights/people-to-check-on?groupId=` (`smallGroups: view`; `all` sees every open group, otherwise
the groups one leads). Types are hand-written to match `api/schemas/insights.py` exactly in
`api/insights-api/types.ts`; the client is `getPeopleToCheckOn({ groupId })`.

```ts
{ today, items: PersonToCheckOn[], openCount, checkedCount }
// item: { person { kind: "member"|"guest", id, name, canOpen }, groups [{ id, name }],
//         reasons: Reason[], lastTouch: { date, kind } | null, checkedOn: CheckedOn | null }
// Reason (union on kind): missedMeetings { groupId, count, lastAttended|null, latestMissed }
//   | noChurch { groupId, sundays } | new { groupId, joinedAt } | quiet { groupId, daysSinceTouch|null }
// CheckedOn: null | { via: "careLog", entryId, date, kind: CareLogKind, byName } | { via: "observation", reportId, date }
```

Items come **open first, in rule 15's order, then the checked-on ones** (`checkedOn !== null`). The page
keeps that order.

| Status | Meaning | The page |
| --- | --- | --- |
| 403 | No small group access | `notFound()` (the page checks `smallGroups: view` first) |
| 404, `group` in `detail` | `groupId` unknown or out of reach | falls back to *all groups* (rule 13): one retry without `groupId` |
| 200, empty | Leads nothing, or not linked | the empty state |

The API has **no reason parameter**: the reason filter is applied in the app (rule 13). A row matches when
**any** of its reasons is one of the chosen kinds. Chip counts are the **open** rows with that reason in
the group filter (as the board's), before the reason filter.

## Stage 1: API client and types

**Files:** `api/insights-api/types.ts`, `api/insights-api/client.ts`.

- Types as above. `CheckedOn.kind` is `CareLogKind` from `@/api/care-log-api/types`.
- `getPeopleToCheckOn(params?: { groupId?: number })`, same `request` helper as `api/care-log-api/client.ts`
  (`cache: "no-store"`).

## Stage 2: the page (`/dashboard/people`)

**Files:** `app/(app)/dashboard/people/page.tsx`, `loading.tsx`,
`app/(app)/dashboard/people/_components/people-filters.tsx` (client: group select and chips, state in the
URL), `person-row.tsx` (server: one row, open or checked on), `checked-on-section.tsx` (client: the
collapsible section); shared with the block in `components/insights/`: `reason-line.tsx` (a reason's icon and
words) and `person-care-actions.tsx` (client: *Log care*, *Start care*, *Timeline*).

- **Page:** `requirePermission({ smallGroups: ["view"] })` → `notFound()`. Header: breadcrumbs *Dashboard ▸
  People to check on*, title, description (rule 21). `?groupId=` (one number) and `?reason=` (repeatable;
  unknown values ignored, so a stale link never errors). Groups for the picker: `getCareGroupOptions`
  (every open group for `smallGroups: all`, the groups one leads otherwise; hidden when it failed or is
  empty). A `groupId` that isn't among the options is ignored; one the API still refuses (404 `group`)
  falls back to all.
- **Filters** (rule 13): the group `<select>` and the four reason chips (*Missed meetings · Not at church ·
  New · Nothing noted*, `aria-pressed`, toggles, each with its open count). Both write to the URL with
  `router.replace(..., { scroll: false })`, as `CareFilters` does.
- **Rows** (rule 14): initials avatar; the name as a link to the person's Timeline only when
  `person.canOpen` (`personHref`), plain text otherwise; *Guest* label for guests; the groups that carry a
  reason; the main reason (first of `reasons`) in words with its icon, the others smaller; the last touch
  ("Last noted {date}" / "Nothing noted yet"); actions *Log care*, *Start care*, *Timeline*. A reason from
  another group of a person in several groups reads "{group}: {reason}" (as the board).
- **Actions:** *Log care* (`LogCareButton`, `people=[person]`, so *About* is prefilled) only with
  `careLog: create` **and** a linked member (the API answers 409 `link` otherwise). *Start care*
  (`CareFormDialog` mode `start`, `people=[person]`) only with `care: create`. *Timeline* only when
  `canOpen`. Both are hidden when the viewer can't, never disabled (rule 14).
- **Checked on** (rule 11): a collapsed `aria-expanded` section "Checked on · N" (hint "Care was logged after
  the reason started" when closed, from 1024 up). Its rows show the person, groups, the reason, a pill
  "Checked on · {date}, {kind} by {name}" linking to `/care-log/{entryId}` or "Checked on · noted in the
  report of {date}" linking to `/groups/reports/{reportId}`, and *Log care* and *Timeline*. Hidden when N is 0.
- **States:** empty ("No one to check on right now."), filtered-empty ("No one matches these filters." with
  *Clear filters*), a page error (`app/(app)/error.tsx`), `loading.tsx` skeleton. When every open row is
  filtered out but there are checked-on rows, the checked section still shows.

## Stage 3: the block

**Files:** `app/(app)/_components/people-to-check-on-card.tsx`, `leader-dashboard.tsx`,
`for-you-dashboard.tsx`.

- `loadPeopleToCheckOn(): Promise<Settled<PeopleToCheckOn | null>>`: `null` (answered, nothing to show) when
  the caller has no small group access; otherwise `settle(getPeopleToCheckOn())`.
- `PeopleToCheckOnCard({ data = loadPeopleToCheckOn() })`: the first **3 open** items (`checkedOn === null`),
  title with `openCount`, the sub line (elder: "People in the groups…", leader: "People in your groups…"),
  *See all {n}* → `/dashboard/people`; each row: avatar, name (link if `canOpen`), *Guest*, groups, main reason,
  *Log care*. **Hidden** with no open rows, a failed read, or `null`. Checked-on rows never show (rule 17).
- **Position** (rule 18): below *Care needing attention* and *Waiting for your reply*, above *Coming up*, on
  both dashboards.
- **For you's empty state** (rules 8, 9, 19): `ForYouEmpty` gets the block's settled result; the state shows
  only when it answered and has no open items. A failure keeps it away.

## Stage 4: menu and revalidation

**Files:** `config/site.ts`, `messages/*.json`, the server actions below.

- **Nav** (rule 12): full roles: For you · Report status · **People to check on** · Prayer & follow-up ·
  Applications & access; leaders and deacons: My groups · **People to check on** · Prayer & follow-up. The item
  `requires: { smallGroups: ["view"] }`, the page's own check. No badge.
- **Revalidation** (spec, *Contracts → staff-app*): every server action that creates, completes, cancels or
  deletes a care log entry, submits or edits a report, or adds a comment also calls
  `revalidatePath("/dashboard/people")`.

## Copy

All new UI text, both languages (see "Adding UI text" in `CLAUDE.md`). Namespace `PeopleToCheckOn`; the nav
label in `Nav`.

| Namespace.key | English | Español |
| --- | --- | --- |
| `Nav.dashboardPeople` | People to check on | Personas para contactar |
| `PeopleToCheckOn.title` | People to check on | Personas para contactar |
| `PeopleToCheckOn.description` | People who may need a call or a visit. Logging care marks them as checked on. | Personas que quizás necesitan una llamada o una visita. Registrar cuidado las marca como contactadas. |
| `PeopleToCheckOn.group` | Group | Grupo |
| `PeopleToCheckOn.allGroupsElder` / `allGroupsLeader` | All groups / All my groups | Todos los grupos / Todos mis grupos |
| `PeopleToCheckOn.reasonsLabel` | Filter by reason | Filtrar por motivo |
| `PeopleToCheckOn.chips.*` | Missed meetings · Not at church · New · Nothing noted | Faltan a reuniones · No vienen a la iglesia · Nuevos · Sin nada registrado |
| `PeopleToCheckOn.reasons.missedMeetings` | Missed the last {count} meetings · last came {date} | Faltó a las últimas {count} reuniones · vino por última vez el {date} |
| `PeopleToCheckOn.reasons.missedMeetingsNever` | Missed the last {count} meetings · hasn't come since joining | Faltó a las últimas {count} reuniones · no ha venido desde que se unió |
| `PeopleToCheckOn.reasons.noChurch` | Hasn't been at church the last {count} Sundays | No ha venido a la iglesia los últimos {count} domingos |
| `PeopleToCheckOn.reasons.new` | New in the group since {date} · nothing noted yet | Nuevo en el grupo desde el {date} · nada registrado aún |
| `PeopleToCheckOn.reasons.quiet` | Comes to the group · nothing noted in {count} days | Viene al grupo · nada registrado en {count} días |
| `PeopleToCheckOn.reasons.quietNever` | Comes to the group · nothing noted yet | Viene al grupo · nada registrado aún |
| `PeopleToCheckOn.lastNoted` / `nothingNoted` | Last noted {date} / Nothing noted yet | Última nota: {date} / Nada registrado aún |
| `PeopleToCheckOn.checkedBy` | Checked on · {date}, {kind} by {name} | Contactado · {date}, {kind} de {name} |
| `PeopleToCheckOn.checkedByReport` | Checked on · noted in the report of {date} | Contactado · anotado en el reporte del {date} |
| `PeopleToCheckOn.checkedTitle` | Checked on · {count} | Contactados · {count} |
| `PeopleToCheckOn.checkedHint` | Care was logged after the reason started | Se registró cuidado después del motivo |
| `PeopleToCheckOn.empty` | No one to check on right now. | No hay nadie por contactar ahora. |
| `PeopleToCheckOn.emptyFiltered` | No one matches these filters. | Nadie coincide con estos filtros. |
| `PeopleToCheckOn.clear` | Clear filters | Quitar filtros |
| `PeopleToCheckOn.logCare` / `startCare` / `timeline` | Log care / Start care / Timeline | Registrar cuidado / Iniciar acompañamiento / Historial |
| `PeopleToCheckOn.guest` | Guest | Invitado |
| `PeopleToCheckOn.block.subElder` / `subLeader` | People in the groups who may need a call or a visit. / People in your groups who may need a call or a visit. | Personas de los grupos que quizás necesitan una llamada o una visita. / Personas de tus grupos que quizás necesitan una llamada o una visita. |
| `PeopleToCheckOn.block.seeAll` | See all {count} (one: See 1) | Ver las {count} (one: Ver 1) |

The care log kind words in *Checked on* (`call`, `message`, …) are their own lowercase
`PeopleToCheckOn.kinds` keys, since they sit mid-sentence ("call by Ana").

Left as they are after the spec review: the *Checked on* pill link is 32 px high (as the board draws
it; the row's own buttons are full size), and when logging care answers the last open row the
list is replaced by the empty state, so focus goes back to the page rather than `#people-list`.

## Part 2: Leader activity and My activity

Spec rules 22–32 and *Copy (en / es), Part 2* (the board's rules note, `notes.activityRules`, holds the full
wording). Two read-only pages over the last 4, 8, 12 or 26 weeks. **Rule 32 is binding**: no sort by a metric,
no ranking, no averages or comparisons; groups and leaders stay in the order the API returns (by name); red
(danger) only for *not filed* reports, *past due* plans and *overdue* check-ins, and only when above 0; every
figure (segmented bar, meter, dot row) is one group's or one leader's numbers against its own whole.

**The API** (`membership-management/docs/INSIGHTS-API-HANDOFF.md`, merged on `main`). Types are hand-written to
match `Activity*Schema`, `GroupActivitySchema`, `LeaderActivitySchema` and `ActivitySchema` in
`api/schemas/insights.py` exactly, in `api/insights-api/types.ts`:

- `GET /insights/leader-activity?weeks=&groupId=` (`smallGroups: all`; 403 otherwise; 404 `group` for an
  unknown, closed or out-of-reach `groupId`) → `getLeaderActivity({ weeks, groupId })`.
- `GET /insights/my-activity?weeks=` (scoped; 403 for full roles; 409 `member` when unlinked) →
  `getMyActivity({ weeks })`.
- Both return `{ from, to, weeks, groups[], leaders[] }`. 422 `weeks` never happens: the pages validate first.

| Status | Meaning | The page |
| --- | --- | --- |
| 403 | Not the role for this route | `notFound()` (the page checks permissions first) |
| 404, `group` | `groupId` unknown or closed (Leader activity) | falls back to *all groups*: one retry without `groupId` |
| 409, `member` | My activity without a linked member | the notice "Link your account to a member…" |
| 200, `groups` empty | My activity, leads no group | the notice "You don't lead a group right now." |

### Stage 7: API client and types

**Files:** `api/insights-api/types.ts`, `api/insights-api/client.ts`. (Number formats live with the figures, in
`components/insights/activity/format.ts`, not in a `lib/` module.)

- Types as above, plus `ACTIVITY_WEEKS = [4, 8, 12, 26]` and `DEFAULT_ACTIVITY_WEEKS = 8` in `types.ts` (no
  `"use client"`), and `parseActivityWeeks(value)` (anything else is 8, rule 22).
- `getLeaderActivity` and `getMyActivity`, same `request` helper as `getPeopleToCheckOn` (`cache: "no-store"`).

### Stage 8: the figures and *Leader activity* (`/dashboard/leaders`)

**Files:** `app/(app)/dashboard/leaders/page.tsx`, `loading.tsx`; shared with *My activity* in
`components/insights/activity/`: `activity-view.tsx` (header controls, groups, leaders), `activity-period.tsx`
(period links and date range), `activity-group-filter.tsx` (client, the group select), `group-activity-card.tsx`,
`leader-activity-card.tsx`, `church-totals.tsx`, `figures.tsx` (segmented bar, meter, dot row, stat tile, badge),
`format.ts`.

- **Page:** `requirePermission({ smallGroups: ["all"] })` → `notFound()`. `?weeks=` (rule 22) and `?groupId=`
  (a group that isn't among the picker's options is ignored; one the API still refuses, 404 `group`, falls back to
  all). The picker uses `getCareGroupOptions(true, [])` (every open group); hidden when that read failed.
- **Order:** the page header, the controls row (group select, the four period links, the date range), the
  church totals, *By group*, *By leader*. Everything is rendered in the order the API returns.
- **Totals** (rule 30): sums over the `groups` and `leaders` the API returned, so they follow the group filter:
  `filed` of `expected`, `reached` of `roster` (each with a meter, its own whole), cares `owned`, `overdue`
  (a danger badge "Overdue" only above 0).
- **Group card:** the name (link to `/groups/{id}`), a tag per leader ("Leader" / "Co-leader" and name),
  a badge ("All filed" or "{n} not filed"; none when nothing was expected), the *Reports* segmented bar (28 px, 2 px
  gaps; a part at 0 draws nothing; a count printed in the block when it is at least 10% of the whole; the legend
  prints the rest), four tiles (time to submit, observations, items, reply time with an *{n} unanswered* gold badge),
  *Within 2 days* (a meter) and *People reached* (a dot row up to 24 people, a meter above). A group with nothing
  expected says "No reports were expected in this period." and shows "—" for the report figures.
- **Leader card:** initials, name, the group tags, four tiles (wrote, took part, comments, cares owned with an
  *{n} overdue* danger badge above 0) and *Planned care* (a thin segmented bar of done, cancelled and past due, and
  the list of the three counts; past due in danger only above 0).
- **States:** a page error (`app/(app)/error.tsx`), `loading.tsx`. Numbers go through `Intl.NumberFormat(locale)`
  (`2.3` / `86%` in English, `2,3` / `86 %` in Spanish); a `null` metric reads "—" and a zero reads 0.

### Stage 9: *My activity* (`/dashboard/activity`)

**Files:** `app/(app)/dashboard/activity/page.tsx`, `loading.tsx`.

- `requirePermission({ smallGroups: ["view"] })`, then `notFound()` for `getSmallGroupAccess === "full"` (full roles
  find themselves on *Leader activity*). Same view as Stage 8 with *Your groups* / *You*, no group select and no
  totals row.
- 409 → the notice "Link your account to a member to see your activity."; `groups` empty → "You don't lead a group
  right now."; both as the boards' dashed notice with an icon tile, in place of the controls and cards.

### Stage 10: menu

`config/site.ts`: *Leader activity* in the full roles' Dashboard group right after *People to check on*
(`requires: { smallGroups: ["all"] }`), and *My activity* as the last item of the leaders' group after *Prayer &
follow-up* (`requires: { smallGroups: ["view"] }`; the group is hidden for `smallGroups: all` by its `unless`, so
leaders never see a second Dashboard group). No badge.

### Decisions and deviations (Part 2)

- The period control is four links (`?weeks=`; 8 leaves the URL clean), not buttons with state as in the board's
  tweak, so the choice is a URL and the page stays a server component. The group select is the only client
  component (`activity-group-filter.tsx`); the date range is `formatCalendarSpan` (the app's own span format),
  not the board's hand-written "Oct 9 – Dec 3, 2026".
- Group tags show the leaders of the group with "Leader" / "Co-leader"; a leader's tags are the names of the
  groups in `groupIds`, found in the groups shown or the filter's options (a group known to neither is left
  out; the API narrows `leaders` to the filtered group's leaders but may list their other groups).
- A group with nothing expected keeps the API's own figures (people reached, unanswered, nulls as "—"); the board
  forced them to blank. The "—" carries a screen-reader "No value yet" (`Activity.noValue`).
- The root breadcrumb is the app's `Nav.dashboard`, not the board's Spanish "Inicio".
- Counts and labels in messages use `{n, number}`, so plural and number formats follow the language.
- *My activity* with `groups: []` (the API's answer for a leader of nothing) shows the no-group notice; 409 with
  `member` in `detail` shows the unlinked notice; any other error goes to `app/(app)/error.tsx`.
- Review fixes (stage 11):
  - An empty list says so under its heading. *By group* with no open groups: "There are no open groups to show." /
    "No hay grupos abiertos para mostrar.". *By leader* with nobody leading: "No one leads these groups right
    now." / "Nadie dirige estos grupos por ahora.". These sentences are not on the boards.
  - When the groups read fails, the picker is hidden and `?groupId=` is dropped too, so a filter you can't see or
    clear never narrows the page.
  - Whole numbers in tiles, totals and planned-care counts go through `useFormatter().number`.
  - Group chips are keyed by id.
  - The period links keep `replace`, as Part 1's filters do: a filter change is not a history step.

### Copy (Part 2)

Namespace `Activity` (the nav labels in `Nav`: `dashboardLeaders` *Leader activity* / *Actividad de líderes*,
`dashboardActivity` *My activity* / *Mi actividad*). Wording from the spec and the board's rules note; in
`messages/en.json` and `messages/es.json`. Nothing in `Activity` is client code (the group select gets its label
as a prop), so it is not in `CLIENT_NAMESPACES`.

### Token changes (Part 2)

**Design review (Dec 5, 2026): three solid segment tokens added**, each with a `-foreground`, in
`tokens/themes/{light,dark}.json` and `@theme inline`. They fill the reports bar's segments and the legend and
planned-care swatches, and carry the segment's count as text at AA:

| Token | Light | Dark |
| --- | --- | --- |
| `success-solid` / `-foreground` | `success-800` `#1E6B45` / white (6.5:1) | new `success-solid-on-dark` `#3FAE7A` / navy-900 (5.7:1) |
| `neutral-solid` / `-foreground` | `ink-faint` `#8D9AAB` / navy-900 (5.5:1) | new `neutral-solid-on-dark` `#5E7391` / white (4.8:1) |
| `danger-solid` / `-foreground` | `danger-700` `#B42318` / white (6.6:1) | new `danger-solid-on-dark` `#E5655B` / navy-900 (4.8:1) |

The dark values are the boards'. Light reuses brand colors close to the boards' (`#146C43`, `#7F92AB`) rather
than adding two more. `neutral-solid` replaces `subtle` here, because `subtle` is decorative-only. **The
ekklesiaio Design System and the canvases need a re-sync after this merges.** The text below is the Part 2
state before the review.

Before: none added. The boards' figure colors map onto the existing semantic tokens: filed `bg-success`, no meeting
`bg-subtle`, not filed and past due `bg-danger`, tracks `bg-field-border`, meter fill and reached dots `bg-accent`
(navy in light, gold in dark, as the board's `meter`), badges `StatusBadge`-style `*-soft` pairs. The two dark
colors the boards use, `#3FAE7A` (filed) and `#E5655B` (not filed), are **not** covered: the app's dark
`success` / `danger` are the lighter `#8EDDB4` / `#FDA29B` (`success-on-dark`, `danger-on-dark`), and light
`success` is `#1F8A55` where the board draws `#146C43`. The page uses the existing tokens (green and red still sit
apart with the gray between, and counts are printed); if the design review wants the board's exact solids, a
`success-solid` / `danger-solid` pair in `tokens/themes/{light,dark}.json` is the change.

For the design review (PR #126 bot note): the *No meeting* segment prints its count in `--heading` on `--subtle`.
In dark mode that pair is 4.47:1, just under AA's 4.5:1 for 13 px text, and `--subtle` is meant as decorative. The
legend prints the same count. A solid segment token pair would settle it too.

## Not in this spec

- Ranking, sorting by a metric, averages or comparisons (rule 32), weekly strips and trends (no per-week data).
- A sidebar badge, dismiss, snooze or "known absence" (rules 11, 12; *Later* in the spec).
- A reason parameter on the API: the reason filter stays in the app.

## Design review checklist

Run after implementation, against the boards listed above. Record findings in the progress log.

- [x] Every board matches in light and dark: layout, spacing, type, states. The segment colors now match (solid
      tokens).
- [x] 1440 / 1024 / 390: nothing clipped, nothing scrolls sideways; the chips scroll sideways inside their
      own row on the phone. Checked in a same-origin iframe: the window would not resize.
- [x] No color, font, radius or shadow literals in the changed files, and no new `dark:` overrides.
- [x] Gold never carries text on a light ground; status shows a dot and a word.
- [x] Focus ring visible on every control (native selects fixed in the review); chips operate with Enter and
      Space. The *Checked on* toggle was not on the page during the review.
- [x] English and Spanish both fit; no hard-coded strings (`react/jsx-no-literals` is clean).
- [x] `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass.

### Design review (Dec 5, 2026)

Decisions:
- **Dark-mode green and red:** add solid tokens to match the boards and lift the *No meeting* contrast (see *Token
  changes (Part 2)*).
- **A group with no expected reports:** keeps its real figures.
- **A new person's "Last noted" line:** stays as is.
- **The empty-list sentences:** accepted.
- **The 404 tab title:** fixed. `lib/page-title.ts` returns "Page not found" / "No encontramos esta página"
  when the page's own check refuses the role (`/dashboard/people`, `/dashboard/leaders`, `/dashboard/activity`).

Checked as **admin**, with the widths in an iframe:
- **No sideways scroll:** at 1440, 1024 and 390, light and dark, on `/dashboard/people` and `/dashboard/leaders`.
- **Segment colors**, as measured:
  - light: `rgb(30,107,69)` / white, `rgb(141,154,171)` / navy, `rgb(180,35,24)` / white;
  - dark: `rgb(63,174,122)` / navy, `rgb(94,115,145)` / white, `rgb(229,101,91)` / navy;
  - the legend swatches match.
- **Refused page:** `/dashboard/activity` reads "No encontramos esta página - ekklesiaio" / "Page not found -
  ekklesiaio". The pages the role may open keep their titles.
- **Gold text:** only on navy.
- **Selects:** the group selects showed only the browser outline. They now draw the gold ring (the global focus
  rule covers `select`).

Not checked:
- the leader half of the title check;
- the planned-care swatches (not on the admin's pages);
- the *Checked on* toggle;
- a real resized window.
