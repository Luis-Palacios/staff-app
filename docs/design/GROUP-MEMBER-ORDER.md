# Group member order: custom roster ordering

Implementation spec for **Group member order** (`Groups`, `/groups/[id]`), which currently sorts members by role and name on the client and guests by name on the client:

- A **Order** / **Ordenar** button on the group members card opens an inline reorder mode for everyone in the group (leaders, co-leaders, members, and guests in a guest group).
- Each row has a drag handle (dnd-kit pointer/touch/keyboard) and accessible **Move up** / **Move down** buttons.
- **Done** / **Listo** saves the full roster order in a single `PUT /small-groups/{id}/roster-order` request; **Cancel** / **Cancelar** discards unsaved changes.
- Out of reorder mode, both the members card and the guests card preserve the API's order instead of re-sorting on the client.

**Decided:** Rules 1–12 in the workspace spec `../../../docs/specs/group-member-order.md` (no new permission — uses `smallGroups: update`; no save per drag; on `roster_changed` 409, exit reorder mode, refresh the group, and show the roster-changed message).

**Depends on the API:** `membership-management/docs/GROUP-MEMBER-ORDER-API-HANDOFF.md` (**done**, merged on `main` at `393c182`).

Work through it **stage by stage**, one reviewable commit per stage, on the **`feature/group-member-order`** branch. Each stage must lint (`pnpm lint`), type-check (`pnpm exec tsc --noEmit`) and work in light and dark, at 1440 / 1024 / 390, in English and Spanish, before the next one starts. After each stage, write a short summary of what changed and anything that differs from the canvas in the progress log below.

