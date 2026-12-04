# Insights: People to check on (Part 1), Leader activity (Part 2, later)

Implementation spec for **People to check on** (*Personas para contactar*, Dashboard, `/dashboard/people`)
and the **People to check on block** on *My groups* and *For you*, which don't exist today:

- **The page:** header, a group filter and reason chips (both in the URL), the open rows, a collapsed
  **Checked on · N** section, and the empty states.
- **The block:** the first 3 open rows with *See all {n}* on the leader's *My groups* and the elder's
  *For you* (and *For you*'s empty-state check).
- **Menu:** *People to check on* under Dashboard for everyone with small group access.

**Part 2** (*Leader activity* `/dashboard/leaders`, *My activity* `/dashboard/activity`, spec rules 22–32)
is **not in this handoff yet**: it starts after Part 1 is merged, with its own boards.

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
| 5. Design review fixes (Part 1) | ⬜ | |
| **Part 2, later** (spec rules 22–32) | not started | |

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

## Not in this spec

- Part 2 (*Leader activity*, *My activity*): later, own boards and stages.
- A sidebar badge, dismiss, snooze or "known absence" (rules 11, 12; *Later* in the spec).
- A reason parameter on the API: the reason filter stays in the app.

## Design review checklist

Run after implementation, against the boards listed above. Record findings in the progress log.

- [ ] Every board matches in light and dark: layout, spacing, type, states.
- [ ] 1440 / 1024 / 390: nothing clipped, nothing scrolls sideways; the chips scroll sideways inside their
      own row on the phone.
- [ ] No color, font, radius or shadow literals in the changed files, and no new `dark:` overrides.
- [ ] Gold never carries text on a light ground; status shows a dot and a word.
- [ ] Focus ring visible on every control; the *Checked on* toggle and chips are keyboard operable.
- [ ] English and Spanish both fit; no hard-coded strings (`react/jsx-no-literals` is clean).
- [ ] `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass.
