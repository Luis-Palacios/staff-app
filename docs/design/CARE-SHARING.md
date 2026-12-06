# Care sharing with the elders (Part 1): share, seen, notifications, preferences

Implementation spec for **Care sharing with the elders (Part 1)** across the care log entry page (`/care-log/[id]`), care log forms (standalone, *Record how it went*, and the report editor's queued *Log care* form), timeline/calendar marks, in-app notifications, and My profile notification preferences.

**Decided** (cross-repo spec `../../docs/specs/care-sharing.md`, rules 1–15, 29):

- Words: **Share with the elders** / **Compartir con los ancianos**, **Let the elders know** / **Avisar a los ancianos**, **Seen by · Not yet** / **Visto por · Aún no**. Spanish uses *tú*.
- Only `done` entries can be shared, once per entry, by the author or a participant with `careLog: create` and a linked member.
- When `features.careLogSharing` is false (from `GET /me`), no share UI or checkbox is shown.
- Opening `/care-log/[id]` when `entry.share` is non-null calls `POST /care-log/{id}/seen` once per page view.
- `recipients` in the *Shared with the elders* card are shown only to the sharer and the recipients; everyone else sees only the *"Shared with the elders by {name} · {date}"* line.
- Lock-screen rule: notifications carry only the sharer's name, the entry's kind, and its date.

**Depends on the API:** `membership-management` Part 1 and `auth-server` Part 1 (already merged to `main`).

Work through it **stage by stage**, one reviewable commit per stage, on the **`feature/care-sharing`** branch. Each stage must lint (`pnpm lint`), type-check (`pnpm exec tsc --noEmit`) and work in light and dark, at 1440 / 1024 / 390, in English and Spanish, before the next one starts.

- **Design (source of truth for look):** [Staff App canvas](https://claude.ai/artifact/PLs9gdHVcigkRSAWJrsKs1), page **"Care"**, row **"Sharing"**.
- **Boards:**
  - `CareLogEntry-Share`, `CareLogEntry-Share-Dialog`, `CareLogEntry-Share-Pending`, `CareLogEntry-Shared`, `CareLogEntry-Shared-Elder`, `CareLogEntry-Shared-Other`, `CareLogEntry-Shared-Phone-Dark-ES`
  - `CareLog-Share`, `CareLog-Share-Planned`, `CareLog-Complete-Share`
  - `ReportForm-Care-Share-Form`, `ReportForm-Care-Share-Queued`
  - `CareCalendar-Entry-Shared`, `PersonTimeline-Care-Shared`
  - `Notifications-CareShared`, `Notifications-CareShared-Phone-Dark-ES`
  - `MyProfile-CareShare`

## Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| 1. API client, types, error mapping, and server actions | ✅ | `3a1f54c` |
| 2. Entry page: Share action, confirmation dialog, Shared card, Seen by, and `POST .../seen` | ✅ | `741f8a1` |
| 3. Forms & marks: *Let the elders know* checkbox in 3 forms + *Shared with the elders* mark | ✅ | `8d309b8` |
| 4. Notifications & My profile: `care-log.shared` row + `careLogShare` preference row | ✅ | `48a8498` |
| 5. Verification (`tsc`, `lint`, `build`) | ✅ | `43548c5` |
| Review fixes (Part 1): weekday in notification date, in-care share checkbox, `router.refresh()` on unseen open, share `not_done` copy | ✅ | `9839e6d` |
| PR #130 review fixes (Part 1): gate report chip share text & `showShare` on `careLogSharing` + linked member, `reportSharingDisabled` submit error, `chipAriaShare`, pending share polling + deferred seen mark, refresh on `already_shared`/`sharing_disabled`, 404 → `noteGone`, `InitialsAvatar` reuse, drop unused `careDraftReasons.sharing_disabled` | ✅ | the commit "fix(care-sharing): address PR #130 review findings" |

### Browser checks

Verified locally in Chrome (`http://localhost:3001`, `CARE_LOG_SHARE_NOTIFICATIONS_ENABLED=True` in `membership-management/.env`, signed in as Admin with `careLog: all`) — **PASS**, 0 console errors, 0 failed requests:

- **Log care form checkbox** (`/care/calendar` @ 1440): *Let the elders know* unchecked by default on *It happened*, hidden on *It’s planned*; saving unchecked shows *"Care logged"*, saving checked shows *"Care logged · shared with the elders"*.
- **Entry page** (`/care-log/14` @ 1440, 1024, 390, EN light + ES dark): *Share with the elders* button, confirmation dialog, toast *"Shared with the elders."*, card *"Shared with the elders by Lesbia Cruz Hernández (you) · Dec 5"* / *"Compartido con los ancianos por Lesbia Cruz Hernández (tú) · 5 dic"*, **Seen by** / **Not yet** (**Visto por** / **Aún no**) with resolved recipient (*Freddy Sequeira Reyes*) persisting on reload, no horizontal overflow.
- **Timeline & Calendar marks** (`/guests/6/timeline`, `/care/calendar` @ 1440): small *Compartido con los ancianos* mark renders with no seen list and no brand violations.
- **My profile** (`/users/me` @ 1440): *Cuidado compartido con los ancianos* row (Email + Push switches) toggles, persists on reload, and restores cleanly.
- **Notifications** (`/notifications` & bell popover @ 1440): renders cleanly with no errors (sharer doesn't receive own share per rule 9).
- **Report editor queued chip** (`/groups/reports/145/edit` @ 1440): *Avisar a los ancianos* checkbox in *Registrar cuidado* dialog; queued chip displays *"Llamada · vie 4 dic · se avisará a los ancianos"* (discarded without submitting).
- **Other-elder check** (`luisz54+reyes@hotmail.com` / Freddy Sequeira Reyes @ 1440 & 390, EN & ES):
  - `/notifications` & bell popover: unread `care-log.shared` row with gold unread dot and paper-airplane icon — EN *"Lesbia Cruz Hernández shared with the elders"* / *"Call · Sat, Dec 5"*, ES *"Lesbia Cruz Hernández compartió con los ancianos"* / *"Llamada · sáb 5 dic"*.
  - Opening `/notifications/open/2` → `/care-log/14` immediately updated *Seen by* without manual reload: **Seen by** → *"Freddy Sequeira Reyes (you)"* / *"Opened Dec 5"*, **Not yet** → *"Everyone has opened it."* (ES: **Visto por** → *"Freddy Sequeira Reyes (tú)"* / *"Lo abrió el 5 dic"*, **Aún no** → *"Todos lo abrieron."*), persisted on reload, no horizontal overflow at narrow width, and marked the notification read.
- **Not checked:** hiding the My profile row for a user without `careLog: all`.

### Decisions and deviations

- None. Reused existing `ConfirmDialog`, `SettingSwitch`, `GridRow`, `useFeatures()`, and `notifyNotificationsChanged()` patterns.

## Token changes

None. Uses existing semantic tokens (`--accent`, `--accent-soft`, `--surface`, `--line`, `--muted`, etc.).

## The API

- `GET /me`: `features.careLogSharing: boolean`
- `POST /care-log/{id}/share` → 201 `CareLogShareSchema` (`{ sharedBy: { memberId, name }, sharedAt, recipientsPending, recipients: { memberId, name, seenAt }[] | null }`). Errors: 404 `sharing_disabled`, 403 `not_on_entry`, 409 `already_shared`, 409 `link_member`, 422 `not_done`.
- `POST /care-log/{id}/seen` → 204.
- `CareLogEntrySchema` gains `share: CareLogShareSchema | null` and `canShare: boolean`.
- `POST /care-log`, `POST /care-log/{id}/complete`, and report care draft create/update accept `shareWithElders?: boolean`; `ReportCareDraftSchema` includes `shareWithElders: boolean`. Report submit can return 422 `sharing_disabled`.
- `GET/PUT /me/notification-preferences`: key `careLogShare` in `email`, `available`, `push`, `availablePush`.
- In-app notification template `care-log.shared` with `data: { actorName, kind, occurredOn, reason: "elder" }`, `path: "/care-log/{id}"`.

---

# Part 2: conversations on care log entries

Implementation spec for **Care sharing Part 2: conversations on care log entries** across the care log entry page (`/care-log/[id]`), share dialog and *Let the elders know* forms (optional message to the elders), *Add to care* refusal (`has_conversation`), timeline/calendar `{n} comments` links, the Conversations inbox & dashboard *Needs my reply*, in-app notifications (`care-log-conversation.new` / `.reply`), and My profile's *Care conversations* row.

**Decided** (cross-repo spec `../../docs/specs/care-sharing.md`, rules 16–29):

- Words: **Conversation** / **Conversación**, **What would you like them to know or answer?** / **¿Qué quieres que sepan o respondan?**. Spanish uses *tú*.
- One thread per done entry not inside a care (`entry.careCase == null`). Moving an entry with a conversation into a care is refused (`409 has_conversation`).
- Anyone who sees the entry reads the thread; anyone who reads it with `careLog: create` and a linked member can comment (`409 link_member` otherwise). Any reader with `careLog: view` + linked member can resolve/reopen.
- Share dialog and *Let the elders know* checkbox reveal an optional message field (≤ 4000, hidden inside a care). Only send `shareMessage` when `shareWithElders` is checked.
- Inbox row keys must include kind (`care-${id}` vs `report-${id}`) because care and report threads can share numeric IDs. Care thread actions (`read`, `resolve`, `reopen`) route to `/care-log-conversations/{id}/…`.
- Users with `careLog: view` (even without report permissions) can access `/conversations`, see the sidebar badge/dot, and see dashboard *Needs my reply*.
- Lock-screen rule: `care-log-conversation.new` and `.reply` notifications carry only actor name, kind, and date — never comment text or people names.

**Depends on the API:** `membership-management` PR #91 and `auth-server` PR #45 (already merged to `main`).

- **Design (source of truth for look):** [Staff App canvas](https://claude.ai/artifact/PLs9gdHVcigkRSAWJrsKs1), page **"Care"**, row **"Entry conversation"**.
- **Boards:**
  - `CareLogEntry-Conversation-New`, `CareLogEntry-Conversation-Leader`, `CareLogEntry-Conversation-Elder`, `CareLogEntry-Conversation-Resolved`, `CareLogEntry-Conversation-Phone-Dark-ES`
  - `CareLogEntry-Share-Message`, `CareLog-Share-Message`, `AddToCare-Entry-Blocked`
  - `CareCalendar-Entry-Comments`, `PersonTimeline-Care-Comments`
  - `Conversations-Care`, `Conversations-Care-Phone`
  - `Notifications-CareConversation`, `Notifications-CareConversation-Phone-Dark-ES`
  - `MyProfile-CareConversations`

## Part 2 Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| 1. API client, types, error mapping, and server actions | ✅ | `a07ccbf` |
| 2. Entry page, share message, *Add to care* refusal, and timeline/calendar comment counts | ✅ | `9df772d` |
| 3. Conversations inbox, sidebar badge/dot, and dashboard *Needs my reply* | ✅ | `d43114c` |
| 4. Notifications (`care-log-conversation.*`) & My profile (`careLogConversation`) | ✅ | `90882cf` |
| 5. Verification (`tsc`, `lint`, `build`) | ✅ | `be3f6e3` |
| Review fixes (Part 2): sync `CareLogConversationCard` `initialThread` on `router.refresh()`, gate `reportConversation` preferences/actions on `canSeeReportConversationsInbox`, revalidate `/conversations` on create/complete with `shareMessage` | ✅ | `f12f02c` |
| Browser-check fix (Part 2): `ConfirmDialog` body wrapper `<p>` → `<div>` to avoid React DOM-nesting errors with share message textarea | ✅ | `0ffb4c9` |
| PR #131 review fixes (Part 2): gate composer on `canComment && linked` with unlinked profile hint, preserve `ShareEntryButton` message on failure, revalidate `/conversations` + dashboards on care/report submit | ✅ | `HEAD` |

### Part 2 Browser checks

Verified locally in Chrome (`http://localhost:3001`, `CARE_LOG_SHARE_NOTIFICATIONS_ENABLED=True`, `CARE_LOG_CONVERSATION_NOTIFICATIONS_ENABLED=True`, `IN_APP_NOTIFICATIONS_ENABLED=True` in `membership-management/.env`, signed in as Elder / Freddy Sequeira Reyes) — **PASS**, 0 console errors, 0 failed requests:

- **Log care form share message** (`/care/calendar` @ 1440, EN light & ES dark): *Let the elders know* / *Avisar a los ancianos* reveals *"What would you like them to know or answer?"* / *"¿Qué quieres que sepan o respondan?"* (`0 / 4000`); hides when switching to *It’s planned* / *Está programada*; saving done entry (`/care-log/16`) with message creates, shares, and starts conversation with 1 comment.
- **Entry conversation card & Share dialog message** (`/care-log/16`, `/care-log/17`, `/care-log/18` @ 1440, 1024, 390, EN light & ES dark): unshared done entry shows *"No conversation yet"* / *"Aún no hay conversación"* and *"Start conversation"* / *"Iniciar conversación"*; *Share with the elders?* dialog shows optional message field (`0 / 4000`) and sharing with a message immediately renders the new thread without full reload; re-verified after `0ffb4c9` (`ConfirmDialog` `<div>` wrapper) with 0 console errors. Reply, edit (*"· edited"*), delete (*"Comment deleted · Dec 5"*), *Resolve* / *Resolver* and *Reopen* / *Reabrir* all work; no horizontal overflow or brand-rule violations at 1024 / 390 dark ES.
- **Add to care refusal** (`/care-log/16` @ 1440): dialog opens cleanly (*"There is no open care you can add this to."* with *Add to care* disabled); cancelled.
- **Timeline & Calendar comment counts** (`/care/calendar?view=agenda`, `/members/17/timeline` @ 1440, EN & ES): *"1 comment"* / *"1 comentario"* links to `/care-log/[id]#conversation`.
- **Conversations inbox & Dashboard *Waiting for your reply*** (`/conversations`, `/` @ 1440 & 390, EN & ES): care rows render kind icon tile, *"{Kind} · {date}"*, person name, and *"Care log"* / *"Registro de cuidado"* linking to `/care-log/[id]#conversation`; all 4 tabs switch with 0 console errors (no key collisions); dashboard renders cleanly; no horizontal overflow at 390 dark ES.
- **Notifications & My profile** (`/notifications`, bell popover, `/users/me` @ 1440 & 390, EN & ES): notifications load cleanly; `/users/me` *"Care conversations"* / *"Conversaciones de cuidado"* Email & Push toggles persist across reload and restore cleanly.
- **Report editor queued *Log care* form** (`/groups/reports/82/edit` @ 1440, EN): checking *Let the elders know* reveals the optional message field (`0 / 4000`); cancelled without submitting.
- **Not checked:** open-care selection refusal copy (*"Entries with a conversation can't be moved into a care."*) — local DB had 0 open cares; incoming `care-log-conversation.*` notification rows — signed-in account authored the test comments; other user roles (no sign-out/switch).

### Part 2 Decisions and deviations

- None. Reused `ConversationComment`, `ConversationComposer`, `StatusBadge`, `SettingSwitch`, `GridRow`. `ConfirmDialog` body wrapper switched from `<p>` to `<div>` (`0ffb4c9`) so block children (like the share message field) do not violate HTML nesting.
