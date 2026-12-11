# Multi-tenancy: the church from the session, the Users page as the church's people

Implementation spec for the staff-app side of **multi-tenancy** (step 5 of
`../docs/specs/multi-tenancy.md`, in the workspace folder `members-management/docs/specs/`). The
cross-repo spec holds the rules (*rule N* below) and the contracts; this file is what changes here.
`MINISTRY-CHURCH-CONTEXT.md` is the earlier switcher work this extends.

- The shell's ministry and church, and the switcher, come from the session (`church`, `churches`)
  instead of `siteConfig`; the `ekk_church` cookie is gone.
- `?church=<id>` on a link (email, push) switches church first, then drops the parameter.
- A signed-in user with no church sees the no-church page and nothing else.
- Church settings (time zone, features) come from `GET /me`; `CHURCH_TIMEZONE` is gone.
- **Users** is the current church's people: members (roles, remove) and open invitations. Banning
  is a platform action.
- Inviting uses better-auth organization invitations with one or more roles; accepting an
  invitation is a signed-in step.

**Decided:** everything in the spec's *Rules* 3, 5, 6, 9-16 and *Contracts > staff-app* and *Copy*.
Nothing to reopen.

**Depends on the API:** auth-server `docs/MULTI-TENANCY-HANDOFF.md` (*For the other repos >
staff-app*) and membership-management `docs/MULTI-TENANCY-API-HANDOFF.md`. Both are merged on
`main`; both must run locally (and auth-server's migration script must have been run on the local
database, see *Local data*). Types are hand-written here.

Work through it **stage by stage**, one reviewable commit per stage, on the
**`feature/multi-tenancy`** branch. Each stage must lint (`pnpm lint`), type-check
(`pnpm exec tsc --noEmit`) and build (`pnpm build`) before the next one starts.

