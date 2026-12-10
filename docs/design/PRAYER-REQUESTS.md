# Prayer requests: the Prayer page, a request's page, the report form's *Still praying for*

Implementation spec for **prayer requests** (sidebar item *Prayer* / *Oración*, `/prayer`,
`/prayer/new`, `/prayer/[id]`), new today, plus changes to the report form, Report detail,
Prayer & follow-up and the person timeline:

- A request is a record of its own (status, dated updates, an answer), fed by the prayer items of
  submitted reports and addable with no report.
- The Prayer page lists them in four tabs; a request's page holds its stream, status actions and
  visibility; the report form lists the group's open requests to update right away.
- Report detail, Prayer & follow-up and the timeline show the request's status pill.

**Decided:** everything in `docs/specs/prayer-requests.md` (workspace repo), rules 1-29. Also:

- Rule 18 reply: when a leader makes a group request *Elders only*, the API's PATCH answers 200
  with `canChange` and `canDelete` false and later reads are 404. The page then leaves to
  `/prayer` with a note that only elders can see it now.
- The 409 "no linked member" is matched by `code: "link"`, never by text.
- Actions show from the API's `canChange` / `canDelete`. Permissions are checked, never roles.
- Open question, **not decided here**: whether the person timeline's group filter hides the
  church's (non-group) requests. The API hides them while a group is picked (as for care
  sources); the app just shows what it returns.

**Depends on the API:** `membership-management/docs/PRAYER-REQUESTS-API-HANDOFF.md` (merged) and
auth-server's `prayerRequest` resource (merged). The API client is hand-written from the API's
source (no generator).

Work through it **stage by stage**, one reviewable commit per stage, on the
**`feature/prayer-requests`** branch.

- **Design:** Staff App canvas, page "Prayer requests" (`design-canvas/project/`): `Prayer*`,
  `PrayerRequest*`, `PrayerForm*`, `PrayerAnswerDialog*`, `PrayerStillList*`, `ReportForm-Still*`,
  `ReportDetail-Prayer*`, `PersonTimeline-Prayer*`, `Sidebar-Prayer*`, `PrayerIcon`,
  `CareList-Prayer-Leader`.

## Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| 1. `prayerRequest` permission, API client and types, `PrayerIcon`, nav item | ✅ | `559b9f8` |
| 2. Prayer page `/prayer` (tabs, filters, rows) and WhatsApp copy | ✅ | `cba6556` |
| 3. Request page `/prayer/[id]`, add/edit form, status dialogs, server actions | ✅ | `66ea59a` |
| 4. Report form: *Still praying for*, `prayerRequestId` sent back | ✅ | `d5feb91` |
| 5. Pills on Report detail and Prayer & follow-up, timeline rows | ✅ | `746488c` |
| 6. Handoff closed | ✅ | `3db1692` |
| 7. Review fixes | ✅ | `4d812fd` |
| 8. Browser checks and the church-date fix | ✅ | see `git log` (`fix(prayer): last activity on the church's day`) |
| 9. PR review fixes (#135 bot review) | ✅ | see `git log` (`fix(prayer): PR review notes`) |

### Browser checks

Local stack, December 9, 2026: membership-management `main` with migrations `027e187949b9` and
`a7d3c5e1f942` applied (the backfill made 88 *Praying* requests), staff-app on this branch. Run by the
`browser-verifier` agent in the signed-in admin's Chrome, linked to a member. Writes only on two
"BV test" requests it created, deleted at the end. Theme and language were restored.

| # | Check | Result |
| --- | --- | --- |
| 1 | Nav *Prayer* / *Oración* after *Care calendar*, opens `/prayer`, active state | PASS |
| 2 | `/prayer` tabs with counts, rows, group / Mine-All / search filters in the URL | PASS |
| 3 | *Answered* empty state (en, es); range Last 3 months / This year / Custom with From–To | PASS |
| 4 | `/prayer/new`: Church + groups, no default visibility, "Choose who can see it.", rule 18 labels and guidance line (en, es), Church hides the group option | PASS |
| 5 | Request page: add / edit / delete an update; *Mark as answered* (future date refused), *Pray again*, *No longer needed* (en, es dialogs) | PASS |
| 6 | Answered row with *How God answered*; *Copy for WhatsApp* toast (en, es) | PASS |
| 7 | Backfilled request: source report, *Edit in the report*; `/edit` text locked | PASS |
| 8 | Report detail pills link to `/prayer/{id}`; Prayer & follow-up previous week shows pills | PASS |
| 9 | Report edit: *Still praying for (optional)*, 5 then *Show all 14*, *Still praying* pressed state; not saved | PASS |
| 10 | Person timeline: *Prayer request* rows with status and *Open the prayer request*; *Prayer* chip filters | PASS |
| 11 | `/prayer/999999` shows the not-found page | PASS |
| 12 | Dark + Spanish at 1440 on `/prayer`, `/prayer/new` and a request page: no English left | PASS |

Found and fixed: the list's *Last activity* took the UTC date of the timestamp, so a change after
6 pm in Managua read as the next day. It now uses the church's day (`churchDateIn` with
`useChurchTimeZone`), as the request page already did.

