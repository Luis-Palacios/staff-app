# Group member order: custom roster ordering

Implementation spec for **Group member order** (`Groups`, `/groups/[id]`), which currently sorts members by role and name on the client and guests by name on the client:

- A **Order** / **Ordenar** button on the group members card opens an inline reorder mode for everyone in the group (leaders, co-leaders, members, and guests in a guest group).
- Each row has a drag handle (dnd-kit pointer/touch/keyboard) and accessible **Move up** / **Move down** buttons.
- **Done** / **Listo** saves the full roster order in a single `PUT /small-groups/{id}/roster-order` request; **Cancel** / **Cancelar** discards unsaved changes.
- Out of reorder mode, both the members card and the guests card preserve the API's order instead of re-sorting on the client.

**Decided:** Rules 1–12 in `../docs/specs/group-member-order.md` (no new permission — uses `smallGroups: update`; no save per drag; on `roster_changed` 409, exit reorder mode, refresh the group, and show the roster-changed message).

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

### Decisions and deviations

- Drag-and-drop library: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (first drag-and-drop library in `staff-app`, chosen for pointer, touch, and keyboard accessibility with React 19).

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

- **Entry:** **Order** / **Ordenar** button in the `GroupMembersCard` header (visible only when `!isClosed`, caller has `smallGroups: update`, and `group.members.length > 1`).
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

- Report form and saved report view (they already render the API's order).
- Families/households as data or dividers between families.
- Custom order in other lists (insights, care, prayer).

## Design review checklist

- [ ] Every board matches in light and dark: layout, spacing, type, states.
- [ ] 1440 / 1024 / 390: nothing clipped, nothing scrolls sideways.
- [ ] No color, font, radius or shadow literals in the changed files, and no new `dark:` overrides a token could replace.
- [ ] Token changes (if any) are in `tokens/`, `pnpm tokens --check` passes.
- [ ] Gold never carries text on a light ground; status shows a dot and a word.
- [ ] Focus ring visible on every control; keyboard order and focus make sense.
- [ ] English and Spanish both fit; no hard-coded strings (`react/jsx-no-literals` is clean).
- [ ] `pnpm lint`, `pnpm exec tsc --noEmit`, and `pnpm build` pass.