- **Design (source of truth for look):** [Staff App canvas](https://claude.ai/artifact/PLs9gdHVcigkRSAWJrsKs1),
  page "Multi-tenancy" (`design-canvas/project/`).
- **Boards:** `Users` (tweak `view=church`) and `Users-Church*` (list, menu, invite, roles, remove,
  platform admin, phone, tablet, Spanish, dark), `ChurchRolesField`, `RolesField-*`,
  `ChurchDialog`, `NoChurch*`, `AcceptInvite*`, `Sidebar` (tweaks `church`, `menu`),
  `ChurchSwitcher-*` (menu, toast, phone, tablet).

## Progress (handoff log)

| Stage | Status | Commit |
| --- | --- | --- |
| 1. Auth client, session shape, permissions, no-church gating | [x] | `2a2df89` |
| 2. Church context from the session, switcher, `?church=`, cookie removal | [x] | `7a59ed8` |
| 3. `/me` types, time zone helper, 403 / 409 handling | [x] | `38e5961` |
| 4. The no-church page | [x] | `afb4fc0` |
| 5. Users page: members, invitations, roles, remove, platform ban | [x] | `0a76848` (with stage 6) |
| 6. Invite from a member, accept invite | [x] | `0a76848`, together with stage 5: removing `better-invite` from the auth client and the old invite helpers broke the member pages and `/accept-invite` at compile time, and the build must pass per commit |
| 7. Push, service worker and notification links | [x] | `fa12ca4` |
| 8. Cleanup and docs | [x] | `2def173` |

Stages 5 and 6 are `0a76848`. Review fixes follow in `fix(multi-tenancy): review fixes` (see
*Review fixes* below).

### Review fixes

1. **Switch on a list page kept the old church.** `switchChurch` now checks membership with an
   uncached `getSession` (so nothing in the request is cached under the old church), no longer calls
   `revalidatePath` (the action's own re-render still sees the old session), and the menu always
   follows with a fresh request: `router.push(next)` or `router.refresh()`.
2. **Deactivating a linked member removes their user from this church** (`organization.removeMember`,
   `member: delete`; account and other churches stay) instead of banning. Dialog line *"{name} loses
   access to {church}"*; shown only with `member: delete` and when the user is in the church. If
   auth-server refuses (an elder removing a church admin, `YOU_CANNOT_MANAGE_ADMIN_ACCOUNTS`) the
   member **stays deactivated** and the toast says the account could not be removed
   (`inactiveRemoveFailed`); someone who can may remove them from Users. Ban is gone from
   deactivation and reactivation; platform admins ban from Users. The Account card shows *No longer
   in this church* with *Invite again…* (the existing invite dialog), and *still a member* on an
   inactive member whose user is still in the church; the ban chip only for a platform admin.
   Reactivating says how to invite them again (copy invented, `ReactivateMemberDialog.inviteAgainHint`).
   **Members banned before the migration with "Member marked inactive": a platform admin unbans them
   from Users (no code).**
3. Account actions map `error.body.code` through `AuthErrors` (server-side `getTranslations`, shared
   `lib/auth/auth-error-keys.ts`); the dead `userExists` branch is gone; no empty error.
4. No `"UTC"` fallback: if `GET /me` fails for any reason other than 403/409 the layout throws to
   `app/error.tsx`; the time zone is `null` only on the blocked-church screen.
5. The no-church page lists the user's open invitations (`organization.list-user-invitations`) with
   *Accept* (church name and roles). Copy is invented (`NeedsRolePage.invitationsTitle`, `accept`,
   `acceptAria`). Passing the return path through email verification was not done: it needs
   auth-server's verification email `callbackURL`, which this app doesn't control.
6. Error codes mapped: update/delete member, invite users, invite with role, cancel invitation,
   email verification before accepting (`verifyEmailFirst`, invented copy).
7. *Remove from church* only with `member: delete`.
8. The accept effect is guarded with a ref (strict mode).
9. `?church=` of a church the user isn't in is stripped by a redirect (no switch, no toast).
10. Stale comments fixed; the roles help text is the select's `Description`; Spanish *Banned* is
    *Bloqueado* everywhere.
11. Progress log uses `[x]`.

PR review fixes (`fix(multi-tenancy): PR review fixes`):

- `proxy.ts`: `x-forwarded-host` / `x-forwarded-proto` take the first value of a comma list;
  `?church=` is handled only for GET, never for prefetches (`next-router-prefetch`, `purpose` /
  `sec-purpose` prefetch) or server action POSTs.
- `(app)/layout.tsx`: `getMe()` starts with the other reads (settled into a value, thrown only where
  it is read), so the four requests run in parallel; a failed `/me` still throws to the error page.
- Member Account actions: invite and invite-again need `invitation: create`, cancel needs
  `invitation: cancel`, on top of `canManageLinks`.
- A linked member whose user isn't in the church now looks up an open invitation to the member's
  email: if one is pending, the pending state with cancel shows instead of *Invite again…*.
- The Roles field's selected chips use `RoleBadge` (unknown roles shown as sent).
- Removed the unused `churchName` prop of `ChurchUsers`.

Invite dialogs default to User (`fix(multi-tenancy): invite dialogs default to User`): the member
invite dialog, the Users page invite and the add-member invite now open with *User* selected (the
hint says "Defaults to User"); the field stays editable.

Church switch from a detail page (workspace commit `8c7c2c9`): now `window.location.assign(next)`,
because `router.refresh()` right after `router.push()` cancelled the push. This supersedes the
push + refresh described below.

Admin browser check fixes (`fix(multi-tenancy): admin browser check fixes`):

- Switching from a detail page: `router.push(list)` then `router.refresh()`. `push` alone reuses the
  cached `(app)` layout (the rail's church card); the refresh re-reads it. Kept as push + refresh
  (soft, keeps scroll/state) rather than a full navigation.
- *Invite again…* shows on an active, linked member whose user isn't in the church, no longer
  gated on the member having an email (a removed user's email isn't readable by an elder, so the
  dialog opens with the member's email if any, editable). While inactive there is no button: the
  card text says to reactivate first.
- The inactive banner (en/es) says they have no access to the church instead of "can't sign in".
- Inviting an existing member's email: both paths map `USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION`
  to `AuthErrors.alreadyMember` (Users invite via `useAuthErrorMessage` on `error.code`; member
  invite via `failure()` on `error.body.code`). Verified by reading the code, no change.
- Gold eyebrows ("USUARIO", "CUENTA", ...) are `DetailCardHeading` (shared, predates this branch),
  which uses the `text-eyebrow` token (gold-800 on light, the brand rule's choice). Left as is.

Browser check fixes (`fix(multi-tenancy): browser check fixes`):

- The Roles field offers every church role, including `user` (*User* / *Usuario*), in the Users
  page menu, the Users invite and both member invite dialogs (`ASSIGNABLE_ROLES`); current roles
  were already pre-selected and now show `user`. `toOrgRoles` is a plain cast, so `user` passes
  through to auth-server.
- `MemberDangerZone`-style English text for *Mark as inactive* now says they "lose access to the
  church" (matches es). No other deactivation copy claimed sign-in was turned off.
- The Users list name links to `/users/<id>` (table and cards): the design board (`Users.dc.html`)
  shows the name as a link to `UserDetail`.

### Browser checks (2026-12-11, local, `browser-verifier`)

Local data: ministry `vida-nueva` and church *Vida Nueva León* (`pnpm cli create-ministry` /
`create-church` in auth-server), the platform admin added as its admin, member 42 linked to
`udot-user@example.test`. Chrome's viewport stopped at 1003–1152 px, so 1440, 1024 and the phone width
were checked in same-origin iframes (mostly `/users` and `/members`); real-window checks at 1152.

| Check | Account | Result |
| --- | --- | --- |
| No switcher with one church | elder | PASS |
| Users page: title, description, *You*, table / cards, filter (en/es) | elder, admin | PASS |
| Admin rows without actions for an elder; no ban items | elder | PASS |
| Roles field: Admin disabled with "Only church admins can give this role." / es; help tied by `aria-describedby` | elder | PASS |
| Remove dialog text (cancelled) | elder, admin | PASS |
| Account menu, My profile roles (both churches) | elder, admin | PASS |
| Staff dashboard: *Open invites*, no *Waiting for a role* | elder, admin | PASS |
| Switcher grouped by ministry (rail and drawer) | admin | PASS |
| Switch on a list page | admin | PASS |
| Switch on a detail page (`/members/42`, `/users/<id>`) | admin | FAIL twice (stale rail; then no navigation) → PASS after `8c7c2c9` |
| `?church=` links: toast, no toast when current, unknown id dropped | admin | PASS |
| Invite and cancel (`lrpalaciosdev+mt1@gmail.com`, two roles) | admin | PASS |
| Invite an existing member → "Esa persona ya es parte de esta iglesia." | admin (by hand) | PASS |
| Change roles (*User* pre-selected, add / remove *Deacon*) | admin | PASS |
| Deactivate member 42: dialog "…loses access to Petra Managua", user removed from the church, banner "…no tiene acceso a la iglesia…" | admin | FAIL (stale banner, no *Invite again*) → PASS after `906df2f` |
| Reactivate: *Invite again…* opens the invite dialog (cancelled) | admin | PASS |
| Platform admin ban items (not clicked) | admin | PASS |
| Console errors | all | none |

After the PR review fixes (`5f4af0b`), a read-only re-check passed: `?church=` links still switch with the
toast (en/es) and an unknown id is dropped; hovering nav links and browsing never changed the church;
dashboard, members, member 42, users, my profile and groups load with the rail counts; *Usuario*
pre-selected and shown as a badge in Change roles and Invite. Not covered: the pending-invitation state on a
member's Account card (needs a new invitation to a member with an email on file).

Not checked: the no-church page and its invitation list, accepting an invitation (new and existing
account), a deacon's 404 on `/users`, a removed user's next request, the *Bloqueado* chip (no banned
user), comma-joined roles, push click (C17), real 1440 / 1024 / phone windows, failed requests outside
`/users` (network capture empty or capped).

### Decisions and deviations

- **`?church=` is handled in `proxy.ts`**, not in a page: it switches church server-to-server
  (`organization/set-active`), redirects to the same URL without the parameter and leaves a short
  flash cookie (`ekk_church_switched`) that `ChurchSwitchedToast` shows once. An id not in the
  session's `churches` leaves the URL alone (no switch).
- **Church switch** from the rail menu is a server action (`switch-church.ts`) that calls set-active
  and revalidates the layout; the menu groups churches by ministry when there is more than one.
- **Time zone** comes from `GET /me` (`church.timezone`): `getChurchTimeZone()` in
  `lib/church-time.ts`; every helper takes it as its first argument. `CHURCH_TIMEZONE` is gone from
  the env (staff-app infra can drop it).
- **No-church page** lives in its own route group, `app/(no-church)/needs-role`, at the same URL.
- **`ChurchBlocked`** (403 `no_active_church`, 409 `church_not_set_up` from `/me`) has copy that the
  spec did not give (`ChurchBlocked.*`); please review it.
- **Roles field** is a HeroUI multi-select (`Select` with `selectionMode="multiple"`) showing the
  chosen roles as chips, not a searchable combobox (four fixed options).
- **Stages 5 and 6 share a commit** because removing `better-invite` from the auth client broke the
  member Account card, invite dialog and `/accept-invite` at compile time.
- **Member pages** read the church's people (`member: update`) and invitations (`invitation: create`)
  from auth-server instead of the admin user list. A caller without them sees *No account* where it
  would be *Invited*, and no suggested user.
- **Ban is platform-admin only** everywhere. Deactivating a member now bans their user only when the
  actor is a platform admin; otherwise sign-in stays on and no failure is shown. The ban state
  (`Banned` chip, sign-in-off text) is only known to a platform admin. Open question for the spec
  owner: should an elder deactivating a member also stop their sign-in some other way?
- **Accept invite** cannot show the church or the roles before the visitor is a member (no
  `getInvitation`; recorded under *Not in this spec*). After creating an account the visitor must
  verify the email and then open the invitation link again; sign-in and sign-up carry
  `next=/accept-invite?...` (`/accept-invite` is a valid return path now).
- **Staff dashboard** lost *Waiting for a role* and the *Needs your attention* card (nobody waits for
  a role any more); it keeps *Open invites*, linking to Users.
- **`/users/[id]`** shows the person in this church (roles, joined, ban state for a platform admin)
  and the member link card; roles and removal are on the list.
- **Role names** in the Roles field are fixed (`ASSIGNABLE_ROLES`); the better-auth client is not
  given our access control, so roles are cast (`toOrgRoles`) and the server validates them.

## The contracts this app reads

**Session** (`GET /api/auth/get-session`, server side `getSession()` in `api/auth-api/client.ts`):
`{ user, session, platformRole: 'user' | 'platformAdmin', church: { id, name, slug, products,
ministry: { id, name, slug, initial, logoUrl } } | null, churches: { id, name, slug, ministry }[]
(sorted by ministry then church name), roles: string[], permissions }`. No church: `church: null`,
`churches: []`, `roles: []`, `permissions: {}`. `session.activeOrganizationId === church?.id`.
`user.role` is now the platform role (`user` | `platformAdmin`); church roles are `roles`.

**JWT** (`/api/auth/token`): `{ sub, church?, roles, perms }`, no `role`.

**Permissions:** `invites` is gone. `invitation: create, cancel` and `member: update, delete` (admin,
elder); `adminAccounts: manage` (admin). `user:*` and `session:*` are no longer in church
permissions: nothing here gates on them.

**Client calls** (same-origin `/api/auth/*` proxy): `organization.setActive`, `inviteMember({ email,
role: string[], organizationId })`, `listMembers`, `listInvitations`, `updateMemberRole({ memberId,
role: string[] })`, `removeMember({ memberIdOrEmail })`, `cancelInvitation`, `acceptInvitation({
invitationId })`; `admin.banUser` / `unbanUser` for `platformRole === 'platformAdmin'` only. Not used:
`useActiveOrganization` / `getFullOrganization` (403 without `member: update`), `getInvitation`
(fails for script-sent invitations), `organization.create/update/delete/leave`.

**Error codes:** `CHURCH_REQUIRED`, `YOU_ARE_NOT_A_MEMBER_OF_THIS_CHURCH`, `INVALID_ROLE`,
`YOU_CANNOT_CHANGE_YOUR_OWN_ROLE`, `YOU_CANNOT_REMOVE_YOURSELF`, `YOU_CANNOT_ASSIGN_ADMIN_ROLE`,
`YOU_CANNOT_MANAGE_ADMIN_ACCOUNTS`, `YOU_ARE_NOT_ALLOWED_TO_SEE_THE_PEOPLE_OF_THIS_CHURCH`, and
better-auth's own (`USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION`,
`USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION`, `YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION`,
`INVITATION_NOT_FOUND`, ...). All map to `AuthErrors` keys; never show backend text.

**membership-management:** `GET /me` is `{ userId, roles, member, leads, church: { id, timezone },
features: { guestGroups, careLogSharing } }`. Tenant routes answer 403 `no_active_church` and 409
`church_not_set_up` (body `code`); another church's id is 404.

**Links:** the accept link is `/accept-invite?invitation=<id>&email=<email>`. Every email and push
link carries `?church=<id>`; a push with a `notificationId` opens `/notifications/open/{id}`, so the
service worker copies `church` from `path` onto that URL.

## Stage 1: Auth client, session shape, permissions, no-church gating

**Files:** `lib/auth/auth-client.ts`, `api/auth-api/types.ts`, `api/auth-api/client.ts`,
`api/auth-api/helpers/require-staff-session.ts`, `api/auth-api/helpers/get-auth-token.ts`,
`lib/auth/permissions.ts`, `lib/auth/use-auth-error-message.ts`, messages.

- `organizationClient()` joins the client (same better-auth version as auth-server's `^1.7`).
- `AuthSession` gets `platformRole`, `church`, `churches`, `roles`; `AuthSessionUser.role` becomes the
  platform role. Missing fields fail closed (`church: null`, `churches: []`, `roles: []`).
- `requireStaffSession` sends a verified user with no church to `/needs-role` (the no-church page,
  stage 4). `pending` stops being a role.
- The kept-token key includes the church, so a switch mints a new token on the next request.
- `permissions.ts` adds `invitation` and `member`; `invites` and `user` are removed in stage 8, with
  their last users.
- `AuthErrors` gets the new codes (copy in *Copy*).

## Stage 2: Church context from the session, switcher, `?church=`, cookie removal

**Files:** `lib/workspace.ts`, `config/site.ts`, `components/brand/church-context.tsx`,
`app/(app)/_actions/switch-church.ts`, `lib/path-after-church-switch.ts`, `proxy.ts`,
`components/church-switched-toast.tsx`, `components/sidebar.tsx`, `components/topbar.tsx`.

- `getChurchContext()` reads `church` and `churches` from the session (`cache()`d); `siteConfig` loses
  `ministry` / `churches`; `CHURCH_COOKIE` is gone.
- The switcher menu groups churches by ministry (ministry mark and name as the group header) when they
  span more than one ministry; one ministry keeps today's single list. The card is a label with one
  church.
- `switchChurch(churchId)` is a server action: checks the id is in `churches`, calls
  `organization/set-active` server-to-server with the cookie and Origin, then `revalidatePath("/",
  "layout")`. `pathAfterChurchSwitch` lists every section with `[id]` pages.
- `?church=<id>` is handled once, in `proxy.ts`: on a page navigation with a session cookie, if the id
  is in the session's `churches` and isn't the current one, switch (set-active) and redirect to the
  same URL without the parameter, with a short flash cookie (`ekk_church_switched`, the church name)
  that `ChurchSwitchedToast` shows as *Now in {church}* and clears. Already current: just drop the
  parameter, no toast. Not in `churches`: leave the URL alone; the page shows its usual not found.

## Stage 3: `/me`, the time zone helper, 403 / 409

**Files:** `api/members-api/types.ts`, `lib/church-time.ts`, `lib/env/server.ts`,
`lib/contexts/user-context.tsx`, `app/(app)/layout.tsx`, `lib/api-error-message.ts`, `.env.example`,
`Dockerfile`, every caller of `lib/church-time.ts`.

- `Me` becomes `{ userId, roles, member, leads, church: { id, timezone }, features }`.
- `getChurchTimeZone()` (cached per request, from `getMe()`) is the one source of the time zone. The
  helpers in `lib/church-time.ts` take the time zone as their first argument; callers read it once
  with `await getChurchTimeZone()`.
- `CHURCH_TIMEZONE` leaves `lib/env/server.ts`, `.env.example` and the `Dockerfile`.
- `no_active_church` (403) sends the user to the no-church page; `church_not_set_up` (409) shows an
  error state in the shell (the church exists in auth-server but its settings are not set up yet).

## Stage 4: The no-church page (`/needs-role`)

**Files:** `app/(auth)/needs-role/page.tsx`, `_components/needs-role-actions.tsx`, messages.

- The spec's copy; the page keeps the account (name, sign out) and a *Check again* behaviour (on tab
  focus the page re-reads the session and goes to `/` once there is a church). Layout as the
  `NoChurch*` boards (icon tile, title, body) inside the auth frame.

## Stage 5: Users page (`/users`)

**Files:** `app/(app)/users/**`, `api/auth-api/client.ts`, `app/(app)/users/_actions/`, messages.

- **List** (board `Users`, `view=church`): header (title *Users*, description naming the church,
  *Invite someone*), a filter field and a count, then a table from `md` (cards below): person (name,
  *You* chip, email), roles chips, joined date, a row menu (*Change roles*, *Remove from church*, and
  for a platform admin *Ban account* / *Unban account*). Then *Open invitations* (email, roles, sent,
  *Cancel*). Needs `member: update` for the people and `invitation: create` for the invitations;
  otherwise 404.
- **Roles field** (`ChurchRolesField`): a multi-select of Admin, Elder, Small Group Leader, Deacon,
  *Roles* label and help *Choose one or more.* Admin is disabled with a lock and a note unless the
  caller has `adminAccounts: manage` (rule 14).
- **Dialogs** (`ChurchDialog`): *Invite someone to {church}*, *Change roles*, *Remove from church*
  (alert dialog, danger).
- Not yourself, and an admin's row only for an admin: no row menu (the server also refuses).
- Ban and unban only when `platformRole === 'platformAdmin'`, through `authClient.admin`.
- `/users/invites`, `assign-pending-role` and the old users table are removed. `/users/[id]` keeps the
  member link card for a church member; its account card shows the roles and, for a platform admin,
  ban state.

## Stage 6: Invite from a member, accept invite

**Files:** `app/(app)/members/[id]/_components/invite-user-dialog.tsx`,
`app/(app)/members/_actions/account-actions.ts`, `app/(auth)/accept-invite/**`, `lib/return-path.ts`.

- The member's *Invite* dialog uses the roles field and `organization.inviteMember` (one or more roles,
  the current church).
- `/accept-invite?invitation=&email=`: not signed in, the visitor picks *Create account* (email
  pre-filled) or *Sign in*, both returning here; signed in and verified, the page calls
  `acceptInvitation({ invitationId })` and goes to `/` in the invitation's church. Errors map to
  `AuthErrors`.

## Stage 7: Push, service worker, notification links

**Files:** `public/sw.js`, `app/(app)/notifications/open/[id]/route.ts`.

- With a `notificationId` the worker opens `/notifications/open/{id}`; it copies the `church` query
  parameter from the message's `path` onto that URL (rule 12). The proxy then switches church.

## Stage 8: Cleanup and docs

`better-invite` out of `package.json`; `invites` / `user` out of `permissions.ts`; `pending` out of
`roles.ts`; `CLAUDE.md`, `ROLES-PERMISSIONS.md`, `MINISTRY-CHURCH-CONTEXT.md` pointers.

## Copy

| Namespace.key | English | Español |
| --- | --- | --- |
| `NeedsRolePage.title` | You don't have access to a church yet | Todavía no tienes acceso a ninguna iglesia |
| `NeedsRolePage.body` | Ask someone at your church to invite you. When they do, you'll get an email. | Pídele a alguien de tu iglesia que te invite. Cuando lo haga, te llegará un correo. |
| `ChurchUsers.removeAction` | Remove from church | Quitar de la iglesia |
| `ChurchUsers.removeBody` | Remove {name} from {church}? They keep their account and any other churches. | ¿Quitar a {name} de {church}? Conserva su cuenta y sus otras iglesias. |
| `ChurchUsers.removeConfirm` | Remove | Quitar |
| `ChurchRoles.label` | Roles | Roles |
| `ChurchRoles.help` | Choose one or more. | Elige uno o más. |
| `ChurchContext.switchedByLink` | Now in {church} | Ahora estás en {church} |

The remaining Users, dialog and accept-invite strings are from the boards; see `messages/en.json`.

## Local data

auth-server's `pnpm cli create-ministry` / `create-church` make a second ministry and church; the
browser checks list the commands.

## Not in this spec

- Ministry-wide views, moving a member between churches, editing church settings, a platform admin
  page, per-church URLs (spec *Later*).
- Showing the church and roles on the accept-invite page before signing in (needs `getInvitation`,
  which fails for script-sent invitations).

## Design review checklist

- [ ] Boards match in light and dark: Users (list, menu, invite, roles, remove, platform, phone,
      tablet, Spanish), no-church, accept invite, switcher.
- [ ] 1440 / 1024 / 390: nothing clipped, nothing scrolls sideways; table to cards below `md`.
- [ ] No color, font, radius or shadow literals in the changed files.
- [ ] English and Spanish both fit; `react/jsx-no-literals` is clean.
- [ ] `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` pass.