- **Design (source of truth for look):** [Staff App canvas](https://claude.ai/artifact/PLs9gdHVcigkRSAWJrsKs1), page "Groups".
- **Boards:** `GroupDetail-Reorder` (desktop, light, EN), `GroupDetail-Reorder-Phone-Dark-ES` (390 px, dark, ES).

## Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| Handoff written | ✅ | `f7abeca` |
| 1. Dependencies, API types, client, server action & error handling | ✅ | `78f5e89` |
| 2. i18n copy & preserve API order in members/guests cards | ✅ | `5fb656e` |
| 3. Reorder mode UI (dnd-kit, keyboard/button controls, guest groups, responsive & a11y) | ✅ | `2d689b8` |
| Review fixes (guard header actions on `!isClosed`, `text-foreground`) | ✅ | `915d39f` |
| PR #132 review fixes (localized dnd-kit a11y, edge focus + live announcements, shared `ROLE_BADGE`, `useId()`) | ✅ | `cde4980` |
| Follow-up (`fix/group-member-order-guest-reports`): guest group report form in one list, in the group's order; *Order* on the guests card too | ✅ | (this commit) |

### Browser checks (Dec 6, 2026 — Chrome DevTools, local stack)

Verified against `http://localhost:3001` (`auth-server :5000`, `membership-management :8000`, `staff-app :3001` on `feature/group-member-order`, signed in as Elder):

- **Active regular group (`/groups/1`, EN, Light, 1440px):** `PASS` — **Order** button in header; hint `"Drag people into the order you fill your reports in."`, header **Cancel**/**Done**, sortable drag handles, **Move {name} up**/**Move {name} down** with edge buttons disabled; **Cancel** reverts order without saving.
- **Save & persistence (`/groups/1` & `/groups/reports/new?groupId=1`, EN, Light, 1440px):** `PASS` — **Done** shows `"Order saved."`, persists across reload, and matches attendance roster order in the new report form.
- **Tablet layout (`/groups/1`, EN, Light, 1024px):** `PASS` — header buttons and all rows fit cleanly, zero horizontal overflow.
- **Phone layout (`/groups/1`, ES, Dark, 390px):** `PASS` — **Ordenar**, hint `"Arrastra a las personas en el orden en que llenas tus reportes."`, `"Subir a {name}"` / `"Bajar a {name}"`, **Cancelar**/**Listo** in sticky bottom bar, zero horizontal overflow, toast `"Orden guardado."`.
- **Guest group (`/groups/7`, ES, Dark, 390px & 1440px):** `PASS` — separate **Invitados** / **Líderes y miembros** cards out of reorder mode; **Ordenar** hides **Invitados** and unifies all 8 people with **Invitado** badges; interleaved member/guest order persisted across reload.
- **Console errors / failed requests:** None.
- **Not checked (`SKIPPED`):** Closed group (0 closed groups in local DB); viewer without `smallGroups: update` (only signed-in Elder account tested).

### Decisions and deviations

- Drag-and-drop library: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (first drag-and-drop library in `staff-app`, chosen for pointer, touch, and keyboard accessibility with React 19).
- **Guest group report form (follow-up, Dec 7, 2026):** the form used to show a guest group's guests
  first (`guestsFirst`) in a *Guests* block and then a *Leaders and members* block, which split a
  family of guests and members. It now lists everyone in one list in the API's order, in the quick
  list, the review, edit and one person at a time. A guest's row carries a *Guest* / *Invitado* tag
  (`GuestsBadge`, `ReportForm.guestTag`) next to the name; *Someone new came* sits below the list.
  `ReportForm.guestsBlock`, `membersBlock` and `noGuestsYet` were removed. The group page keeps its two
  cards (rule 10). The canvas board `ReportFormGuests` still shows the two blocks.
- **Order on the guests card (follow-up, Dec 7, 2026):** a guest group's *Guests* card also has
  *Order* / *Ordenar*, before *Add a guest*. It opens the same reorder mode as the members card's
  (`GroupRosterSection` holds the state; `canReorderGroup` in `group-members-card.tsx` is the one
  visibility check), and the members card resets its draft whenever reorder mode starts. Not on the
  canvas yet.

## Token changes

None. Uses existing semantic tokens (`--surface`, `--surface-secondary`, `--border`, `--separator`, `--accent`, `--accent-foreground`, `--accent-soft`, `--accent-soft-foreground`, `--heading`, `--muted`, `--shadow-float`, etc.).

## The API

- `GET /small-groups/{small_group_id}`: `members` array already returns `member` and `guest` rows in the unified custom order.
- `PUT /small-groups/{small_group_id}/roster-order`:
  - Permission: `smallGroups: update` (group-scoped; 404 outside scope), rate limit `30/minute`.
  - Request: `{ "people": [{ "type": "member", "id": 12 }, { "type": "guest", "id": 4 }] }` (0-based dense order of all active people in the group).
  - 200: `SmallGroupDetailSchema` in the new order.
  - 409 closed: `"This small group is closed."` → `errors.closed`.
  - 409 roster changed: `CodedHTTPError(409, "The group's people changed.", "roster_changed")` → exit reorder mode, `router.refresh()`, show `GroupMembers.errors.rosterChanged`.

## Stage 3: Group detail reorder mode (`/groups/[id]`)

**Files:** `app/(app)/groups/[id]/page.tsx`, `app/(app)/groups/[id]/_components/group-roster-section.tsx`, `app/(app)/groups/[id]/_components/group-members-card.tsx`, `app/(app)/groups/[id]/_components/group-guests-card.tsx`, `app/(app)/groups/[id]/_components/reorder-roster-list.tsx`.

### Reorder mode

- **Entry:** **Order** / **Ordenar** button in the `GroupMembersCard` header, and in a guest group also in the `GroupGuestsCard` header (visible only when `!isClosed`, caller has `smallGroups: update`, and `group.members.length > 1`: `canReorderGroup`).
- **Guest groups:** Out of reorder mode, `GroupGuestsCard` and `GroupMembersCard` each render their own people in the API's relative order. In reorder mode, `GroupGuestsCard` is hidden and `GroupMembersCard` renders the unified `group.members` list (members + guests).
- **Header & footer actions:**
  - Desktop (`sm` and up): **Cancel** / **Cancelar** and **Done** / **Listo** in the card header.
  - Phone (`< sm`): sticky bottom bar inside the card with full-width **Cancel** and **Done** buttons.
- **Rows:**
  - Drag handle (`touch-none`, `cursor-grab` / `cursor-grabbing`), `InitialsAvatar`, name + subtitle (desktop: joined date; phone: role or guest label), desktop `StatusBadge` (role or guest), and **Move up** / **Move down** icon buttons (`36px` on `sm+`, `44px` on `< sm`).
  - Lifted/dragging row uses semantic surface elevation, `rounded-xl`, `ring-2 ring-accent`, and shadow.

## Copy

| Namespace.key | English | Español |
| --- | --- | --- |
| `GroupMembers.order` | Order | Ordenar |
| `GroupMembers.done` | Done | Listo |
| `GroupMembers.cancelOrder` | Cancel | Cancelar |
| `GroupMembers.reorderHint` | Drag people into the order you fill your reports in. | Arrastra a las personas en el orden en que llenas tus reportes. |
| `GroupMembers.moveUp` | Move {name} up | Subir a {name} |
| `GroupMembers.moveDown` | Move {name} down | Bajar a {name} |
| `GroupMembers.guestBadge` | Guest | Invitado |
| `GroupMembers.toasts.orderSaved` | Order saved. | Orden guardado. |
| `GroupMembers.errors.rosterChanged` | Someone joined or left this group while you were ordering. Here’s the current list. | Alguien entró o salió de este grupo mientras ordenabas. Esta es la lista actual. |

## Not in this spec

- Saved report view (it already renders the API's order). The report form also renders it, except a
  guest group's form, which put guests first until the follow-up above.
- Families/households as data or dividers between families.
- Custom order in other lists (insights, care, prayer).

## Design review checklist

- [x] Every board matches in light and dark: layout, spacing, type, states.
- [x] 1440 / 1024 / 390: nothing clipped, nothing scrolls sideways.
- [x] No color, font, radius or shadow literals in the changed files, and no new `dark:` overrides a token could replace.
- [x] Token changes (if any) are in `tokens/`, `pnpm tokens --check` passes.
- [x] Gold never carries text on a light ground; status shows a dot and a word.
- [x] Focus ring visible on every control; keyboard order and focus make sense.
- [x] English and Spanish both fit; no hard-coded strings (`react/jsx-no-literals` is clean).
- [x] `pnpm lint`, `pnpm exec tsc --noEmit`, and `pnpm build` pass.