**Not covered:**
- **Widths:** the phone (390) and 1024 layouts, because the Chrome window wouldn't resize below its width.
- **Roles:** other roles (leader, deacon, a user without the permission). Only the signed-in admin was checked.
- **Untried actions:**
  - *Show more* paging, the *Mine* toggle and the *Needs an update* tab's rows;
  - *Change who can see it*, *Others* and editing an own request;
  - a *Prayer answered* timeline row.
- **Console capture** started late in the run.

### Decisions and deviations

- The nav item sits after *Care calendar*.

- Stage 3: the request form reuses the report form's tag editor (`ReportItemEditor`) with an empty roster, so `@` finds people through the church-wide search only; that search action checks `smallGroupReports` create/update, so a user with only `prayerRequest` permissions sees no results (open question for the API/permissions). With no group chosen the field is plain text.
- Stage 3: the group is not editable after creation (the API's PATCH has no group); the text is locked when `source` is set, and the API's 409 `report` covers the rest.
- Stage 3: `/prayer/[id]` redirects to `/` without `prayerRequest: view`; edit needs `update` and `canChange`.
- Stage 4: *Still praying for* is a slot (`stillPraying`) in `ReportItemsFields`, filled by `report-flow.tsx` for anyone with `prayerRequest: view` on a held report; it loads the open list through `listOpenPrayerRequestsAction` and shows it only when it is not empty. Before the report's first save there is no report id, so *Still praying* is disabled with a note; *Answered* and *No longer needed* work at once.
- Stage 4: the answered dialog adds a praise item (answer text, then the request's tags up to 10, text cut to fit 1024) with `prayerRequestId`. Items carry `prayerRequestId` through `DraftItem`, `formFromReport` and `toItemInput`, and the zod schema accepts it; a text-only older draft in the device copy simply has none.
- Stage 5: `PrayerPill` is drawn by `ReportItemList` (Report detail, Prayer & follow-up, the conversation panel) and by the timeline's report rows, from the item's `prayerRequest`. Timeline kind `prayerRequest` has its own row (`timeline-prayer-row.tsx`), shown under *All* and the *Prayer* chip. The month heading's "reports" count and the chip summary count prayer rows with reports under *Prayer* only; the chip counts come from the API.

## Token changes

None.

## The API (as built in membership-management)

All under the API base, `Authorization: Bearer <JWT>` (`authenticatedFetch`).

| Route | Notes |
| --- | --- |
| `GET /prayer-requests?tab=&groupId=&noGroup=&mine=&q=&from=&to=&cursor=` | `{ items, nextCursor }`, 25 a page; `from`/`to` only for `answered` (422 `range` style errors) |
| `GET /prayer-requests/counts?groupId=&noGroup=&mine=&q=` | `{ praying, answered, needsUpdate, all }` |
| `POST /prayer-requests` | 201 detail; 409 `link`; 422 `visibility`, `text`, `others`, `requested_on`, `tag`, `items`; 404 group |
| `GET /prayer-requests/{id}` | detail with `stream`, `editInReport`; 404 outside rule 19 |
| `PATCH /prayer-requests/{id}` | `segments` (409 `report` while linked), `others`, `visibility`, `requestedOn`; 200 even if the caller then loses sight of it (`canChange` false) |
| `DELETE /prayer-requests/{id}` | 204; 409 `report`; 403 |
| `POST /prayer-requests/{id}/status` | `answered` (`answerKind`, `answer`, `answeredOn`), `closed` / `praying` (`note`); 422 `answer`, `answered_on`; 409 `status` |
| `POST /prayer-requests/{id}/prayed` | `{ reportId }`, idempotent; returns detail |
| `POST /prayer-requests/{id}/updates` | `{ text }` 201 stream item |
| `PATCH` / `DELETE /prayer-request-updates/{id}` | own notes |
| `GET /small-groups/{id}/prayer-requests/open?reportId=` | `{ items }` rows plus `prayedOnThisReport` |

Additive: report items carry `prayerRequest { id, status, answerKind } | null` and (editors only)
`prayerRequestId`; item inputs accept `prayerRequestId`; the timeline has kind `prayerRequest`
(`event: requested | answered`, `prayerRequest: row`) and its report items carry `prayerRequest`.

## Stages

**Stage 1.** `lib/auth/permissions.ts` gets `prayerRequest: "all" | "view" | "create" | "update"`;
`api/prayer-requests-api/{types,client}.ts`; `PrayerIcon` (filled, one path, `components/icons.tsx`);
nav item `prayer` after Care calendar (`requires: { prayerRequest: ["view"] }`), icon rendered
filled by the sidebar.

**Stage 2.** `app/(app)/prayer/page.tsx` and `_components/`: tabs with counts (`StatusTabs`),
filters (group, Mine/All, search `?q=`, answered range), rows, *Copy for WhatsApp* /
*Copy all for WhatsApp*, empty states, the *Add a prayer request* button (floating on phones).
URL: `?tab=praying|answered|needsUpdate|all&group=&mine=1&q=&range=3m|year|custom&from=&to=`
(`group=none` is *No group*). Needs `prayerRequest: view`, else redirect to `/`.

**Stage 3.** `/prayer/[id]` (head, answer card, add update, stream with edit/delete of own notes,
details card: visibility, Others, source, delete), `/prayer/new` and `/prayer/[id]/edit` (same
form), dialogs *Mark as answered*, *No longer needed*, *Pray again*, visibility and Others dialogs.
Server actions in `app/(app)/_actions/prayer-actions.ts`.

**Stage 4.** `report-items-field.tsx` and the report-form libs keep `prayerRequestId` on every
prayer and praise item read and send it back; *Still praying for* list above the new prayer items
(held reports, draft or submitted; collapsed after 5); the *Answered* action opens the same dialog
and then adds a praise item (answer text + the request's tags) linked to the request.

**Stage 5.** A `PrayerPill` (`StatusBadge`, link to `/prayer/{id}`) on prayer items in Report
detail and Prayer & follow-up, and on the timeline's report rows; two new timeline rows
(*Prayer request*, *Prayer answered*) following `timeline-care-row.tsx`; the *Prayer* chip counts
them.

## Copy

Added to `Nav`, a new `Prayer` namespace (`vis`, `dialog`, `detail`, `stream`, `form`), `ReportForm.still` and `ReportTimeline.prayer*` (en and es); exact strings from the spec's staff-app
contract and the boards. Listed in `messages/en.json` / `es.json`.

## Not in this spec

Rule 29 (diary, member access, notifications, counters, comments, yearly view, WhatsApp for
praying requests, export).

## Design review checklist

- [ ] Boards match in light and dark; 1440 / 1024 / 390; en and es.
- [ ] No color literals; status shows a dot and a word; focus visible.
- [x] `pnpm lint` and `pnpm exec tsc --noEmit` pass (one pre-existing import-order warning in `member-form.tsx`).
- [x] `pnpm build` passes (run outside the sandbox; inside it SWC can't write its native cache).

Open questions: whether the timeline group filter hides church requests (the API hides them while a group is picked; not decided here); whether prayer-only users should be able to use the `@` search (it checks `smallGroupReports`).

## Review fixes

1. Visibility labels follow the boards: *{Group}'s leaders and the elders* / *Elders only* / *All leaders*, with the boards' descriptions (form, visibility dialog, details card and header all read them from `Prayer.vis`).
2. Saving an edit that returns `canChange` false leaves to `/prayer` with the "no longer see" toast, not to the request's page.
3. `write()` revalidates only `/prayer` (the page, not the layout) when the result means the viewer lost the request (delete, or `canChange` false after an update); other writes keep the layout.
4. `visGuide` is rule 18's guidance line.
5. Copy to the spec's contract: *How did God answer?*, *Marcar como contestada*, *Ya no se necesita*, *Contestada*, *Editar en el reporte*, *De un punto de un reporte que se quitó*; no "informe" left in `es.json`.
6. `/prayer/[id]` metadata is the plain Prayer title: no fetch, no request text, no permission leak.
7. The API gives no field for a request linked to a report the viewer can't open (`source` is null then), so the edit form sends `segments` only when the text changed, and a 409 `report` locks the text field with the API's message.
8. When the report has 20 praise items the Answered dialog says none will be added (`formHintFull`); the status change is kept.
9. `?range=6m` reads "in the last 6 months".
10. The timeline's "N reports" summary counts reports only.
11. Handoff ticks and text corrected.

### PR review (#135)

1. `listOpenPrayerRequestsAction` validates `reportId` too, like every other id a server action takes.
2. The *Answered* range's *Custom* pickers show from the URL only (`range=custom`); no local state left to go stale after switching tabs.
3. When the API refuses the picked group (404), the list drops only the group, keeps the other filters, and *Show more*, *Copy all* and the group picker use what's shown.
4. *Copy all* copies nothing and shows the copy-failed toast when a later page fails, and is pending while it pages (no double run).
5. Switching the form's group to *Church* keeps tagged people's names as plain text instead of cutting them out.
6. The read-only notice on `/prayer/[id]` follows the page's `canChange` (which includes the `prayerRequest: update` permission).
7. The Answered dialog also marks a future date invalid before saving.
