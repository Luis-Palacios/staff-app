# Care and the care log: logging care, the Care page, a care's page

Implementation spec for **the care log** (Part 1) and **care** (*acompañamiento*, Part 2), which
don't exist today:

- **Part 1, the care log:** a *Log care* form (a call, messages, a meeting, a visit, something
  someone told us, a note; done or planned) opened from the person's Timeline tab, a report row,
  the conversation panel and Prayer & follow-up; care log entries on the person timeline with a
  *Care* chip and a *Coming up* heading; *Record how it went* for plans whose date passed; and a
  *Coming up* block on both dashboards.
- **Part 2, care:** a **Care** page (`/care`, sidebar *Care* / *Acompañamientos* with a badge) with
  *Needs attention · Open · Unread · For prayer · Closed*; a care's page (`/care/[id]`) with its
  stream, owners, next check-in, *Add update*, *Take it*, *Close* and *Reopen*; the *Start care*
  and *Edit care* form; *Add to care*; the care menu on report rows, items, the conversation panel
  and Prayer & follow-up; *Care needing attention* on the dashboards; *Care started* and "In care"
  on the timeline.

**Decided** (cross-repo spec `../docs/specs/care.md`, rules 1–40; don't reopen):

- Words: **Care** (EN) / **Acompañamiento** (ES) for a care; **Care log entry** / **Registro de
  cuidado** for one event; **Owner** / **Responsable**. The UI never says "case" or "caso", and
  Spanish labels avoid *pastoral* (leaders log care too).
- Who sees a care log entry: *Elders and {name}'s leaders* (default) or *Elders only*; inside a
  care it follows the care (rules 8–9). Who can open a care: *Elders and owners*, *Elders, owners
  and their leaders*, or *All leaders*, chosen when starting it, **with nothing pre-selected**
  (rules 15, 17). What you can't open never shows, not even a hint (rule 19).
- Admins are treated exactly as elders (rule 20). The person never sees any of it.
- Only owners and elders move the next check-in, and only together with an update (rule 23).
- The **care icon is the filled open-hands shape** (`CareIcon`, stage 1), never the heart: the heart
  stays prayer's.

**Depends on the API:** `membership-management/docs/CARE-API-HANDOFF.md` (Part 1 stages 1–4 for
stages 1–5 here; Part 2 stages 6–11 for stages 7–12 here) and `auth-server/docs/CARE-HANDOFF.md`
(the `careLog` and `care` permissions). If a stage starts before its endpoints are on `main`, say so
and stop; stub nothing in committed code.

Work through it **stage by stage**, one reviewable commit per stage: Part 1 on the **`feature/care-log`**
branch (stages 1–6), Part 2 on the **`feature/care`** branch (stages 7–12), started from `main` after Part 1
merges. Each stage must lint (`pnpm lint`), type-check (`pnpm exec tsc --noEmit`) and work in light
and dark, at 1440 / 1024 / 390, in English and Spanish, before the next one starts. After each
stage, write a short summary of what changed and anything that differs from the canvas in the
progress log below.

- **Design (source of truth for look):** [Staff App canvas](https://claude.ai/artifact/PLs9gdHVcigkRSAWJrsKs1),
  page **"Care"**. Each row has a blue rules note that matches the cross-repo spec.
- **Boards, Part 1:**
  - *Logging care*: `CareLogForm` (component), `CareLog-Call`, `CareLog-Planned` (from a
    conversation), `CareLog-Heard` (*Elders only*, someone not in the system), `CareLog-Complete`
    (*Record how it went*), `CareLog-Leader-Message`, `CareLog-Phone-Dark-ES`.
  - *On the person timeline*: `MemberDetail-Timeline-Care`, `MemberDetail-Activity-Care`,
    `PersonTimeline-Care`, `PersonTimeline-Care-Leader`, `PersonTimeline-Care-Filter`,
    `PersonTimeline-Care-Guest`, `PersonTimeline-Care-Phone-Dark-ES`.
  - *Coming up*: `LeaderDashboard-Elder-Care`, `LeaderDashboard-Care`,
    `LeaderDashboard-Care-Phone-Dark-ES`.
- **Boards, Part 2:**
  - *The Care page*: `CareList` (elder, Needs attention), `CareList-Open`, `CareList-Leader`,
    `CareList-Prayer-Leader`, `CareList-Empty`, `CareList-Phone-Dark-ES`, `Sidebar-Care`.
  - *A care's page*: `CareDetail` (urgent, overdue, elder owner), `CareDetail-Update`,
    `CareDetail-Lucia-Leader` (leader owner, due today), `CareDetail-NeedsOwner`,
    `CareDetail-Close`, `CareDetail-Closed`, `CareDetail-Phone-Dark-ES`.
  - *Starting care*: `StartCareForm` (component), `StartCare-Blank`, `StartCare-FromFollowUp`,
    `StartCare-Leader-NoOwner`, `StartCare-Leader-Private`, `StartCare-FromCareLog`,
    `StartCare-Edit`, `StartCare-Phone-Dark-ES`, `AddToCareDialog` (component), `AddToCare`,
    `AddToCare-Entry`, `CareMenu`.
  - *Dashboards and timeline*: `LeaderDashboard-Elder-CareFull`, `LeaderDashboard-CareFull`,
    `MemberDetail-Timeline-CareFull`, `PersonTimeline-CareFull-Leader`.
- **Design system:** [ekklesiaio Design System](https://claude.ai/artifact/3cQCVY9F8FWnLpggLknxh9).
  No new tokens expected (see *Token changes*).

## Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| **Part 1, branch `feature/care-log`** | | |
| 1. Permissions, `CareIcon`, API types, client and server actions (care log) | ✅ | `3cb35f8` |
| 2. The care log form | ✅ | `131476a` |
| 3. Care log entries on the timeline | ✅ | `fe4c711` |
| 4. *Log care* from reports, the conversation panel and Prayer & follow-up | ✅ | `4c11708` |
| 5. *Coming up* on the dashboards | ✅ | `112044f` |
| 6. Design review fixes (Part 1) | ✅ (browser pass: see *Browser checks (Part 1)*) | `44498c4` |
| Review fixes (Part 1) | ✅ | `5960faf` |
| PR review fixes (#117) | ✅ | `6e0afcf` |
| Fix: *Record how it went* on the plan's day (`fix/care-log-record-today`) | ✅ | the commit "fix(care-log): record a plan on its own day" |
| **Part 1b, branch `feature/care-calendar`** (the care calendar; spec rules 3, 8, 11, 13, 47–58) | | |
| 1b.1 Audience change (`gains`), `GET /care-log` client, the participant warning | ✅ | `bd70e32` |
| 1b.2 The entry page `/care-log/{id}` and the links into it | ✅ | `9a7dd62` |
| 1b.3 Add to calendar (Google, Outlook, `.ics`) | ✅ | `b6b2368` |
| 1b.4 The Care calendar page and its sidebar item | ✅ | `183570d` |
| 1b.5 Design review fixes (Part 1b) | ✅ (browser pass: see *Browser checks (Part 1b)*) | `faa1f0a` |
| Review fixes (Part 1b) | ✅ | `8d0bda0` |
| Browser check fixes (Part 1b): entry page crash, 12-hour Spanish times | ✅ | `ea1fdc2` |
| PR review fixes (#119): group hint for leaders, name-list commas, toast chevron, delete pending, unused locale, empty group picker | ✅ (browser re-check below) | `71ba0b1` |
| Fix: no double period after "p. m." in the plan toast | ✅ | the commit "fix(care-log): one period after p. m. in the plan toast" |
| **Part 1c, branch `feature/care-log-notes`** (notes from those who took part; spec rules 3, 8, 56, 59–63) | | |
| 1c.1 Types, client and server actions (notes) | ✅ | `b9e428e` |
| 1c.2 Notes on the entry page (add, edit, delete) | ✅ | `678771f` |
| 1c.3 Notes on the timeline row and the calendar panel (clamp, *Show more*) | ✅ | `d3e411e` |
| 1c.4 Design review fixes (Part 1c) | ✅ (browser pass: see *Browser checks (Part 1c)*) | `5a878af` |
| Review fixes (Part 1c): focus after add/delete, field descriptions, `?note=add` dropped on open, copy | ✅ | the commit "fix(care-log): Part 1c review notes" |
| PR review fixes (#120): cancel focus after `?note=add`, only `note` dropped from the URL, field read-only while saving, panel heading id | ✅ | the commit "fix(care-log): #120 review notes" |
| **Part 1d, branch `feature/care-log-from-report`** (planned messages, care from the report editor; spec rules 6, 48, 64–72) | | |
| 0. Handoff (Part 1d section) | ✅ | the commit "docs(care): add the Part 1d handoff (care from the report editor)" |
| 1d.1 Planned messages | ✅ | `089de1c` |
| 1d.2 API types, client and server actions (queued entries, a report's entries) | ✅ | `30886cd` |
| 1d.3 *Log care* in the report editor | ✅ (also holds the editor's submit-side changes: care tile, `care_draft` handling, *Submit without it*) | `58e5729` |
| 1d.4 Submit, and *Care from this report* | ✅ (report page section, toast, *Add all*; not browser-checked) | `6bf6364` |
| Review fixes (Part 1d): refused-entry fallback, queue read errors and merge, 44 px targets, *Log care* without a linked member, parallel report reads, empty-section hint, droppable wording, Spanish tip | ✅ | the commit "fix(care-log): Part 1d review notes" |
| PR review fixes (#121): "Mensaje programado" in the plan toast, *See them* only when the section is on the page, a refused entry whose row left the roster goes to the footer, `isPlannableKind` on chips, reduced motion when scrolling to a refused chip | ✅ | the commit "fix(care-log): #121 review notes" |
| 1d.5 Design review fixes (Part 1d) | ✅ (browser pass, no fixes needed: see *Browser checks (Part 1d)*) | the commit "docs(care): Part 1d browser checks" |
| **Part 2, branch `feature/care`** (care; spec rules 3, 8, 9, 11, 13, 14–40, 47–72 where Part 2 touches them) | | |
| 0. Handoff (Part 2 brought up to date with the spec and the API) | ✅ | the commit "Update the care Part 2 handoff" |
| 7. API types (`api/care-cases-api/`), the care log types' Part 2 changes, client, server actions, `Care` error messages | ✅ | `a66016a` |
| 8. The Care page (tabs, filters, rows, *For prayer*, the *Calendar* tab) and the sidebar's *Care* item with its badge | ✅ | `ab1a1c5` |
| 9. A care's page (stream, owners, check-in, *Add update*, *Take it*, *Close*, *Reopen*) and "Care: {title}" on the calendar panel and the entry page | ✅ | `e5984f5` |
| 10. *Start care*, *Edit care*, *Add to care* and the care menu on every source | ✅ | `32a31f5` |
| 11. *Care needing attention* on the dashboards, *Care started* on the timeline, "Care: {title}" chips | ✅ | `ed2a627` |
| 12. Design review fixes (Part 2) | ✅ | `da54315` |
| Review fixes (Part 2): no audience for a care you can't open, cancelled entries in the stream, `canOpen: false` after writes, the status switch asks for a check-in, one banner (the board's `bannerKey`), board copy, entry moves for `careLog: all`, sources named in events, 4000-char closing note, *Start care* only on an attendance row with an observation, layout refresh, `people` 422, nits | ✅ | `15eb7da` |
| Second review fixes (Part 2): mark-read keeps the divider, no not-found flash after losing access, one refresh per write, *Start care* id checks | ✅ | `526d70b` |
| Second review fixes (Part 2): board copy names the kind, the item and the person | ✅ | the commit "Name the kind and the person in the care move copy" |
| PR review fixes (#123): the elder's entry care menu, `care: update` / `view` checks with a `careCaseId`, `unstable_rethrow` in actions, in-care entries edited off the care page, search and preview races, system author, *Take it* rule 43, `/care/0`, saving dialogs, calendar counts in parallel | ✅ | the commit "Address the #123 review notes" |
| Copilot review fixes (#123): no names in the calendar title of an in-care entry, entry moves wait for the preview, urgent reopen suggestion, put-back people capped and kept off the care page, tab filters kept, every person in the move note, the timeline row's owner fallback | ✅ | the commit "Address Copilot's #123 review notes" |

### Browser checks (Part 1)

Run on 2026-11-24 against the local stack (`main` API, this branch, the reseeded test DB) by the
`browser-verifier` agent, signed in as each account in turn. Care data: five seeded entries about
Óscar Altamirano Espinoza (GP - #4) and a visit to the guest Tatiana Ruiz Gaitán. No console errors
or failed requests in any run.

| Account | Check | Result |
| --- | --- | --- |
| admin (Ricardo) | Óscar's Timeline: *Care* chip, *Coming up · 1 planned*, past-due badge without a button (not his), *Elders only* lock line, month counts; Care chip hides reports, other chips and a picked group hide care rows; Recent activity | PASS |
| admin | Log care form: six kinds, planned/done fields, Where, Who told us, date limits, people search (2 letters), Others, visibility cards, "won't see this entry" warnings, empty-text error, Escape in a picker vs the form, focus return | PASS |
| admin | Plan a call (Nov 26), edit it; log a done visit (Nov 23), edit it with its date shown valid; toasts | PASS |
| admin | *Coming up* on the Report status page, under *Waiting for your reply* | PASS |
| admin | ⋯ *Log care* on attendance rows, prayer and praise sections, the conversation panel and Prayer & follow-up; From cards; focus back to ⋯ | PASS |
| admin | Spanish + dark at 390 (iframe) and 1020: labels, bottom sheet with 2 kind columns, dialog with 3, no sideways scroll | PASS |
| leader (Josué, GP - #4) | Óscar's Timeline: Care 6, no *Elders only* entry, leader footer; *Record how it went* on the Nov 21 plan he is *with* (rule 11) | PASS |
| leader (Josué) | His own Timeline: no care entries about himself (Care 0) | PASS |
| leader (Josué) | Plan with Freddy as participant: "Freddy Sequeira Reyes won't see this entry.", saved, *Edit* prefilled; dashboard *Coming up* lists his 3 plans | PASS |
| leader (Josué) | Spanish + dark at 390: "Registrar cuidado", "3 programadas", "Ves los registros de cuidado compartidos con los líderes de Óscar." | PASS |
| leader (Josué) | Tatiana's guest page (he leads no guest group): "Page not found" | PASS |
| other leader (Freddy, GP - #5) | Óscar's member page and Timeline: "Page not found"; no *Coming up* card although he is *with* Josué's plan (no access from being a participant) | PASS |
| other leader (Freddy) | A GP - #5 member's Timeline: *Log care* opens with them in About | PASS |

**Not checked in the browser:** the guest Timeline's care row as admin or elder (guest pages were off
until `GUEST_GROUPS_ENABLED` was set, then only a leader without guest groups was tried); English at
390 and 1024 (the window can't be resized; Spanish was checked in an iframe); the Follow-up section ⋯
(no report had follow-up items); a planned entry's Time field; the light theme; saving an *Elders
only* entry; the deacon's 409 `link` banner. A typed past date in a plan isn't flagged in the form
(the calendar disables it and the API answers 422 `date`). The dev server's Next.js workers crashed
once under low memory ("Jest worker encountered 2 child process exceptions"); a restart fixed it.

### Browser checks (Part 1b)

November 24, 2026, `browser-verifier`, local stack (API on `main` `def949d`), signed in as an admin
with a linked member; es and en, light and dark. Chrome wouldn't resize, so 1024 and ~454 px were
loaded in same-origin iframes of those widths (layout and the panel; not a real narrow window). Test
entries 1–9 were created through the UI and deleted at the end.

- **First run: FAIL.** `/care-log/{id}` crashed: the entry page (a server component) called
  `canAddToCalendar()` from a `"use client"` file. Moved to `lib/care-calendar-event.ts` (`ea1fdc2`).
  Spanish times also read "16:00" in the plan toast while month cells said "4 p. m.";
  `formatCareTime` now uses a 12-hour clock ("4:00 p. m.", the Part 1 timeline too).
- **Second run, PASS:** the participant warning ("Ruth Morales Sequeira verá este registro, incluido lo
  que escribas."; none for a member without an account; shown when newly added on edit); the plan toast
  (navy, *Agregar al calendario*, menu opens upward; the date-only form "Llamada programada para el jue
  26 nov."); the entry page in es and en (kind, badge, date and time, *About*, *Planned by* "(you)",
  *With*, *Where* "En línea", *Purpose*, "Elders and Lesbia’s leaders", "Logged Nov 24", *Edit* /
  *Delete* for the author, Copy link toast "Enlace copiado. Solo quienes pueden ver este registro
  pueden abrirlo.", breadcrumb to `/care/calendar`; cancelled: only *Copy link* and *Delete*); *Elders
  only* reads "Solo ancianos · y Ruth Morales Sequeira"; not found identical for `/care-log/abc`,
  `/999999` and a deleted id; *Add to calendar* on planned timeline rows, the entry page, the panel and
  as 44 × 44 icon buttons on *Próximamente*, absent on done and cancelled; the menu copy and preview
  lines (A: "Visita · Lesbia C."; *Elders only*: "Visita de cuidado", sin nombres); the Outlook and
  Google links (Outlook A 22:00Z–23:00Z = 4 PM Managua, 1 h; B 01:00Z–02:00Z next day with "En línea";
  all-day C and D date-only, end the next day, `allday=true`; details "Registro de cuidado en
  ekklesiaio" + `http://localhost:3001/care-log/{id}`; no purpose, participants or visibility in any
  URL); the calendar (month at 1440 and 1024, agenda at ~454; weeks start Monday in es, Sunday in en;
  Today / next and `?month=` survive a reload; *Todos* + group picker narrows and changes the hint;
  kind chips toggle and go in the URL; "+1 más" switches to the agenda; the day's **+** prefills the
  date with nobody in *About*; far empty month "Nada en diciembre"; legend; panel a dialog at 1024 and
  a bottom sheet at ~454; *Abrir página* 44 px; no sideways scroll at 1433, 1022 or 452); dark mode on
  the calendar and the entry page; no console errors.
- **Not checked:** the past-due banner and amber chip (the form can't make a past plan; seed one to
  check); *Why it was cancelled* and *Purpose* on a cancelled plan (the plan cancelled had no purpose
  and *No se hizo* asks no reason); Google's `dates` for timed plans (the tab list redacts it; Outlook's
  times for the same entries are right, and the builder is shared); a 30-minute call; the `.ics`
  download; the English plan toast and not-found text; the toast after the 12-hour fix (same formatter
  as the entry page, which showed "4:00 p. m."); the leader roles (named on an *Elders only* entry,
  not named, no `careLog: view`) and the leader's *All* hint, since there is no way to act as another
  user; *Record how it went* in the calendar panel.
- **Re-check after the #119 review (`71ba0b1`), PASS** but for one line: three-person name lists read
  "Lesbia Cruz Hernández, Moisés Lanzas Membreño y Ruth Morales Sequeira" (en: "…, and …") on the entry
  page, the calendar panel and the agenda, with no gap before commas; the toast's chevron is white at
  75% on navy and its close button 44 × 44; times read "4:00 p. m." / "4:00 PM"; a picked group shows
  "Cuidado sobre personas que hoy están en GP - #2."; `?filter=all&group=999999` renders the plain
  hint and "Todos los grupos", no error; deleting lands on `/care/calendar` within ~150 ms and the
  entry then answers not-found; no console errors. **FAIL:** the toast read "…a las 4:00 p. m.." (the
  time's own period plus the sentence's); fixed by collapsing the doubled period, not re-checked in the
  browser. Not checked: the "deleted" toast's text (not caught), the leader's hint.

### Browser checks (Part 1c)

November 25, 2026, `browser-verifier` in the user's Chrome, local stack on `feature/care-log-notes`
(after the review fixes, `8f9131b`), signed in as the admin linked to Ricardo Zeledón Pérez. Test
data: entry 12 in the dev DB, a done in-person meeting on Nov 20 about Óscar Altamirano Espinoza by
Ricardo, with Josué Cerda Guevara in *With* and a three-paragraph edited note by Josué (written
directly to the dev DB). **All PASS:**

1. Entry page: notes after *How it went*; Josué's note in full (no clamp), "JG", "Nov 20 · edited",
   no *Edit*/*Delete* on it; *Add your note* shown to the author.
2. Add form: textarea focused; hint, placeholder, who-sees line, "0 / 4000" counting; spaces only →
   "Write your note, up to 4,000 characters." with no request; *Cancel* returns focus to *Add your note*.
3. Add: "Note saved", note after Josué's as "Ricardo Zeledón Pérez (you)", *Add your note* gone,
   focus on the section heading.
4. Edit: "· edited", focus back on *Edit your note*.
5. Timeline (`/members/47/timeline`): "2 notes from those who took part", `aria-expanded="false"`,
   both notes, Josué's clamped with *Show more* / *Show less*, the short note without; folded again on
   reload. The profile's *Recent activity* shows no notes.
6. Calendar: the Nov 20 cell shows no notes; the panel shows both open, Josué's clamped; no *Add your
   note* once the viewer has one.
7. Delete: inline question, focus on *Keep it*; *Keep it* returns to *Delete*; *Delete note* → "Note
   deleted", *Add your note* back, focus on the heading.
8. Panel link `/care-log/12?note=add` opens the page with the form open and focused; the URL drops the
   param at once; cancel and reload don't reopen it.
9. Spanish, dark, 390 and 1024 (in same-origin iframes: the window wouldn't resize below its own
   width): every Spanish string seen matched ("Notas de quienes participaron", "Agregar tu nota",
   "Escribe tu nota, hasta 4000 caracteres.", "20 nov · editada", "1 nota de quienes participaron",
   "Mostrar más" / "Mostrar menos", …); entry page buttons 44 px, the timeline toggle 36 px (as drawn);
   no sideways scroll; *Show more* readable in dark.
10. No console errors (one extension warning), no failed requests.

Not checked: other roles (a participant leader, a leader who only sees the entry, a user without
`careLog: create`: no way to act as them without signing out); in Spanish, the delete question, the
toasts, "(tú)" and the plural toggle; real 390 / 1024 windows (iframes stood in); *Recent activity*
with this entry in it (the card didn't list the Nov 20 meeting, so "no toggle there" held trivially).

### Browser checks (Part 1d)

December 2, 2026, `browser-verifier` in the user's Chrome, local stack on
`feature/care-log-from-report` (after the review fixes, `7621035`), API on membership-management `main`
(`d94af71`, migration `9c4f1e7a3b60`), signed in as the admin linked to Lesbia Cruz Hernández.
Report-submitted emails and push were turned off locally for the submit and turned back on after.
Test data: dev DB draft report 143 (Primeros Pasos, Nov 22), now submitted, with care entries 11 (a
done call about Ana), 12 (a planned message about the guest Carolina, Dec 15) and 13 (a planned
meeting about Josué, Dec 18, 6:30 PM). **All PASS:**

1. One at a time: "Care log", "Log care for Ana" and the tip under the note.
2. The form from a row: dialog; From card "Attendance in this report · Primeros Pasos, Sun, Nov 22"
   as plain text; a planned *Message*; a done entry dated Nov 22 with "The meeting date. Change it if
   it happened another day."; the footer note; *Add to report*; the person step then shows the chip
   and "Saved when you submit".
3. List: "Note and care", *Log care* on each row; chips "Call · Sun, Nov 22" (solid), "Planned
   message · Tue, Dec 15", "Planned meeting · Fri, Dec 18, 6:30 PM" (dashed), 44 px.
4. A chip reopens the form with *Remove*; an edit saved; a throwaway entry removed at once with no
   confirm; the 3 chips and the edit survived a reload.
5. Submit dialog: tiles "11 / 11", "11", "0", "3 Care entries" in one row, "Your 3 care entries are
   saved with it."
6. After submit: "Report submitted · 3 care entries saved · See them"; *See them* scrolls to
   `#care-from-report` and rings it in gold.
7. "Care from this report" after *Attendance*: dashed icon tiles and *Planned* badges on the plans,
   titles linking to `/care-log/{id}`, "About …", "… · by Lesbia Cruz Hernández · from their row";
   *Add to calendar* on the two plans only (Google / Outlook / .ics); *Add all to calendar (.ics)*
   44 px, downloads `care-from-report-2026-11-22.ics`.
8. "Planned message" on `/care-log/12`, the guest's timeline *Coming up* and the care calendar agenda.
9. The empty hint "Log a call, a visit or a note from any row." on report 40.
10. Spanish and dark at 390 and 1024 (same-origin iframes; the window wouldn't resize): "Cuidado desde
    este reporte", "Mensaje programado" / "Reunión programada" with "Programada", "desde su fila",
    "Agregar todo al calendario (.ics)" 44 px, no sideways scroll; the toast "Reporte enviado · 3
    registros de cuidado guardados · Verlos" scrolls to the section; a submitted report's row *Log
    care* (row menu) opens the form as a bottom sheet at 390; `/care-log/12` and the agenda in Spanish.
11. No console errors; no failed requests seen (the network tool didn't capture the page's own
    requests, so this is weak).

Not checked: a co-leader on the same draft (no way to act as another user without signing out); the
draft editor, the form from a draft, the chips and the submit dialog in Spanish, dark or narrow (the
only draft was submitted in the English pass); the refused-submit flows (`care_draft`, *Submit without
it*: need a writer's link or scope removed); the `.ics` file's contents (checked by review:
`buildIcsCalendar`); real 390 / 1024 windows; whether the *Add to calendar* menu closes inside an
iframe (it closed with Escape in the full window); the draft-page redirect (no draft visible to the
admin was left).

### Decisions and deviations

- **Branch names:** `feature/care-log` (Part 1) and `feature/care` (Part 2). A hook blocks bare
  `care-log` / `care`; the headings below keep the short names.
- **The API on `main` wins over *The API* below** where they differ (exact shapes are in
  `membership-management`'s `CareLogEntrySchema`):
  - There is **no `item` source.** A report item or a Prayer & follow-up entry links as its report's
    `section` (`{kind: "section", reportId, section}`); an attendance row as `{kind: "attendance",
    reportId, memberId|guestId}`; a thread as `{kind: "conversation", conversationId}`.
  - Errors are `{detail, code}`: the staff app maps `code` (`kind_status`, `date`, `text`, `others`,
    `heard_from`, `meeting_mode`, `people`, `participants`, `reason`, `status`, `source`, `kind`,
    `visibility`, 409 `link` and `not_planned`, 403 `author`), never `detail`.
  - **`POST /care-log/audience`** (`{people, visibility, participants}` → `{participants: [{memberId,
    sees}]}`) is new: under *Who else took part* the form warns "{name} won't see this entry." for
    each participant with `sees: false` (decision: being "with" someone grants no access, rule 3).
    `null` shows nothing.
  - Timeline: plans after today are always listed whatever the range; a group filter returns no care
    log entries; a viewer without `careLog: all` never sees entries about their own member unless
    they wrote them (the API does that).
- **Files:** the care log's types and client are `api/care-log-api/` (like `conversations-api/`), not
  `members-api/`; its server actions are `app/(app)/_actions/care-log-actions.ts`.
- **Stage 2, the form** (`components/care/care-log-form.tsx`, opened through `LogCareButton`, which
  also does the toast, `router.refresh()` and the focus return):
  - One component, three modes: `new`, `edit` (your own entry, `PATCH`; kind limited to call /
    meeting / visit on a plan, no done/planned switch) and `complete`.
  - *Who else took part* lists church members from `GET /members/options` (names only, needs
    `members: search`, which leaders have), filtered in the browser; *About* uses `people-search`.
  - *It didn't happen* cancels at once, as drawn, with no confirm dialog (the toast says it).
  - No *Delete entry* control yet: the boards don't draw one. The action and client function exist
    (`deleteCareLogAction`); add the control once the design says where.
  - The people picker is inline under the chips (not a popover), so it works the same in the sheet.
  - Pending/stale handling: a `409 not_planned` shows as a banner ("Refresh the page").
- **Stage 3, the timeline:** `timeline-care-row.tsx` is the `careLog` row. The *Care* chip and the
  footer line show with `careLog: view`; *Log care* with `careLog: create`. *Coming up* is built
  from plans after today in the entries the board already has (soonest first); the API sends them
  whatever the range. Month headings count reports and care entries ("2 reports · 1 care entry").
  Rows also list the entry's other people ("Also about …", linked when `viewable`), which the board
  doesn't draw. *Record how it went* needs `pastDue && canComplete`, *Edit* needs `canEdit`; the
  Recent activity preview has neither button. The Care chip shows the API's `counts.careLog`.
- **Stage 4, the ⋯ care menu** (`components/care/care-menu.tsx`, one item, *Log care*):
  - **Per section, not per item.** The API has no item source, so a report item links as its
    report's `section`; the menu sits on each section of Report detail's shared card and on each
    Prayer & follow-up entry (one per group and section), prefilled with the people tagged in that
    section's items (up to 10), instead of on every single item.
  - Attendance rows and the conversation panel's header use the thread (`conversation` source) when
    one exists, else the attendance row (`attendance`) or the section (`section`).
  - Shown when the viewer is in the conversations' audience (Report detail: `canSeeConversations`;
    Prayer & follow-up: the entry has a thread link) and has `careLog: create`. Without a linked
    member the API answers 409 `link` and the form shows its banner.
  - The ⋯ trigger gets the focus back after the form closes; the form is `LogCareDialog`, shared
    with `LogCareButton`.
- **Stage 5, Coming up** (`app/(app)/_components/coming-up-card.tsx`, a server component after
  *Waiting for your reply* on the leader dashboard and the elder Report status page): it reads
  `GET /care-log/coming-up` (only the caller's own plans) and renders nothing when `careLog: view`
  is missing, the read fails or both lists are empty. Past-due rows carry the amber tile, the
  *How did it go?* badge and *Record how it went* (when `canComplete`); upcoming rows show the
  person, the kind (a meeting says in person or online), date, time, who is with them and the
  purpose. Rows with several people list them all, linked when `viewable`.
- **Review fixes (commit after `44498c4`):**
  1. Editing a past-due plan: the date picker's minimum is the plan's own date (else today), so an
     unchanged past date isn't shown as invalid.
  2. Editing a done entry sends its existing `occurredAtTime` instead of `null`, so a completed
     plan keeps its time.
  3. *Log care* is hidden on an inactive member's or guest's timeline. `taggedPeople` prefills only
     `viewable` people (a tag doesn't say whether someone is still active, so the API's 422 `people`
     remains the backstop). `errors.people` and `errors.notFound` now tell the user to remove
     someone in *About* / refresh and try again (en and es).
  4. `errors.date` covers both cases (done in the future, plan in the past).
  5. Nits: the people-search sequence is bumped when the query drops below 2 characters; a failed
     participant-list load isn't cached (reopening asks again); the "won't see" warnings clear
     as soon as people, visibility or participants change; if *Record how it went* makes its button
     disappear after the refresh, focus goes to the card heading (`returnFocusId`, `#timeline-title`
     or `#coming-up`); `CareLog.stale` and `CareLog.dashLoadFailed` are removed; lists use
     `Intl.ListFormat` (`lib/format-list.ts`, links kept per name) instead of `", "`, and
     `metaByWith` / `metaPlannedByWith` replace the glued "by X" + "with Y" strings; the dashboard's
     *Record how it went* also needs `careLog: create`.
  - Left as is: "A report note you don't have access to" (rule 36); conversation sources link to
    the report, not the thread, because the API's source has no thread anchor. A possible
    follow-up if the API adds one.
- **PR review fixes (#117):**
  1. With the *Care* chip selected, the summary and the phone sheet's button count care entries
     ("2 care entries · range", "Show 2 care entries"; `summaryCare`, `showCare`); the other chips
     keep the report wording.
  2. The audience check isn't called while *About* is empty (it answers 422); the warnings clear.
  3. Editing sends only the fields that changed (`changedFields`): people and participants as sets,
     the time compared as "HH:MM", a kind change sends meeting mode and who-told-us with it. An
     edit with no changes closes without a request, so editing the text of an entry about someone
     who has since become inactive no longer sends that person.
  4. *Record how it went*'s "Seen by …" line has a plural variant (`seenByLeadersMany`) for entries
     with other than one person.
  5. The focus fallback runs only after a save (`LogCareDialog` `onSaved`), and only if focus is on
     nothing or on `body`.
  6. `isComingUp`'s comment now says what the code does (plans dated after today).
  - Build note: `.next/dev/types/routes.d.ts` and `validator.ts` were truncated by a concurrent
    write (ignored files); deleting them let `tsc` and `build` regenerate them.
- **Fix after merge: recording a plan on its own day** (user's decision, Nov 24 2026; spec rule 6).
  The API now marks a plan past due once its time passes in church time (the day after its date when
  it has none). *Record how it went* shows on the timeline row and in *Coming up* when
  `canRecordNow` (`lib/care-log-format.ts`): a plan the caller may complete that is past due **or**
  dated today, so a 3 PM call can be recorded right after it. The amber badge still follows `pastDue`.
- **Type check workaround:** `getTranslations("CareLog.errors")` makes `tsc` report "union type too
  complex" with this many keys; the action uses `getTranslations("CareLog")` and `errors.${code}`.

## Token changes

None expected. Map the boards' colors to existing tokens:

| Board color | Use |
| --- | --- |
| Overdue / *Urgent* (red tint) | `danger-soft` / `danger-soft-foreground` |
| Due today / *Needs an owner* / planned (amber tint) | `warning-soft` / `warning-soft-foreground` |
| Open status, person chips, entry tiles | the existing accent soft tint used by tag chips |
| Closed status | `success-soft` / `success-soft-foreground` |
| Prayer summary card (warm paper tint) | an existing soft surface; if none reads right, raise it in review before adding a token |

New Tailwind utilities: none.

## The API

All hand-written types in `api/members-api/` (no generator), mirroring the API handoff's schemas.

**Part 1** (`careLog` permission): `GET /care-log/people-search?q=`, `POST /care-log`,
`GET|PATCH|DELETE /care-log/{id}`, `POST /care-log/{id}/complete`, `POST /care-log/{id}/cancel`,
`GET /care-log/coming-up`; timeline entries of kind `careLog` and `counts.careLog`.

**Part 2** (`care` permission; the shapes are in `membership-management/docs/CARE-API-HANDOFF.md`,
"For the other repos" and "Part 2 decisions" 1–28, which win over this file; the spec's sketch
differs in the names below): `GET /care-cases?tab=attention|open|unread|closed&mine=&urgent=&groupId=&page=&pageSize=`
(there is **no** `tab=prayer` and no `group`), `GET /care-cases/counts`,
`GET /care-cases/prayer-summaries`, `POST /care-cases`, `GET|PATCH /care-cases/{id}`,
`POST /care-cases/{id}/status|take|owners|read|links`, `DELETE /care-cases/{id}/owners/{memberId}` and
`…/links/{linkId}`, `GET /care-cases/move-preview?entryId=&careCaseId=` (or `&visibility=` when the
care doesn't exist yet; **not** under `{id}`), `GET /care-cases/linked?reportIds=`,
`GET /care-cases/owner-options?q=`; timeline items of kind `care` and `counts.care`; `careCase`
(`{id, title, status}` or null) on every care log entry; `POST /care-log` accepts `careCaseId` and a
manager's `nextCheckInOn` and answers `CareLogCreated` (the entry plus `nextCheckInOn`,
`checkInMoved`); `POST /care-log/audience` accepts `careCaseId`. A care's visibility is
`private | peoplesLeaders | allLeaders`, an entry's is `leaders | private | null` (null inside a
care), event kinds are camelCase. Types are hand-written in **`api/care-cases-api/`**
(`types.ts`, `client.ts`), like `api/care-log-api/`, not in `members-api/`.

**Errors** (status + `code` → message key; **always the `code`**, never a phrase of `detail`):

| Status · code | When | Key |
| --- | --- | --- |
| 409 `link` | no linked member | `CareLog.errors.link` |
| 422 `kind_status`, `date`, `text`, `people` | form validation | `CareLog.errors.*` |
| 403 `author` | edit, delete, complete or cancel someone else's entry; moving an entry that isn't yours | `CareLog.errors.author` |
| 422 `visibility` | *Start care* without choosing who can see it; `visibility` on an entry inside a care | `Care.errors.visibility` |
| 422 `check_in` | check-in missing or in the past; a date on a closed care | `Care.errors.checkIn` |
| 422 `closing_note` | closing without a note | `Care.errors.closingNote` |
| 403 `owner` | a manager-only action by someone else (also a non-manager's `nextCheckInOn`) | `Care.errors.owner` |
| 403 `care_update` | no `care: update` | `Care.errors.careUpdate` |
| 409 `has_owner` | *Take it* after someone else took it | `Care.errors.hasOwner` (then refresh) |
| 409 `already_owner`, `already_linked`, `closed`, `in_care` | the state moved on | `Care.errors.*` (then refresh) |
| 422 `owner` | an owner without `care: view`, or one of the care's own people (rule 43) | `Care.errors.ownerPermission` |
| 422 `people`, `title`, `description`, `others`, `prayer_summary`, `urgent`, `status`, `source`, `care_case` | form validation | `Care.errors.*` |
| 503 `owners_unavailable` | the owner picker or adding an owner can't be checked | `Care.errors.ownersUnavailable` |
| 404 | anything outside what you can open | the page's `notFound()` |

---

# Part 1 (branch `care-log`)

## Stage 1: permissions, `CareIcon`, API types, client and server actions

- `lib/auth/permissions.ts`: add `careLog: "all" | "view" | "create"` and (for stage 7)
  `care: "all" | "view" | "create" | "update"` to the unions.
- `CareIcon` in `components/icons.tsx`: the **filled** open-hands path from the `Sidebar` board's
  Care item (24×24 viewBox, `fill="currentColor"`, `fill-rule="evenodd"`, no stroke). Copy the path
  from the board; don't redraw it. It's filled while the other icons are outlined: that's
  intended.
- Types, client functions and server actions for the Part 1 routes. Server actions check
  `careLog: create` before calling the API, as every action does.

## Stage 2: the care log form

**Files:** `components/care/care-log-form.tsx` (dialog on `md` and up, bottom sheet below), its
server actions. Boards: `CareLogForm` and the `CareLog-*` variants.

- **What was it?** six choice buttons (Call, Messages, Meeting, Visit, Someone told us, Note), two
  columns on phones, three above. **Did it happen, or is it planned?** only for call, meeting and
  visit (a segmented control). **Where** (in person / online) only for meetings. **Who told us?**
  only for *Someone told us*.
- **Date** (and optional **Time** when planned). Done: never in the future. Planned: today or later.
- **About:** person chips with a remove button, *Add someone* (the `people-search` endpoint), and
  *+ Someone who isn't in the system* opening a short **Others involved** field.
- **Who else took part** (optional): member chips.
- **Text** label by state: *What happened?*, *What is it for?* (optional, planned), *What did they
  tell us?*, *Note*, *How did it go?* (complete). Hint: *Write only what's needed to care well.*
  Counter `n / 4000`.
- **From** card when opened from a source (rule 12).
- **Who can see it:** *Elders and {name}'s leaders* (default) or *Elders only* (lock icon), as radio
  cards with their descriptions.
- **Record how it went** (`variant=complete`): the plan's summary box, *When did it happen?*, *How
  did it go?* (required), a read-only "Seen by…" line, and *It didn't happen* (cancel) on the left
  of the footer.
- After saving: close, toast, refresh the page's data; focus returns to the button that opened it.
- Errors under the fields they belong to; `link` as a banner in the form.

## Stage 3: care log entries on the timeline

**Files:** `components/report-timeline/*` (the timeline card, month, row), the Timeline tab pages for
members and guests. Boards: `PersonTimeline-Care*`, `MemberDetail-Timeline-Care`,
`MemberDetail-Activity-Care`.

- A new row component for `kind: "careLog"` (the API already skips nothing; staff-app skipped unknown
  kinds until now): date column with the time or *Care log*; tile by kind (amber when planned,
  neutral for *Someone told us*); title; badge *Planned* or *Record how it went* (amber, past due);
  meta (by, with, mode, also); text; the lock line (*Elders and her leaders* / *Elders only*); the
  source link; *Record how it went* (author or participant, past due) and *Edit* (author).
- **Coming up** heading above the months for planned entries still ahead, counted "N planned".
- Month headings count reports and care entries; the summary line still counts reports only.
- A **Care** chip after *Follow-up*, counting `counts.careLog` (Part 2 adds `counts.care`). Other
  chips hide care rows; care rows show only with *All groups*.
- **Log care** button (primary, plus icon) in the Timeline card header, for `careLog: create`.
- *Recent activity* (Profile tab) shows the 3 newest entries of any kind, coming-up ones first.

## Stage 4: *Log care* from reports, the conversation panel and Prayer & follow-up

Board: `CareMenu` (Part 1 shows only its first item).
- A ⋯ menu on each attendance row of Report detail with **Log care**, and the same item in the
  conversation panel's header and on each Prayer & follow-up entry and report item. It opens the
  form with **From** filled (attendance row, item or thread) and the people prefilled.
- Only for callers who can see that source and have `careLog: create`.

## Stage 5: *Coming up* on the dashboards

Boards: `LeaderDashboard-Care`, `LeaderDashboard-Elder-Care`, `LeaderDashboard-Care-Phone-Dark-ES`.
- Under *Waiting for your reply* on the leader dashboard and the elder Report status page: title
  *Coming up* with a neutral count, one line of explanation, then past-due rows (amber tile, *How did
  it go?* badge, *Record how it went* button) and upcoming rows (person link, what, date, time, with).
  No "see all" link. Hidden when both lists are empty.

## Stage 6: design review fixes (Part 1)

Run the checklist below against the Part 1 boards; record findings here.

**Code-side review (done, stage 6).** The browser part (light/dark, 1440 / 1024 / 390, es, focus
with a keyboard) is still to do against the boards.

- No literals: `git diff main` has no `#hex`, `rgb(` or `dark:` in the changed files except the
  `CareIcon` path; colors are the existing tokens (`warning-soft`, `accent-soft`, `danger-soft`,
  `default`, `surface-secondary`, `border`, `field-border`, `text-eyebrow`, `text-subtle`). Gold is
  only the underline of *Edit* / the others link (`decoration-gold-500`), never text.
  No new tokens, no new Tailwind utilities.
- `react/jsx-no-literals` is clean; `pnpm lint` has no errors (the one warning in `member-form.tsx`
  is older than this branch). `en.json` and `es.json` have the same keys (`messages/parity.ts`
  passes through `tsc`); `CareLog` is in `CLIENT_NAMESPACES`.
- Status is a dot and a word (`StatusBadge`) for *Planned* and *Record how it went*.
- Focus: `LogCareButton` and `CareMenu` refocus their trigger when the form closes; the picker
  inside the form returns focus to its *Add* button; Escape in a picker closes the picker only.
- `CareIcon` is added and used nowhere yet: Part 1 only draws the kind glyphs (phone, bubbles,
  people, home, speech, pencil). It appears with the Care item, *Start care* and the linked-care
  chips in Part 2. The prayer heart is untouched.
- Nothing about a care you can't open: no care routes are used in Part 1.
- Known gaps for the browser pass or a follow-up: no *Delete entry* control (not drawn); the report
  *item*-level menu is per section (see stage 4); *It didn't happen* has no confirm; the seeded
  entries are by made-up users, so *Edit* and *Record how it went* only show on entries you create
  (and *Record how it went* only for plans you author or take part in).

---

# Part 1b (branch `feature/care-calendar`)

Spec: `../docs/specs/care.md` rules 3, 8, 11, 13 and 47–58 (Part 1b). API:
`membership-management/docs/CARE-API-HANDOFF.md` "Part 1b" (PR #82, `feature/care-calendar`; the
contract is fixed). auth-server has nothing to do. Boards (page **Care**, two rows at the bottom):
`CareCalendar` + `CareCalendar-Month`, `-Agenda-Leader`, `-All-Group`, `-Empty`, `-Entry`,
`-Phone-Dark-ES`, `-Phone-Entry-Dark-ES`; `CareCalendarEntry` (the panel); `AddToCalendarMenu`;
`AddToCalendar`; `Sidebar-CareCalendar`; `CareLogEntry` + `-Planned`, `-Leader-With`, `-PastDue`,
`-Cancelled`, `-NotFound`, `-Phone-Dark-ES`.

**The API** (hand-written, `api/care-log-api/`):

- `POST /care-log/audience` now answers `{ gains: [{ memberId, name }] | null }`; the old
  `participants: [{ memberId, sees }]` is gone. `null` = it couldn't ask: no warning. `[]` = nobody
  gains.
- `GET /care-log?from=&to=&mine=&groupId=&kind=` (`careLog: view`): a bare `CareLogEntry[]` ordered by
  date, time (all-day first), id. `from`/`to` inclusive church dates, at most 62 days apart (else 422
  `range`); an unknown or out-of-reach `groupId` is 404; cancelled and deleted entries are never
  returned. `kind` repeats.
- `CareLogEntry` is unchanged. Participants now receive the entries they are named on (private ones
  too) and `canComplete` is true for them on plans; `canEdit` stays author-only. `GET /care-log/{id}`
  is 404 for missing, deleted and hidden alike, 403 without `careLog: view`.

**Stages** (one commit each, on `feature/care-calendar`):

- **1b.1** Types and client for the audience change and `GET /care-log`; the warning "{name} will see
  this entry, including what you write." (rule 3), also when adding someone to an existing entry.
- **1b.2** `/care-log/{id}` (rules 56–58): kind tile, title, badge, date and time; *About*, *Planned
  by* / *By*, *With*, *Where*, *Purpose* / *How it went*, *Why it was cancelled*, who can see it, the
  source link, when it was logged; *Copy link* (and its toast), *Add to calendar* (1b.3), *Record how
  it went* (also as a banner when past due), *Edit* and *Delete* for the author; breadcrumb to the
  care calendar; the not-found page for every 404; signed-out goes to sign-in and back (the shell's
  existing `?next=`). Linked from the timeline row's title and *Coming up* rows.
- **1b.3** *Add to calendar* (rules 47–49): pure builders in `lib/care-calendar-event.ts` (Google and
  Outlook links, the `.ics` text), a menu (`components/care/add-to-calendar.tsx`) on the timeline row
  (button next to *Edit*), the *Coming up* row (44 px icon button), the entry page, the calendar panel
  and the toast after saving a plan.
- **1b.4** `/care/calendar` and the sidebar item *Care calendar* (rules 50–55): month (default from
  `md`) and agenda (default on phones), *Today* / previous / next, `?view=&month=&filter=&group=&kind=`,
  *Mine* / *All*, group picker, kind chips, "+N more" after 2, week starts Sunday (en) / Monday (es),
  the entry panel, *Log care* with the picked day and nobody in *About*, the **+** on a day, the empty
  state.
- **1b.5** Design review against the boards (code side), fixes, this log.

**Copy** (`CareLog` namespace unless noted; the boards hold the rest):

| Key | English | Español |
| --- | --- | --- |
| `gainsSee` | {name} will see this entry, including what you write. | {name} verá este registro, incluido lo que escribas. |
| `entry.copyLink` | Copy link | Copiar enlace |
| `entry.linkCopied` | Link copied. Only people who can see this entry can open it. | Enlace copiado. Solo quienes pueden ver este registro pueden abrirlo. |
| `entry.notFoundTitle` | We couldn’t find this entry | No encontramos este registro |
| `entry.notFoundBody` | It may have been deleted, or it isn’t shared with you. | Puede que lo hayan eliminado o que no esté compartido contigo. |
| `calendar.add` | Add to calendar | Agregar al calendario |
| `calendar.copyNote` | This adds a copy. If the plan changes, update your calendar too. | Esto agrega una copia. Si el plan cambia, actualiza también tu calendario. |
| `Nav.careCalendar` | Care calendar | Calendario de cuidado |

## Decisions and deviations (Part 1b)

- *(Part 1b)* **Files:** `lib/care-calendar-event.ts` (the pure event builders), `lib/care-calendar.ts`
  (URL state and the month grid, pure), `components/care/add-to-calendar.tsx`,
  `plan-saved-toast.tsx`, `care-calendar.tsx`, `care-calendar-panel.tsx`, `use-entry-meta.ts`;
  pages `app/(app)/care-log/[id]/` (with its own `not-found.tsx`) and `app/(app)/care/calendar/`.
  The church time zone reaches client code through `UserProvider` (`useChurchTimeZone`).
  No test runner exists, so the builders are pure functions of their arguments (checked by hand
  with `node --experimental-strip-types`).
- *(Part 1b)* **The warning (1b.1)** reads `gains`. On an existing entry it skips participants who
  are already on it, so only someone newly named is warned.
- *(Part 1b)* **The entry page (1b.2):**
  - *Who can see it* for an *Elders only* entry lists **every** participant ("Elders only · and
    {names}"). The API doesn't say which participants are elders, so the rule 8 wording "names that
    aren't elders" can't be applied; an elder named in *With* shows too.
  - A leaders entry reads "Elders and {first name}'s leaders" for one person (the timeline's wording,
    not the board's pronoun) and "Elders and their leaders" for several.
  - The log line is "Logged {date}" for every status (the API has no cancelled or completed date), plus
    "Edited {date}" when edited. *Edit* is hidden on a cancelled entry, as on the timeline.
  - *Record how it went* is a banner when past due (as drawn) and a header button on the plan's own day
    (`canRecordNow`, rule 6); both need `careLog: create`.
  - No `careLog: view`, a non-numeric id and every 404 render the same segment `not-found.tsx` (rule
    57). *Delete* asks for a confirmation (not drawn) and returns to the care calendar.
  - Breadcrumb: Dashboard › Care calendar › {title} (the shell's breadcrumb always starts at the
    dashboard; the board starts at Care calendar).
- *(Part 1b)* **Add to calendar (1b.3):**
  - Times are UTC instants (`…Z`) of the plan's wall clock in `CHURCH_TIMEZONE`, so the `.ics` needs no
    `VTIMEZONE` and the links carry no zone; calendars show the same moment in the viewer's zone.
  - "First name plus initial": the first word and the initial of the word after it ("Óscar Altamirano
    Espinoza" → "Óscar A."). A private entry gets "Care call", "Care meeting" or "Care visit".
  - The menu is a HeroUI `Dropdown` with the two notes under the items; the links open with
    `window.open(…, "_blank", "noopener,noreferrer")`. The toast after saving a **new** plan is
    `PlanSavedToast` (its own event, mounted in the `(app)` layout), navy, stays until closed; editing
    a plan or recording an entry shows the usual toast.
  - Offered on every planned entry the viewer can see, on the timeline row (full timeline, not Recent
    activity), *Coming up* rows (past due too), the entry page and the calendar panel.
- *(Part 1b)* **The calendar (1b.4):**
  - The page reads the month with one `GET /care-log` (first to last day of the month, at most 31 days),
    so the days around the month show empty, as drawn. Kind chips are in the URL too
    (`?kind=call&kind=visit`).
  - The group picker lists the open groups from `GET /small-groups` for `careLog: all` and the viewer's
    `leads` otherwise; a `group` in the URL that isn't in that list is ignored (and a 404 from the API
    falls back to no group), so a stale link never errors.
  - Month is the default from `md` (`hidden md:block` / `md:hidden` pick the view before the width is
    known, so there is no flash) and agenda below it, unless `?view=` says otherwise.
  - The **+** on a day shows on hover and keyboard focus (always on today) and not below `md`, where
    the agenda is the default; *Log care* in the header has no date. A day after today starts the form
    as a plan (`initialDate`).
  - Sidebar: *Care calendar* sits after *Conversations*, uses Heroicons' outline `CalendarDaysIcon`
    (the board's path), no badge. Part 2 puts *Care* above it and keeps it (rule 55).
  - Not done: "Care: {title}" (Part 2) and notes (Part 1c).
- *(Part 1b)* **The API is on `main`** (membership-management #82, `def949d`): `gains`, `GET /care-log`
  and a participant's access. Deploy staff-app's Part 1b with it or right after: the old app reads
  `audience.participants`, so its warning stays hidden until this ships.
- *(Part 1b)* **Review fixes** (spec reviewer): a cancelled plan's text is labelled *Purpose*, not *How
  it went*; the leader's *All* hint no longer says *Elders only* entries are hidden (since rules 3 and 8
  changed, a leader sees the ones they wrote or are named on; the board's line is out of date too); the
  not-found page's crumbs no longer share a key; a `?month=` before 1900 falls back to this month; the
  month grid has `role="grid"`; the plan toast's close and the panel's *Open page* are 44 px; the group
  picker shows no group when the API refused it. Accepted as they are: "Elders only · and {every
  participant}" (the API doesn't say who is an elder; a flag on participants would let it list only
  the others, a possible API follow-up) and *Edit* hidden on cancelled entries (as on the timeline,
  though the board draws it there).

---

# Part 1c (branch `feature/care-log-notes`)

Spec: `../docs/specs/care.md` rules 3, 8, 56 and 59–63 (Part 1c). API: membership-management #83
(on `main`; the contract is fixed). auth-server has nothing to do. Boards (page **Care**, row
*Part 1c · Notes from those who took part*): `PersonTimeline-CareNotes`, `-Open-Leader`,
`-Expanded`, `-Phone-Dark-ES`; `CareLogEntry-Notes`, `-Note-Add`, `-Note-Edit-Leader`,
`-Note-Delete-Leader`, `-Notes-Phone-Dark-ES`; `CareCalendar-Entry-Notes`, `-Notes-Expanded`.

**The API** (hand-written, `api/care-log-api/`):

- `CareLogEntry` (everywhere an entry comes: `GET /care-log/{id}`, `GET /care-log`,
  `GET /care-log/coming-up`, the timeline's `careLog` item) gains `notes` (oldest first; `[]` when none
  or not done) and `canAddNote`. A note is `{ id, author: { memberId, name }, text, createdAt,
  editedAt, canEdit }`; `editedAt` non-null reads "edited", `canEdit` is true only for the writer.
- `POST /care-log/{id}/notes` `{ text }` (201, the whole entry), `PATCH …/notes/{noteId}` `{ text }`
  (200, the whole entry), `DELETE …/notes/{noteId}` (204). All need `careLog: create`; text is
  trimmed, 1–4000.
- Errors: 403 `not_participant` / `not_note_writer`, 409 `note_exists` / `link`, 422 `not_done` /
  `no_participants` / `text`, plain 404 (entry not visible or deleted, note missing).

**Stages** (one commit each, on `feature/care-log-notes`):

- **1c.1** Types (`CareLogNote`, `notes`, `canAddNote`, the new error codes), client functions and
  server actions (add, update, delete), and the `CareLog.errors.*` messages for the new codes.
- **1c.2** The entry page: *Notes from those who took part* under the summary (each note: initials,
  writer with "(you)", date, "edited", full text); *Add your note* (form with the "Everyone who can
  see this entry sees your note." hint and a 0 / 4000 counter); *Edit* and *Delete* on your own, the
  delete confirmed inline. `?note=add` opens the page with the add form open (for the calendar panel).
- **1c.3** The timeline row ("N notes from those who took part", collapsed, opens in place; not in
  *Recent activity*) and the calendar panel (open, *Add your note* linking to `?note=add`); both
  clamp a note to 4 lines with *Show more* / *Show less*. Month cells show nothing. Nothing in
  *Coming up*, no badge (rule 63).
- **1c.4** Design review against the boards (code side), fixes, this log.

**Copy** (`CareLog.notes.*`, except where marked; the boards hold the English and Spanish of the first
block, the rest is written in this handoff's style):

| Key | English | Español |
| --- | --- | --- |
| `notes.head` | Notes from those who took part | Notas de quienes participaron |
| `notes.toggle` | {count, plural, one {# note from those who took part} other {# notes from those who took part}} | {count, plural, one {# nota de quienes participaron} other {# notas de quienes participaron}} |
| `notes.add` | Add your note | Agregar tu nota |
| `notes.yourNote` | Your note | Tu nota |
| `notes.addHint` | What you saw or heard, in your own words. How it went above stays the summary. | Lo que viste o escuchaste, con tus palabras. Cómo fue, arriba, sigue siendo el resumen. |
| `notes.placeholder` | Add what you’d like the others to know | Agrega lo que quieres que los demás sepan |
| `notes.whoSees` | Everyone who can see this entry sees your note. | Todos los que pueden ver este registro ven tu nota. |
| `notes.counter` | {count} / 4000 | {count} / 4000 |
| `notes.save` | Save note | Guardar nota |
| `notes.editAria` | Edit your note | Editar tu nota |
| `notes.deleteAria` | Delete your note | Eliminar tu nota |
| `notes.deleteAsk` | Delete your note? It can’t be brought back. | ¿Eliminar tu nota? No se puede recuperar. |
| `notes.deleteConfirm` | Delete note | Eliminar nota |
| `notes.keep` | Keep it | Conservarla |
| `notes.edited` | {date} · edited | {date} · editada |
| `notes.showMore` | Show more | Mostrar más |
| `notes.showLess` | Show less | Mostrar menos |
| `notes.textError` | Write your note, up to 4,000 characters. | Escribe tu nota, hasta 4000 caracteres. |
| `notes.saved` | Note saved | Nota guardada |
| `notes.deleted` | Note deleted | Nota eliminada |
| `errors.not_participant` | Only the author and the people who took part can add a note. | Solo quien escribió el registro y quienes participaron pueden agregar una nota. |
| `errors.not_note_writer` | Only whoever wrote this note can change it. | Solo quien escribió esta nota puede cambiarla. |
| `errors.note_exists` | You already have a note on this entry. Refresh the page. | Ya tienes una nota en este registro. Actualiza la página. |
| `errors.not_done` | Notes can only be added once the entry is done. | Las notas se pueden agregar cuando el registro ya se realizó. |
| `errors.no_participants` | Notes are for entries that other people took part in. | Las notas son para registros en los que participaron otras personas. |
| `errors.noteGone` | This note or entry isn’t available any more. Refresh the page. | Esta nota o este registro ya no está disponible. Actualiza la página. |

The writer reads "{name} (you)" / "{name} (tú)" with the existing `CareLog.entry.you`.

## Decisions and deviations (Part 1c)

- *(Part 1c)* **Files:** `components/care/care-notes.tsx` (the shared pieces: `useNoteLabels`,
  `ClampedNoteText`, `TimelineNotes`, `PanelNotes`), `components/care/entry-notes.tsx` (the entry
  page's section with the add / edit / delete forms), `churchDateIn` in `lib/care-log-format.ts`
  (`lib/church-time.ts` is server-only). `viewerMemberId` is passed down from the member and guest
  Timeline pages (`getMe()`) through `TimelineCard` → `TimelineBoard` → `ReportTimeline` →
  `TimelineCareRow`, and from the calendar page to the panel (already there).
- *(Part 1c)* **All the copy went in with 1c.1** (`CareLog.notes.*` and the new `CareLog.errors.*`)
  so later stages only use it. A plain 404 on a note call reads `errors.noteGone`, not the entry
  form's "Someone in About…" (the actions' `runNote`).
- *(Part 1c)* **Opening the entry page with the form open:** `/care-log/{id}?note=add`. The page reads
  it (`searchParams`) and `EntryNotes` starts with the add form open when `canAddNote` is true;
  otherwise it is ignored. *(Review)* The param is dropped from the URL as soon as the page opens
  (`history.replaceState`), so neither a reload nor a refresh after saving or cancelling reopens it.
- *(Part 1c)* **The section shows when there are notes or `canAddNote`.** The boards only draw it with
  notes; with none yet and `canAddNote`, it shows the heading and *Add your note* (the first note).
  Under the summary, after the *How it went* block, as the boards draw it.
- *(Part 1c)* **The clamp is measured, not guessed.** The boards fold a note longer than 280
  characters; here the text gets `line-clamp-4` and *Show more* appears only when the text is really
  cut off (a `ResizeObserver` measures while it is folded). The entry page never clamps.
- *(Part 1c)* **Dates:** a note's date is the church date of `createdAt` ("Oct 12", "12 oct"),
  followed by " · edited" / " · editada" when `editedAt` is set (the board's wording).
- *(Part 1c)* **Forms:** one form open at a time on the page. Saving needs text after trimming (else
  `notes.textError`, also for the API's 422 `text`); the hint "Everyone who can see this entry sees
  your note." and the counter sit under the field; *Add your note* also shows the board's one-line
  *What you saw or heard…* above it. *(Review)* The hint above the field is linked with
  `aria-describedby` and "Everyone who can see this entry…" is the field's `Description`, so a screen
  reader hears both. After an edit or a cancel focus returns to the button that opened the form; after
  adding or deleting a note (whose button the refresh takes away) it goes to the section heading
  (`tabIndex={-1}`). *Delete* confirms inline, focus on *Keep it*.
- *(Part 1c)* **Typing quirk:** `failure()` in the actions picks the message with two smaller key
  unions (`isNoteCode`); one template key over all failure codes made tsc ask for ICU arguments no
  message has. `messages/en.d.json.ts` was regenerated with next-intl's own generator
  (`createMessagesDeclaration`), since `pnpm build` could not run in the agent's sandbox (see the
  build note below).
- *(Part 1c)* **Design review (1c.4), code side:** compared with the boards: rail and 4-line clamp on
  the timeline and the panel (name 13.5 px semibold, date 12.5 px subtle, text 14.5 px); cards with
  an initials circle on the page (32 px, 15.5 px text, secondary surface); inline delete question on
  the danger-soft surface; 44 px buttons; the toggle pill at 36 px. One fix: a form's `id` sits on its
  wrapper and focus goes to the textarea inside it (HeroUI's `TextArea` may replace its own `id`).
  Month cells, *Coming up* and the dashboards show no notes and no badge (rule 63).
- *(Part 1c)* **`pnpm build` did not run in the agent's sandbox** (SWC native binding: "DACL grants
  replacement rights", `ERR_SWC_NATIVE_CACHE`), so the production build is not verified and
  `en.d.json.ts` came from next-intl's generator. *(Review)* `pnpm build` then ran in the user's own
  terminal and passed; the sandbox is what blocks SWC, not the code.
- *(Part 1c, #120 review)* Opened by `?note=add`, *Cancel* returns focus to *Add your note*; only the
  `note` parameter leaves the URL (others and the hash stay); the field is read-only while a save
  runs, so nothing typed then is lost; the panel's notes heading takes a `useId()` id. Declined:
  gating *Add your note* on `careLog: create` in the app as well, since the API's `canAddNote`
  already requires it (membership-management `can_add_note`, `can_write`).
- *(Part 1c, review)* Copy matched to the board: "How it went above stays the summary." (no commas);
  Spanish "hasta 4000 caracteres", as `CareLog.errors.text` writes it.
- *(Part 1c)* **The timeline toggle** is a button with `aria-expanded`/`aria-controls`; its state is
  plain client state, so a reload folds it again. Recent activity (`compact`) never shows it.

---

# Part 1d (branch `feature/care-log-from-report`)

<!-- Decisions and deviations (Part 1d) sit at the end of this section, before *Copy (Part 1d)*. -->


Spec: `../docs/specs/care.md` rules 6, 48 and 64–72 (Part 1d). API:
`membership-management/docs/CARE-API-HANDOFF.md` "Part 1d" (same branch name; **build after its stages
1d.1–1d.3 are merged or at least reviewed**, since the queued-entry shapes come from there). auth-server
has nothing to do. Boards (page **Care**, row *Part 1d · Care from the report editor, and planned
messages*, with its blue rules note): `ReportForm` (tweak `care`: `off` | `on` | `queued` | `form`) +
`ReportForm-Care-Person`, `-Care-Person-Form`, `-Care-Quick`, `-Care-Submit`, `-Care-Phone-Dark-ES`;
`CareLogForm` (`from: reportDraft`) + `CareLog-FromReport`, `CareLog-PlannedMessage`;
`AddToCalendarMenu` (`entry: message`); `ReportDetail` (tweaks `care`: `off` | `on` | `empty`, `toast:
careSaved`) + `ReportDetail-CareFromReport`, `-Submitted`, `-Elder`, `-Empty`, `-Phone-Dark-ES`.

## Stage 1d.1: planned messages

- `PLANNABLE` in `components/care/care-log-form.tsx` gains `message`; *It's planned* shows for it.
- `lib/care-calendar-event.ts`: `durationMinutes` gives `message` 15; the *Elders only* title is
  "Care message" / "Mensaje de cuidado" (rule 48).
- The planned title "Planned message" / "Mensaje programado" wherever a planned kind has one: the
  timeline row, *Coming up*, the calendar (month cell and panel), the entry page, the plan toast.
- Nothing else changes: complete, cancel and past due already work for any planned entry.

## Stage 1d.2: API types, client and server actions

Hand-written types in `api/care-log-api/` (or next to the report API, whichever the existing layout
suggests) for `ReportCareDraft`, the four care-draft routes, `GET /small-group-reports/{id}/care-log`,
the submit's `careEntriesCreated` and its 422 `care_draft` body. Server actions check `careLog: create`
before calling (`forbiddenUnless`), as the care log actions do. `getApiErrorMessage` learns the new codes
(`submitted`, `row`, `too_many`, `care_draft`).

## Stage 1d.3: *Log care* in the report editor

- **Where:** only while the report is a **draft**, for a viewer with `careLog: create`
  (rule 65), on every attendance row, members and guests. Without a linked member *Log care* still shows
  and says "Link your account to a member to log care." (rule 7) instead of opening the form:
  - **One person at a time** (`person-step.tsx`): under the note, a *Care log* heading with the queued
    entries (one card each: kind icon, "Call planned · Mon, Oct 19, 6:30 PM", "Saved when you submit",
    a pencil) and a dashed *Log care for {first name}* button, then the one-line tip.
  - **Quick list / review** (`report-list-step.tsx`, `report-attendance-table.tsx`): a *Log care* button
    beside the note button; the last column's heading becomes *Note and care* (wider). Queued entries are
    chips under the row (dashed border for a plan, solid for done, like the care calendar).
  - On a **submitted** report being edited, *Log care* keeps today's behaviour (creates the entry at
    once, `POST /care-log`); no chips.
- **The form:** the existing `CareLogForm` with a new source kind for a report draft:
  - *About* is the row's person (more may be added); the *From* card says "Attendance in this report ·
    {group}, {date}" as **plain text** (the draft has no page to link to).
  - A done entry's date starts at the **meeting date** with the hint "The meeting date. Change it if it
    happened another day."; a planned one has no default (rule 65).
  - A note above the footer: "Saved when you submit the report. Until then only you see it, and you can
    change or remove it from {first name}'s row."
  - Save says **Add to report** and calls the queue (`POST`, or `PATCH` when reopened from a chip);
    reopened, the form also offers *Remove* (`DELETE`, no confirm: nothing was created yet). The *With*
    audience warning (`POST /care-log/audience`) works as today.
  - A dialog from `md` up, a bottom sheet below (as the calendar panel).
- **Loading:** the editor reads `GET …/care-drafts` once when it opens a draft; chips come from that list
  and are updated from each response. Queued entries are **not** part of the report's autosave or its
  device outbox: a save failing offline shows the form's usual error and keeps the form open.
- **Who sees them:** only the writer (the API returns only theirs). Nothing in the editor says a
  co-leader has queued anything.

## Stage 1d.4: submit, and *Care from this report*

- **Submit dialog** (`report-confirm-dialog.tsx`): with queued entries, a 4th summary tile *Care
  entries* ({n}) and the sentence "Your {n} care entries are saved with it." after the body.
- **422 `care_draft`:** the report stays a draft; close the dialog and show the error on the named row
  (scroll to it): "{writer}'s care entry about {person} can't be saved: {reason}. Change or remove it,
  then submit." For the writer, the chip opens the form; for anyone else the message is all there is.
  When the 422 says `droppable: true` (the writer can't fix it any more: unlinked, no longer sees the
  draft, or the person left their scope), the dialog instead says "{writer}'s care entry about {person}
  can't be saved anymore. Submit without it?" with *Submit without it* (re-submits with
  `dropUnreachable: true`) and *Keep editing*. A queued plan whose date passed is created as past due
  by the API, so it never blocks a submit.
- **After submit** (`report-actions.ts` redirects to `/groups/reports/{id}?saved=submitted`): add
  `&care={careEntriesCreated}` when it's above 0, and the report page's toast says "Report submitted ·
  {n} care entries saved" with *See them* (scrolls to and briefly outlines the section, `#care-from-report`).
- **Care from this report** on the report page (`/groups/reports/[id]`), under *Attendance*, for viewers
  with `careLog: view`: `GET …/care-log`, server-rendered. Each row: kind icon tile (dashed for a plan),
  the title linking to the entry page (`/care-log/{id}`), *Planned* badge or the past-due mark,
  *Elders only* when private, *About* {person} (linked only if the viewer may open that person, tags
  rule 12), and "{date} · by {author} · from {her row | his row | Prayer | …}". Planned rows not yet
  past due get the existing *Add to calendar* menu. Hidden when there are none, except for a viewer with
  `careLog: create` who can edit this report: then the heading and "Log a call, a visit or a note from
  any row." (rule 70). Not shown on a draft.
- **Add all to calendar (.ics)** in the section header when two or more rows are planned and not past
  due: one file (`care-from-report-{date}.ics`) with one `VEVENT` per plan, each exactly as rule 48 and
  `buildIcs` make it (same `UID`s). Add a `buildIcsCalendar(events, stamp)` beside `buildIcs` and make
  `buildIcs` call it with one event. The menu's "This adds a copy…" line applies (show it under the
  button).

## Stage 1d.5: design review fixes (Part 1d)

Browser checks with `browser-verifier` at 390 / 1024 / 1440, light and dark, English and Spanish: queue
from both editor modes as a leader, as a co-leader on the same draft (sees nothing of the leader's),
submit (entries appear on the timeline, the calendar and the report section; the toast count is the
submitter's own), a submit failing on a queued entry, *Add all to calendar* (open the `.ics`: one event
per plan, right times), a planned message end to end.

## Decisions and deviations (Part 1d)

- *(Part 1d)* **Where the code is.** The queue lives in `app/(app)/groups/reports/_components/report-care.tsx`
  (a provider the editor wraps itself in, the chips, the *Log care* buttons); the form is `CareLogForm`
  with a new `queue` prop (`CareLogQueue`), not a new source kind: `CareLogSourceInfo.input` became
  optional and the *From* card gets a plain-text label. The report page section is
  `report-care-section.tsx` (server), its toast `report-care-toast.tsx`. All copy is `CareLog.fromReport.*`
  (a client namespace already); the submit refusal wording is `ApiErrors.reportCareDraft*` /
  `careDraftReasons`.
- *(Part 1d, review)* **A refused entry** gets its reason on the chip only when the viewer is the writer
  *and* the chip exists (the editor tracks the queued ids); otherwise the footer banner says it.
- *(Part 1d, review)* **The queue read** can fail: a note "Couldn't load your queued care entries." with
  *Try again* shows in the list and the person step. The read is merged by id with what was queued
  meanwhile, never replacing it. A viewer with no linked member makes no read.
- *(Part 1d, review)* **No linked member:** *Log care* shows for `careLog: create` and answers with the
  existing `CareLog.errors.link` toast. The report page's empty hint follows `careToday` (the same
  condition as the row *Log care*), and its two reads run in parallel.
- *(Part 1d, review)* The droppable confirm adds "Any other care entry that can't be saved anymore is left
  out too."; list chips, *Add all* are 44 px tall; Spanish tip and note agree ("solo tú lo ves").
- *(Part 1d)* **Not shown until the report exists.** A new report has no id before its first save, and the
  queue needs one, so *Log care* appears once the draft is saved (the first change after group and date).
- *(Part 1d)* **A plan's date.** Rule 65 says a planned entry has no default date; the form still starts a
  plan at today (its date picker has no empty state), as for any plan. A done entry starts at the meeting
  date, and switching back from *planned* to *done* restores it.
- *(Part 1d)* **Chip text** reads "Planned call · Mon, Oct 19, 6:30 PM" (the planned title) and, for a
  done entry, "Call · Mon, Oct 19", not the handoff's "Call planned"; Spanish needs a gendered form
  otherwise ("Mensaje programado").
- *(Part 1d)* **A submitted report being edited** uses `LogCareDialog` as the report page does (creates at
  once, source = the attendance row, linked *From* card); no chips.
- *(Part 1d)* **A refused submit** (`care_draft`, not droppable): when the writer is the viewer, the editor
  goes to the list, scrolls to that entry's chip and says the reason under it (danger look), cleared when
  the entry is changed or removed. When the writer is someone else the message is the footer banner.
  `droppable` opens a confirm with *Submit without it* (`dropUnreachable: true`) and *Keep editing*.
- *(Part 1d)* **Care tile and sentence** go in the submit confirm and the leave prompt (both use
  `submitSummary`); the summary grid is 4 columns from `sm` with 4 tiles (2 on a phone).
- *(Part 1d)* **"from her row / his row"** has no gender in the data, so rows read "from their row" /
  "desde su fila"; sections read Prayer, Praise, Follow-up / Oración, Alabanza, Seguimiento.
- *(Part 1d)* **Message in a calendar** is titled "Message · {name}" ("Mensaje · …"): the kind label
  `CareLog.kinds.message` is the plural "Messages", so `calendar.kindMessage` was added.
- *(Part 1d, API)* `too_many` is 20 entries per writer per report (the API handoff), so its message says 20.
  The `care_draft` `reason` is never `retry`. A 404 on a queue write (report deleted meanwhile) shows the
  form's existing *notFound* banner.
- *(Part 1d)* **Not done / not checked:** see *Browser checks (Part 1d)*. The queue's *Add to
  report* shows no toast of its own; the chip appearing is the confirmation.

## Copy (Part 1d)

| Key idea | English | Spanish |
| --- | --- | --- |
| Row button | Log care | Registrar cuidado |
| Person step button | Log care for {first} | Registrar cuidado para {first} |
| Person step heading | Care log | Registro de cuidado |
| Tip | A call, message or visit, done or planned. It's saved when you submit the report; until then only you see it. | Una llamada, mensaje o visita, hecha o programada. Se guarda al enviar el reporte; hasta entonces solo tú la ves. |
| Chip suffix | Saved when you submit | Se guarda al enviar |
| List column | Note and care | Nota y cuidado |
| Form source | Attendance in this report · {group}, {date} | Asistencia de este reporte · {group}, {date} |
| Date hint | The meeting date. Change it if it happened another day. | La fecha de la reunión. Cámbiala si pasó otro día. |
| Form note | Saved when you submit the report. Until then only you see it, and you can change or remove it from {first}'s row. | Se guarda al enviar el reporte. Hasta entonces solo tú lo ves, y puedes cambiarlo o quitarlo desde la fila de {first}. |
| Save | Add to report | Agregar al reporte |
| Submit tile / sentence | Care entries · Your {n} care entries are saved with it. | Registros de cuidado · Tus {n} registros de cuidado se guardan con él. |
| Toast | Report submitted · {n} care entries saved · See them | Reporte enviado · {n} registros de cuidado guardados · Verlos |
| Section | Care · Care from this report · Calls, messages, visits and notes logged from this report's rows and sections, that you can see. | Cuidado · Cuidado desde este reporte · Llamadas, mensajes, visitas y notas registradas desde las filas y secciones de este reporte, que puedes ver. |
| Empty | Log a call, a visit or a note from any row. | Registra una llamada, una visita o una nota desde cualquier fila. |
| Add all | Add all to calendar (.ics) | Agregar todo al calendario (.ics) |
| Planned title | Planned message | Mensaje programado |

Use ICU plurals for {n} ("1 care entry" / "1 registro de cuidado").

---

# Part 2 (branch `feature/care`)

<!-- Decisions and deviations (Part 2) sit at the end of this section, before *Copy*. -->

Spec: `../docs/specs/care.md` rules 14–40, and where Part 2 touches them rules 3, 8, 9, 11, 13, 47–58
(the calendar and the entry page), 59–63 (notes) and 64–72 (the report editor and report page). API:
`membership-management/docs/CARE-API-HANDOFF.md`, *Part 2 decisions* 1–28 and "Part 2 (care), for
staff-app" (membership-management #85, on `main`; the contract is fixed and wins over the spec's
sketch: `prayer-summaries`, `groupId`, `move-preview?entryId=`, camelCase kinds). auth-server's `care`
permission (`all`, `view`, `create`, `update`) is on `main`: admins and elders have all four, leaders
and deacons `view`, `create`, `update`. It arrives in the session `permissions` and the JWT `perms`
on the next request, so nobody signs in again. Seeded cares: Marisol (urgent, overdue, private),
Lucía (due today), Carmen (no owner), José (all leaders), the Rojas family (monitoring), Teresa
(closed). Boards (page **Care**, Part 2 rows): `CareList` + `-Open`, `-Leader`, `-Prayer-Leader`,
`-Empty`, `-Phone-Dark-ES`; `Sidebar-Care`; `CareDetail` + `-Update`, `-Lucia-Leader`,
`-NeedsOwner`, `-Close`, `-Closed`, `-Phone-Dark-ES`; `CareLogForm` (`variant: care`);
`StartCareForm` + `StartCare-Blank`, `-FromFollowUp`, `-Leader-NoOwner`, `-Leader-Private`,
`-FromCareLog`, `-Edit`, `-Phone-Dark-ES`; `AddToCareDialog` + `AddToCare`, `AddToCare-Entry`;
`CareMenu`; `LeaderDashboard-Elder-CareFull`, `LeaderDashboard-CareFull`;
`MemberDetail-Timeline-CareFull`, `PersonTimeline-CareFull-Leader`. The canvas mirror is
`design-canvas/project/*.dc.html` (read-only for this work). The write-up of this section was
brought up to date on December 3, 2026 (it was first written on November 6, before Parts 1b to 1d
and the For you split); where it differs from the first text, this one wins.

**The care log's Part 2 changes** (`api/care-log-api/`): `CareLogEntry` gains `careCase: {id, title,
status} | null` (only when the viewer can open the care, so a participant who can't sees no mention
of it, rules 19 and 37) and `visibility` becomes `"leaders" | "private" | null` (null inside a
care). `CareLogCreateInput` gains `careCaseId` and `nextCheckInOn`; `visibility` is **omitted** with
`careCaseId` (422 `visibility`); `POST /care-log` answers `CareLogCreated` (the entry plus
`nextCheckInOn` and `checkInMoved`); `CareLogAudienceInput` gains `careCaseId` (and `people` may be
`[]`, `visibility` is ignored then). Queued entries (Part 1d) never go into a care (422
`care_case`), so the report editor's queue is unchanged.

## Stage 7: API types, client and server actions (care)

- `api/care-cases-api/types.ts` and `client.ts`: `CareCaseDetail` (people, owners, `prayerSummary`,
  `links` with their `source`, `stream` as `entry` / `entryDeleted` / `event`, `unread`, `canManage`,
  `canUpdate`, `canTake`, `canOpen`, `checkInSuggestionDays`), `CareCaseRow`, the counts, prayer
  summaries, owner options, linked lookups, the move preview, the create / patch / status inputs, the
  `Source` union (which adds `{kind: "careLogEntry", entryId}`), the event `data` shapes, and the
  error codes. The client mirrors every route; mutating routes return the whole detail.
- The care log's types and client change as above. Nullable `visibility` ripples to the timeline row,
  the entry page and the calendar panel: wherever the lock line reads `visibility`, an entry inside a
  care shows its care instead (stage 9, rule 9).
- `app/(app)/_actions/care-actions.ts`: one action per write (start, edit, status, take, add / remove
  owner, mark read, link, unlink, move preview, owner options, list for *Add to care*), each checking
  the permission first with `forbiddenUnless` (`care: create` to start, `care: update` for every other
  write, `care: view` for reads; owner-only rules rely on the API's 403 `owner`) and mapping the
  **`code`** to a `Care.errors.*` message through the same `failure` pattern as the care log's
  actions. `createCareLogAction` / `checkCareLogAudienceAction` need no change beyond the types
  (the permission for an entry inside a care is `careLog: create` plus `care: update`, the API
  checks it).
- `Care` and the Part 2 `CareLog` messages (en and es) and the parity; `Care` joins
  `CLIENT_NAMESPACES` when a client component uses it.

## Stage 8: the Care page and the sidebar item

**Files:** `app/(app)/care/page.tsx`, `app/(app)/care/_components/*`, `app/(app)/care/calendar/page.tsx`
(gains the tab strip), `config/site.ts`, `components/sidebar.tsx`. Boards: `CareList*`,
`Sidebar-Care`.
- **Sidebar:** the *Care* item (`care: view`, `CareIcon`) comes after *Conversations*, at `/care`,
  with a gold badge from `GET /care-cases/counts` → `badge` (rule 39; a leader's counts only their
  own overdue or due cares). *Care calendar* (`careLog: view`, `CalendarDaysIcon`, no badge) stays
  as its own item right after *Care* (rule 55, changed December 4, 2026: at first Part 2 dropped it
  for the *Calendar* tab, and the user wanted it back). On `/care/calendar` only *Care calendar* is
  highlighted: the top-level link with the longest matching href wins, as inside a group. A user
  with `careLog: view` but not `care: view` (none exists today) sees only *Care calendar*; there the
  tab strip shows *Calendar* alone and `/care` is `notFound()`.
- **The Calendar tab (rule 55):** the Care page has a tab strip *Needs attention · Open · Unread · For
  prayer · Closed · Calendar*. The five care tabs are `/care?tab=` (state in the URL, default
  `attention`); *Calendar* is a link tab to **`/care/calendar`**, the existing route and page, with
  its own `?view=&month=&filter=&group=&kind=` params untouched. Both pages render the same strip
  (`CareTabs`, one server component: counts from one `getCareCounts`; *Calendar* is last and has
  no count; it shows only with `careLog: view`, the five tabs only with `care: view`). The calendar
  page keeps its own header and filters below the strip, and the *Log care* button.
- Header: eyebrow *People we're walking with*, title *Care*, a sub line per role, **Start care**
  (`care: create`).
- Tabs with counts (`StatusTabs`): *Needs attention* (gold count when > 0), *Open*, *Unread*, *For
  prayer*, *Closed*.
- Filters (`mine`, `urgent`, `groupId`, `page` in the URL): *All / Mine*, *Urgent only*, group select
  (the same picker as the calendar's: all open groups for `care: all`, the viewer's own otherwise).
  Hidden on *For prayer*. A one-line hint under the filters on *Needs attention*, *Unread* and *For
  prayer*.
- Rows: initials avatar with the unread dot; title (bold when unread); *Urgent*; status; people ·
  groups · who can see it; the latest update clamped to two lines; on the right the check-in pill
  (overdue red, due amber, later neutral, closed green) and the owners, or *Needs an owner* with
  **Take it** (posts `take`, then opens the care; hidden when `canTake` can't be known from a row:
  the row has none, so the button shows for `care: update` and a refused 422 `owner` or 409
  `has_owner` says so and refreshes). Phones stack the right column under the text.
- *For prayer*: cards with the summary in the serif face, "Shared by … · date", and *Open: {title}*
  only when the API returns the care.
- Empty states per tab (the `CareList-Empty` board for *Needs attention*). Skeleton while loading.

## Stage 9: a care's page

**Files:** `app/(app)/care/[id]/page.tsx`, `app/(app)/care/_components/*`. Boards: `CareDetail*`.
- Back link to *Care*. Header: status pill (a menu to switch *Open* ↔ *Monitoring* for managers; not
  drawn, use the existing menu pattern), *Urgent*, who can see it, title, people chips (to their
  Timeline), *Also: …* for others.
- Actions: **Add update** (primary; secondary when nobody owns it), **Close care** and *Edit care*
  for managers (`canManage`), **Take it** (primary) when `canTake`, **Reopen** when closed.
- Banners: overdue (danger), due today (warning) for managers; *Needs an owner* for everyone; closed
  with the closing note (success).
- *What's going on* card (description, who started it, from what, the source link); the prayer
  summary card when there is one; **Updates**: entries (as on the timeline, with *Planned*),
  `entryDeleted` stubs ("Entry deleted · date") and events (small dotted lines on a tinted row,
  written from the event `data` and the snapshot names), newest first, with a *New since you last
  looked* divider for unread. Opening the page posts `read` (explicit, not on GET; it doesn't need a
  linked member).
- Details column (`aside`): next check-in pill and hint, owners (avatar, name, role) with *Add
  owner* (the owner picker, stage 10), who can see it with its description, about.
- **Add update**: the stage 2 form with `variant=care` (`careCaseId` set, **no `visibility` in the
  body**): the care's title as the eyebrow, no visibility section (a "Seen by whoever can open this
  care" line instead), people optional and limited to the care's (prefilled with all of them), and
  for managers a **Next check-in** box pre-filled from `checkInSuggestionDays`. Others' updates never
  move the date. The *With* audience warning asks `POST /care-log/audience` with `careCaseId`.
  After saving, the response's `checkInMoved` / `nextCheckInOn` update the details column.
- **Close care**: dialog with a required closing note; then the closed state. Reopening asks for a
  new check-in date (suggested from the status).
- **Entries inside a care elsewhere (rule 55):** the calendar panel and the entry page
  (`app/(app)/care-log/[id]`) show "Care: {title}" (`CareIcon`, links to `/care/{id}`) from
  `careCase` when present, and in place of the lock line (the entry's `visibility` is null). Entries
  inside a care keep *Edit*, notes and *Record how it went* unchanged (author or participant); an
  *Edit* inside a care has no visibility section.
- Phones: one column, details after the stream, actions full width.

## Stage 10: *Start care*, *Edit care*, *Add to care* and the care menu

Boards: `StartCareForm`, `StartCare-*`, `AddToCareDialog`, `AddToCare*`, `CareMenu`.
- **Start care** (dialog / sheet): guidance line; **From** card with the quoted source when started
  from one; *Title* (with its hint); *About* (+ others); *What's going on* (prefilled from the
  source); **Who can see it** with three radio cards and **nothing selected** (hint "Required.
  Nothing is chosen for you." in warning color until one is picked); *Owners* (*I'll own it*
  checkbox, other owners from `owner-options`, *Add owner*, and a hint that changes when there's no
  owner or when picking an owner grants access); *Urgent*; *Next check-in* (suggested 3 / 14 days
  from the constants the API sends on a detail; before there is a detail, the form's own `3 / 14`
  matches `checkInSuggestionDays`, noted in the code); *+ Share a line with all leaders for prayer*
  opening the prayer summary field. An owner who is one of the care's people is refused (rule 43,
  422 `owner`), so the picker and *I'll own it* leave them out when they are among *About*.
- Warnings: a leader choosing *Elders and owners* without owning it (`StartCare-Leader-Private`); an
  entry moving in, with the narrowing or widening from `GET /care-cases/move-preview?entryId=` plus
  `visibility` (starting) or `careCaseId` (adding).
- **Edit care**: the same form, prefilled, *Save changes* (title, description, people, others,
  visibility, urgent, prayer summary; no check-in, no status).
- **Add to care**: search, "About {name}" first, then other open cares you can update (the list
  route, tab *open*, `care: update`); the moving note for entries. Linking a source is `links`; an
  entry moves in with `{kind: "careLogEntry", entryId}`.
- **The care menu** (`components/care/care-menu.tsx`, today only *Log care*) gains **Start care**
  (`CareIcon`; `care: create`) and **Add to care…** (`care: update`) on: report attendance rows,
  report section items (per section, as *Log care* is), the conversation panel, Prayer & follow-up
  entries, the timeline's `careLog` rows and the entry page (entries only; an entry already inside a
  care shows "Care: {title}" instead and neither item, 409 `in_care`). **Queued draft entries
  (Part 1d) never go into a care**: the report editor's chips and *Log care* are untouched, and the
  editor's rows get no *Start care* (the draft's source has no page yet; rule 34 starts from Report
  detail). Part 1d's *Care from this report* rows get the entry's care chip when `careCase` is set.

## Stage 11: *Care needing attention*, *Care started*, "Care: {title}" chips

Boards: `LeaderDashboard-*-CareFull`, `MemberDetail-Timeline-CareFull`, `PersonTimeline-CareFull-Leader`,
`CareMenu`.
- **Dashboards:** *Care needing attention* sits above *Waiting for your reply* on **both** the leader
  dashboard (`leader-dashboard.tsx`) and the elder **For you** page (`for-you-dashboard.tsx`), a
  server component reading `GET /care-cases?tab=attention&page=1&pageSize=3` and the counts: gold
  count, *All care* link to `/care`, up to 3 rows (title, people · group, pills). Hidden when empty,
  when `care: view` is missing or the read fails. *Coming up* stays below.
- **Timeline:** a `care` row (*Care started* / *Care closed*, filled hands tile, owners, *Open care*,
  linking to `/care/{id}`), and entries inside a care show "Care: {title}" (`careCase`). The *Care*
  chip counts `counts.careLog + counts.care`.
- **Linked-care chips** ("Care: {title}", `CareIcon`) on report attendance rows and section items
  (`GET /care-cases/linked?reportIds=` for the report's id, matched on `anchor`), the conversation
  panel and Prayer & follow-up. Nothing for cares you can't open or links whose source you can't.

## Stage 12: design review fixes (Part 2)

Run the checklist below against the Part 2 boards; record findings here and in *Browser checks
(Part 2)*. The browser pass runs as `/browser-check` after stage 12, against the seeded cares and as
an elder, a leader with a care and a leader without.

## Decisions and deviations (Part 2)

- *(Part 2)* **Files** and decisions are added here as each stage lands. Already decided: the Calendar
  tab and the sidebar are as in stage 8; the Care item needs `care: view`, the calendar `careLog:
  view`; `/care` redirects nothing and has no default role-based tab.
- *(Part 2, stage 7)* **Types and actions.** `api/care-cases-api/{types,client}.ts`; the stream's events
  are a discriminated union (`kind` + `data`, `CareEventPayload`). `CareLogCreated` is the entry plus
  `nextCheckInOn` and `checkInMoved` (flat, so existing callers of `createCareLogAction` keep working).
  `app/(app)/_actions/care-actions.ts` maps the API `code` (403 `owner` stays `owner`, 422 `owner`
  becomes `owner_invalid`) to `Care.errors.*`; the care log's own failure helper gained a third
  guard (`isCareCode`) for `care_update`, `owner`, `check_in`, `care_case` and `in_care` because one
  template key over every code is too big for next-intl's types. `lib/api-error-message.ts` is for
  report errors and needed nothing. The messages declaration was regenerated with next-intl's
  `createMessagesDeclaration` (as in Part 1c).
- *(Part 2, stage 8)* **Files:** `app/(app)/care/page.tsx`, `_components/{care-filters,care-rows,prayer-list,take-care-button}.tsx`,
  `components/care/care-tabs.tsx` (one tab strip for `/care` and `/care/calendar`), `lib/care-format.ts`,
  `lib/care-groups.ts`. `StatusTabs` now takes partial counts: a tab with no entry (*Calendar*) has no pill.
  The sidebar's `care` item carries the badge (`NavItem.care`, `AppShell` / `Sidebar` `careBadge`, read
  once in the `(app)` layout from `GET /care-cases/counts` for `care: view`; a failed read hides it);
  its screen-reader label is `Care.badgeLabel` ("{count} need attention"). `Nav.careCalendar` stays as the
  breadcrumb label of the entry page and the calendar.
- *(Part 2, stage 8)* **No pager:** the list asks for 100 rows (the API's maximum) and the board draws
  none; a pager is a follow-up if a church ever passes that. The list's filters (`mine`, `urgent`,
  `group`) are plain `?mine=1&urgent=1&group=ID` and a stale `group` is ignored.
- *(Part 2, stage 8)* **Not in this stage:** the **Start care** button. It opens the start form, which is
  stage 10; the page has no stub for it. *Take it* works from stage 8 (it posts `take` and goes to
  `/care/{id}`, which stage 9 builds). A closed row's pill says "Closed {date}" with the date of its
  `closedAt` (added to the list row by `fix/care-row-closed-at`; until then it used `lastActivityAt`,
  which moves when a closed care takes an update). A row's last update with no text (an event) reads
  as a short sentence from the event kind (`Care.last.event.*`, not on a board).
- *(Part 2, stage 9)* **Files:** `app/(app)/care/[id]/page.tsx` and `_components/{care-actions-bar,care-stream,owners-card,mark-care-read}.tsx`;
  `components/care/care-chip.tsx` ("Care: {title}", a link to the care). The care log form takes a
  `care` prop (`CareLogCare`): inside a care it has no visibility section, *About* is limited to the care's
  people, an owner or elder gets a *Next check-in* picker (suggested from `checkInSuggestionDays`, the
  `urgent` value for an urgent care), and it sends `careCaseId` (and `nextCheckInOn`), never `visibility`.
  The With audience warning checks against the care (`careCaseId`). An entry already inside a care
  (`visibility: null`) edits and completes the same way.
- *(Part 2, stage 9)* **Deviations:** the board's status pill menu is a button (*Mark as monitoring* /
  *Mark as open*) in the actions bar, next to *Close care*; it opens the same date dialog as *Reopen*
  (see *Review fixes*). The board's "Next check-in set to {date}" line
  under an entry has no data in the API and is skipped (the care's own check-in is in the aside). The
  stream's events read as sentences built from `kind` + `data` (`Care.detail.event.*`; a system event
  says "The system"). The *New since you last looked* divider uses `lastReadAt`; the page is not
  refreshed after `mark-read`, so the divider stays for that visit. Every link of the care shows as a
  source line under *What's going on*, not only the one it started from. The unread dot and sidebar badge
  catch up on the next navigation. A care's page needs `care: view`; *Add update* needs `care: update`.
- *(Part 2, stage 10)* **Files:** `components/care/{care-form,add-to-care-dialog}.tsx` (the start/edit form and
  the add dialog), `care-menu.tsx` (now *Log care*, *Start care*, *Add to care…*), `app/(app)/care/_components/start-care-button.tsx`
  (the Care page header, `care: create`), `[id]/_components/edit-care-button.tsx` (the details card, `canManage`).
  The `(app)` layout puts the signed-in user's member id in the user context (`useViewerMemberId`) for *I'll own it*.
  `CareMenu` takes either a report `source` (as before) or an `entry`: for an entry the menu has no *Log care*,
  shows only for an entry the viewer can edit (or any entry with `careLog: all`) that is not in a care, and is
  drawn on the timeline's `careLog` rows and on the entry page. A source with no `input` (a queued draft's row) offers neither new item.
- *(Part 2, stage 10)* **Deviations:** *Start care* from an attendance row prefills the description with the
  row's observation (the only report source with text the menu knows); from a section or thread it prefills
  the people only; from an entry it prefills the entry's text. The check-in suggestion before there is a
  detail is the form's own 3 (urgent) / 14 days (`URGENT_DAYS`, `OPEN_DAYS`), which match
  `checkInSuggestionDays`. The *owner grants access* hint is one fixed line (the API only tells it after
  adding). *Add to care…* lists the viewer's open cares (`care: update`, 100 rows) and filters in the
  browser. `canUpdate` is the viewer's `care: update` permission, the same for every care (not per care),
  so every care in the list takes the add. The people search reuses the care log's (`searchCareLogPeopleAction`).
- *(Part 2, stage 11)* **Files:** `app/(app)/_components/care-needing-attention-card.tsx` (read by `loadCareAttention`,
  started by For you so its empty state knows the card answered, and by the leader dashboard through the card's own
  default), `components/report-timeline/timeline-care-started-row.tsx`, `components/care/{care-chip,care-chips}.tsx`,
  `lib/care-linked.ts` (`caresForPerson`, `caresForSection`). The card is above *Waiting for your reply* on both
  dashboards, 3 rows with the `total` as the gold count, and counts toward For you's empty state.
  The timeline gets `TimelineCareEntry` (`kind: "care"`, `event`, `care`), `counts.care` (0 from an older API) and the
  *Care* chip counts `careLog + care`; the chip also lists the `care` rows. Chips: the report page reads
  `GET /care-cases/linked` once for the report (`care: view`; a failure shows none) and the attendance rows (person or
  thread), the sections (section or thread), the conversation panel and Prayer & follow-up (one lookup for the week's
  reports, at most 100) show them; Part 1d's *Care from this report* rows show `entry.careCase`.
- *(Part 2, stage 11)* **Deviations:** the linked lookup anchors to a section, not an item, so the chip sits under the
  section's title and not on each item. A link whose anchor is a conversation shows on the row or section the thread
  belongs to. The timeline's *Recent activity* preview shows the `care` row too (no Open care difference).
- *(Part 2, stage 9)* **Nullable visibility:** the entry page, the calendar panel and the timeline row show
  "Care: {title}" in place of the lock line when the viewer can open the care, and **nothing** when they
  can't (rule 19: not even that the entry is in a care), never "leaders". The care log form's *seen by*
  line says "Seen by whoever can open its care." only when the viewer can open it too.

- *(Part 2, stage 12)* **Review pass (code only, no browser):** no color, font, radius or shadow literals
  and no new `dark:` overrides in the diff against `main` (greps clean); `react/jsx-no-literals` clean;
  `pnpm lint` and `pnpm exec tsc --noEmit` pass (the one `member-form.tsx` import-order warning is old).
  Spanish for *monitoring* follows the board (*En observación*), also on the status button.
  **`pnpm build` could not run in the subagent's sandbox:** Next failed to load its SWC native binding
  (`ERR_SWC_NATIVE_CACHE`, the cache folder's ACL), before compiling anything. Run it in the main session.
- *(Part 2, stage 12)* **Open points for the review:** a closed care still shows *Edit care* to its manager
  (the API decides); the sidebar badge and the list refresh on navigation, not while a care is read.
- *(Part 2, review fixes)* **What changed and why** (the commit "Address the care Part 2 review notes"):
  - **No audience for a care you can't open (blockers 1):** an entry with `visibility: null` and no
    `careCase` says nothing about its care on the timeline row, the calendar panel, the entry page and the
    log form's *seen by* line (rule 19/37).
  - **Cancelled entries in a care's stream (2):** show the *Cancelled* badge, the planned wording and the
    reason, as the timeline does.
  - **Closed cares take updates (3), a deviation from the board:** *Add update* stays on a closed care
    for `care: update` (rule 31), with no check-in box (`suggestedDays: null`); the board hides it.
  - **`canOpen: false` after a write (4):** edit, close, reopen, status change and removing yourself as
    owner go to `/care` with the toast "You can no longer open this care."; *Start care* does the same
    instead of opening a care the creator can't.
  - **The status switch asks for a check-in (5):** *Mark as monitoring* / *Mark as open* open the date
    dialog that *Reopen* uses, prefilled with `checkInSuggestionDays` (30 monitoring, 3 urgent, else 14),
    and send `nextCheckInOn`.
  - **One banner (6):** the board's `bannerKey`: closed, else needs an owner (everyone who sees the care),
    else overdue or due (owners and elders only).
  - **Board copy (7):** the From card (kind heading, link to the source, quote), titles, visibility
    options (with the first name of the one person, or "their leaders"), owner hints, urgent/next-check-in
    hints (the next-check-in line has no date), prayer line and placeholders, the *Add to care* subline
    and first names, and a shared *MoveNote* (`components/care/move-note.tsx`, `Care.move.*`) for the
    start form and *Add to care…* that says fewer, more or the same people, before and after.
    The quote in the From card is the attendance observation or the entry's text only (no other source
    carries text in the menu).
  - **Moving an entry (8):** allowed when `entry.canEdit` or the viewer has `careLog: all` (a cancelled
    entry isn't editable, but an elder can still move it); the care menu's comment says so.
  - **Events name their source (9, rule 36):** *started*, *linked* and *entryMoved* use the care's `links`
    and the stream's entries ("from the report of Thu, Sep 24 · Group", "a report note you don't have
    access to", "the report or conversation was deleted"); with no match they keep the generic line.
  - **Closing note (10):** up to 4000 characters, as the API.
  - **Attendance rows (11):** *Start care* and *Add to care…* only when the row has an observation, and
    *Start care* prefills the description with it (the conversation panel too).
  - **Layout refresh (12):** every care write action (start, edit, take, status, close, reopen, owners,
    links) revalidates the `(app)` layout, so the sidebar badge and counts follow, and the components
    don't `router.refresh()` again. *Add update* refreshes from its form (`LogCareButton`). *(Second
    review)* Marking a care read revalidates nothing: that would re-render the page at once and drop
    the *New since you last looked* divider; the badge catches up on the next navigation. A write
    that took the caller's own access away revalidates only `/care`, where they're sent, so the care's
    page isn't re-rendered into not-found before they leave.
  - **Board copy, second pass:** *Add to care…* and the move note name the entry's kind ("Move your
    phone call of Sep 26…", "Your call moves into this care…") and what is linked ("Link this
    follow-up item…"), and a leaders entry's audience names its first person ("Elders and Marisol's
    leaders"), as the boards do. Spanish *Elders, owners and their leaders* is "Ancianos, responsables
    y sus líderes".
  - **`people` 422 on add (13):** "Its people must all be on this care."
  - **Client code and `lib/church-time.ts` (it is `server-only`):** `care-stream.tsx` and `owners-card.tsx`
    (both `"use client"`) used `churchDateOf`, which broke `pnpm build`. They now use `churchDateIn` from
    `lib/care-log-format.ts` with `useChurchTimeZone()`, as `care-notes.tsx` does. A script walking the
    imports of every `"use client"` file finds no care file reaching a server-only module.
  - **Nits:** the layout reads the care counts in parallel with the bell's count; `mark-care-read` cites
    rule 28; *Care started/closed* shows no "Needs an owner" on a closed care; server actions check ids
    are positive integers before building URLs (`notFound` message otherwise); an empty `?group=` or a
    failed groups read no longer breaks the Care page.
- *(Part 2, PR #123 review)* **All 13 notes were checked against the code and were valid; none was declined.**
  - **Entry care menu (1):** `components/care/care-menu.tsx` exports `hasEntryCareMenuActions(entry,
    permissions)` (movable by the author or `careLog: all`, not in a care, and `care: create` or `update`)
    and `EntryActions`, the timeline row's actions wrapper. It reads the permissions itself (the timeline
    row can render on the server, so it can't use the hook) and draws nothing, not even the empty span,
    when neither the row's own buttons nor the menu apply. An elder now gets the menu on another leader's
    done or cancelled entry. The entry page no longer gates `CareMenu` on `careLog: create` (the menu hides
    itself); the calendar panel has no care menu, so it needed no change.
  - **Actions (2, 3):** `createCareLogAction` with a `careCaseId` also needs `care: update` (else the
    `care_update` failure) and `checkCareLogAudienceAction` with one needs `care: view`. `run()` in
    `care-actions.ts` and `care-log-actions.ts`, and `markCareReadAction`, call `unstable_rethrow` first in
    their catch, so a sign-in redirect isn't turned into a failure message. Other action files were not
    part of this PR.
  - **In-care entry outside the care page (4, 5):** the care log form uses `care?.id ?? entry.careCase?.id`
    for the audience check, skips it when the entry is in a care that isn't known (never sends
    `visibility`), and offers no *Add person* picker for any in-care entry.
  - **Pickers and previews (6, 7, 12):** the people search bumps its sequence in its cleanup, so a late answer
    can't overwrite the owners picker; the move preview effects clear the old note first; *Add to care…*
    treats a chosen care that the search filtered out as not chosen (*Add* disabled, no move note).
  - **Care rows (8, 10):** an update with no author reads as "The system"; *Take it* needs a linked member
    and the viewer not being one of the row's people (rule 43), from `viewerMemberId` and `row.people`
    since the row has no `canTake`.
  - **Page and dialogs (9, 11, 13):** `/care/0` and unsafe integers are not found; the close and date dialogs
    can't be dismissed (click outside, Esc) while saving; the calendar page starts `getCareCounts()` beside
    the groups read.
- *(Part 2, PR #123 Copilot review)* **9 notes: 7 fixed, 1 declined, 1 left for an API change.**
  - **Calendar title:** an entry inside a care has `visibility: null` and the care's audience isn't on its
    `careCase`, so `calendarHidesNames()` (`lib/care-calendar-event.ts`) treats it as *Elders only*: the
    neutral title in the export and the menu's "with no names" line.
  - **Entry moves wait for the preview:** *Add to care…* and *Start care* from an entry stay disabled until
    the move note for the current choice has loaded; when it can't be read, `Care.move.failed` says so and
    the move stays blocked (a private entry could otherwise widen without the warning).
  - **Reopen** suggests the urgent gap for an urgent care (it keeps *Urgent* through closing).
  - **Add update's people:** the put-back chips stop at the entry's 10 people (a care can have 20), and an
    in-care entry edited off the care page offers its own people as it was opened.
  - **Care tabs** keep `mine`, `urgent` and `group`; from the calendar the list starts clean.
  - **Move note:** "before" names everyone the entry is about ("Elders and the leaders of Marisol and
    Pedro"), since each one's leaders see it today.
  - **Timeline *Care started* row:** *Needs an owner* follows the care's status, not the row's event.
  - **Declined:** a row with a conversation offering *Start care* and *Add to care…* for that thread. Rule 34
    lists a thread as a source of its own, and the row's menu acts for its thread when there is one (decided
    for *Log care* in Part 1).
  - **Fixed after #123 (`fix/care-row-closed-at`):** a closed row's "Closed {date}" used `lastActivityAt`,
    which moves when a closed care takes an update. membership-management added `closedAt` to the list
    row and the pill uses it.

### Browser checks (Part 2)

Run as `/browser-check` after the merge of stage 12, against the seeded cares, as an elder, a leader who
owns a care, and a leader with none. Writes are allowed locally. Each check at 1440, 1024 and 390 px, in
English and Spanish where text matters, and in light and dark once.

1. **Sidebar:** *Care* with the gold badge (own cares overdue or due), then *Care calendar* right below
   it. On `/care` only *Care* is highlighted, on `/care/calendar` only *Care calendar*; the *Calendar* tab
   at `/care/calendar` works and the tab strip shows on both.
2. **Care page:** the five tabs and their counts; *Mine*, *Urgent only* and the group filter change the URL
   and the rows; *For prayer* lists the summaries; the empty states read right; *Start care* is there only
   with `care: create`.
3. **Care row:** unread dot and bold title, *Urgent*, the status pill, the check-in pill (overdue red, due
   amber, later quiet), owners or *Needs an owner* with *Take it*; the right column stacks below `md`.
4. **A care's page:** header (status, urgent, who can see it, people link to their timeline), one banner
   at a time (closed with its note; else needs an owner, also for a non-owner; else overdue or due for an
   owner or elder only), *What's going on*, the prayer card, updates newest first with the *New since you
   last looked* divider on a second visit, entries (a cancelled plan shows *Cancelled* and its reason) and
   events (started, linked and moved name their report, conversation or entry; a hidden source reads "a
   report note you don't have access to"), deleted-entry stubs, the aside (check-in, owners, who can see
   it, *Edit care*). A closed care still has *Add update* (no check-in box).
5. **Actions:** *Take it*, *Mark as monitoring/open* (asks for a next check-in, prefilled 30 days, 3 if
   urgent, else 14, and saves it), *Close care* (needs a note, up to 4000 characters) and *Reopen* (asks for
   a date), *Add owner* (and its toast when it grants access) and removing one; as a non-owner none of the
   manager buttons shows. The sidebar badge and counts update after each. Removing yourself as the owner of
   a private care, or narrowing it so you lose access, leaves for `/care` with "You can no longer open this
   care."
6. **Add update:** inside a care the form has no visibility section, *About* is limited to the care's people,
   an owner sees *Next check-in* (suggested 3 or 14 days) and the care's date moves; a non-owner doesn't see
   it. The With audience warning compares against the care.
7. **Start care:** from the Care page, from a report row, a section, a thread, Prayer & follow-up and an
   entry (timeline and entry page): *From* card, nothing chosen for visibility, *I'll own it*, owner picker
   leaves out the people it's about, a leader's *Elders and owners* warning, the move warning for an entry,
   the redirect to the new care. *Edit care* sends only what changed.
   The From card names the kind ("Starting from a note in a report"), links the source and quotes it; an
   attendance row with no observation has no *Start care* or *Add to care…*; with one, the description
   starts as the observation.
8. **Add to care…:** lists the open cares, those about the same people first (first names in "About …");
   linking a row, a section and an entry; an entry shows the move note (fewer, more or the same people)
   once a care is picked; adding to a care whose people don't include everyone says "Its people must all be
   on this care."; `careLog: all` can move an entry someone else wrote; an entry already in a care shows its
   chip and no menu items. An entry in a care you can't open shows no audience line anywhere.
9. **Chips and dashboards:** "Care: {title}" on report rows, sections, the conversation panel, Prayer &
   follow-up, *Care from this report*, the entry page and the calendar panel; *Care needing attention* above
   *Waiting for your reply* on the leader dashboard and the elder For you page, hidden when empty; the
   timeline's *Care started* and *Care closed* rows and the *Care* chip count.
10. **Access:** a leader without access to a care sees none of it (list, counts, chips, timeline, its URL is
    the not-found page); a queued draft's row in the report editor has no *Start care*.

**Results (December 4, 2026, `browser-verifier`, local, signed in as admin, linked to Ricardo Zeledón
Pérez, no group; Spanish and English, light and dark).** The dev DB was migrated to `2440b0ac786a` and
reseeded first. Every check ran at about 1755 px: the Chrome window wouldn't resize.

| Check | Result |
| --- | --- |
| 1. Sidebar | PASS: *Acompañamientos* / *Care* with the badge, updated without a reload after starting an unowned care; `/care/calendar` with the tab strip. Run when Part 2 had dropped *Care calendar*; the item came back afterwards (rule 55) and its highlight is not browser-checked |
| 2. Care page | PASS: eyebrow, title, *Start care*, five tabs with counts plus *Calendar* in both languages; `?tab=`, *Urgent only* and *Mine* in the URL; *For prayer* hides the filters and shows the summaries with "Shared by … · date" and *Open: {title}*. The group filter not tried |
| 3. Rows | PASS at the wide width: unread dot and bold title, *Urgent*, status, overdue red, due amber, *Needs an owner* with *Take it* |
| 4. A care's page | PASS on cares 1, 2, 3 and 6: one banner at a time, closed note, visibility labels, people links, prayer card, newest first, event lines naming their source ("… moved a care log entry into this care: Call · Thu, Dec 3"), the aside; a closed care still has *Add update*. **Not verified:** the *New since you last looked* divider (no unread care with others' updates was at hand) |
| 5. Actions | PASS on care 2: monitoring (prefilled 30 days) and open (14), close refused without a note then closed, reopen with a prefilled date, owner picker leaves out the care's own person, add and remove an owner with their toasts |
| 6. Add update | PASS: no visibility section (the "seen by whoever can open this care" line), *About* limited to the care's person, *Next check-in* prefilled with the suggestion; the moved date showed on the care |
| 7. Start care | PASS from the Care page (guidance, nothing chosen and its hint, *I'll own it*, owner picker, lands on the new care) and *Edit care*. **Not run:** from an attendance row with an observation (the seeded report had none) and the leader-private warning (admin) |
| 8. Add to care… | PASS: the sub line and move note name the kind and the person in Spanish; same-person cares first; refused with "Its people must all be on this care." after *Add*; the moved entry shows its chip and no Start/Add items. **Fixed after the run:** that error stayed on screen when another care was picked (the commit "Clear Add to care's error when another care is picked") |
| 9. Chips and dashboards | PASS: the chip on the entry page and timeline rows; *Care needing attention* above *Waiting for your reply* on For you; *Care started* rows on the timeline. The calendar panel's chip not opened |
| 10. Access | PASS: `/care/999999` is not-found. A leader without access: SKIPPED (admin) |
| Dark mode | PASS (care 1) |

**Not checked:** 390, 1024 and 1440 px (stacking, no sideways scroll); the unread divider; starting from
an observation; the leader views (non-owner buttons, the private warning, not-found as a leader without
access); *Take it*; the calendar panel's chip; failed requests (none captured). Writes made: care 2's status,
close and reopen, an owner added and removed, entry 11 and a moved call; a new care 7 "Prueba navegador
Parte 2"; cares 1, 2, 3, 6 and 7 marked read.

## Copy (Part 2)

The boards hold every string in en and es; the keys are copied from them, listed by stage as they
land. Not on a board and written here: the *Calendar* tab ("Calendar" / "Calendario"), the
`Care.errors.*` messages for the API codes above, and the "Care: {title}" chip text.

## Copy

New namespaces `CareLog` and `Care` (see "Adding UI text" in `CLAUDE.md`). The boards hold every
string in both languages; copy them from there verbatim. The main ones:

| Namespace.key | English | Español |
| --- | --- | --- |
| `Care.nav` | Care | Acompañamientos |
| `Care.title` | Care | Acompañamientos |
| `Care.eyebrow` | People we're walking with | Personas que acompañamos |
| `Care.start` | Start care | Iniciar acompañamiento |
| `Care.tabs.attention` | Needs attention | Requiere atención |
| `Care.tabs.open` | Open | Abiertos |
| `Care.tabs.unread` | Unread | Sin leer |
| `Care.tabs.prayer` | For prayer | Para orar |
| `Care.tabs.closed` | Closed | Cerrados |
| `Care.status.open` | Open | Abierto |
| `Care.status.monitoring` | Monitoring | En observación |
| `Care.status.closed` | Closed | Cerrado |
| `Care.urgent` | Urgent | Urgente |
| `Care.needsOwner` | Needs an owner | Sin responsable |
| `Care.take` | Take it | Tomarlo |
| `Care.owners` | Owners | Responsables |
| `Care.addOwner` | Add owner | Agregar responsable |
| `Care.checkIn` | Next check-in | Próxima revisión |
| `Care.overdue` | Overdue · {date} | Atrasada · {date} |
| `Care.dueToday` | Due today | Vence hoy |
| `Care.addUpdate` | Add update | Agregar novedad |
| `Care.close` | Close care | Cerrar acompañamiento |
| `Care.reopen` | Reopen | Reabrir |
| `Care.closingNote` | Closing note | Nota de cierre |
| `Care.what` | What's going on | Qué está pasando |
| `Care.updates` | Updates | Novedades |
| `Care.visibility.private` | Elders and owners | Ancianos y responsables |
| `Care.visibility.peoplesLeaders` | Elders, owners and their leaders | Ancianos, responsables y sus líderes |
| `Care.visibility.allLeaders` | All leaders | Todos los líderes |
| `Care.prayerSummary` | Prayer summary | Resumen para oración |
| `Care.attentionTitle` | Care needing attention | Acompañamientos que requieren atención |
| `Care.guide` | Write only what's needed to care well. Choose carefully who can see it. | Escribe solo lo necesario para cuidar bien. Elige con cuidado quién puede verlo. |
| `CareLog.eyebrow` | Care log | Registro de cuidado |
| `CareLog.log` | Log care | Registrar cuidado |
| `CareLog.kinds.call` | Call | Llamada |
| `CareLog.kinds.message` | Messages | Mensajes |
| `CareLog.kinds.meeting` | Meeting | Reunión |
| `CareLog.kinds.visit` | Visit | Visita |
| `CareLog.kinds.heard` | Someone told us | Nos contaron |
| `CareLog.kinds.note` | Note | Nota |
| `CareLog.planned` | Planned | Programada |
| `CareLog.record` | Record how it went | Registrar cómo fue |
| `CareLog.didntHappen` | It didn't happen | No se hizo |
| `CareLog.comingUp` | Coming up | Próximamente |
| `CareLog.visibility.leaders` | Elders and {name}'s leaders | Ancianos y líderes de {name} |
| `CareLog.visibility.private` | Elders only | Solo ancianos |
| `CareLog.errors.link` | Link your account to a member to log care. | Vincula tu cuenta a un miembro para registrar cuidado. |

## Not in this spec

- Email and push for care (rule 41), configurable check-in suggestions, categories, attachments,
  @mentions, prayer summaries on Prayer & follow-up and *Copy for WhatsApp* for them (rules 42–45).
- The person seeing anything about their own care (rule 43).

## Design review checklist

Run after each part, against the boards listed above. Record findings in the progress log.

- [ ] Every board matches in light and dark: layout, spacing, type, states.
- [ ] 1440 / 1024 / 390: nothing clipped, nothing scrolls sideways; the Care list stacks its right
      column below `md`; dialogs become bottom sheets on phones.
- [ ] No color, font, radius or shadow literals in the changed files
      (`git diff main --name-only | xargs grep -nE '#[0-9a-fA-F]{3,8}\b|rgb\('`), and no new
      `dark:` overrides a token could replace.
- [ ] Gold never carries text on a light ground; status shows a dot and a word.
- [ ] `CareIcon` is the filled hands everywhere care appears; prayer keeps the heart.
- [ ] Nothing about a care you can't open shows anywhere: lists, counts, chips, timeline.
- [ ] Focus ring visible on every control; focus after dialogs returns to the opener.
- [ ] English and Spanish both fit; no hard-coded strings (`react/jsx-no-literals` is clean).
- [ ] `pnpm lint` and `pnpm exec tsc --noEmit` pass.
