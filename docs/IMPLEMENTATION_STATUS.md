# Implementation Status — Mini Event Management System

Last reviewed: 23 December 2026 — Batch 8 Task Kanban decomposition on `mini-event-management-dev`
Repository: https://github.com/Abdul-Fikri/mini-event-management  
Source reviewed: owner-provided Batch 7 baseline `b0fecd9a` on `mini-event-management-dev`; remote `main` observed at `dffaefd9776024621c2177a401670a7ab0ed0ef1`.

> Status labels describe what was found in source, not proof of production runtime correctness. Distinguish implemented, merged, deployed, and verified.

## Batch 7 — Server validation and error handling (21 December 2026)

- Added UUID validation before Supabase access for event/item IDs in Schedule, Tasks, Procurement, and Event Division mutations, including task status changes and form-bound delete/return actions.
- Aligned validator limits and allowlists with existing SQL constraints. Calendar dates reject impossible month/day and leap-year combinations. Task deadlines remain optional and accept past, current, and future dates.
- Supabase read/write failures are now handled explicitly with server-side diagnostic logging and safe Indonesian client messages; empty/missing mutation targets are reported instead of silently succeeding.
- Schedule/Task/Procurement continue to use `requireEventAccess` and event-roster checks for PIC/assignee. Event Division CRUD remains Owner-only. Procurement purchase-to-Finance requirements, linked-expense status guard, and no-conversion rule remain unchanged and now have direct helper tests.
- Added validator tests for Schedule, Tasks, Procurement, and Event Divisions, plus focused Procurement–Finance guard tests.
- No SQL/migration, schema, RLS, production data, or deployment changes were made or run. This source review does not independently verify the Owner-reported production migration state.
- Local verification: `npm test` **55 passed / 0 failed / 0 skipped**; `npm run lint` **exit 0**; `npm run build` **success**, **19/19** static pages generated. Node module-type detection warnings appeared during tests but did not affect the result.
- Full changed-file inventory and exact line counts are in `.ai/WORK_LOG.md`.

## Batch 8 — Procurement form decomposition (21 December 2026)

- Public GitHub API recheck returned 0 open PRs; no overlapping PR work was identified for the Procurement form.
- The first dekomposition starts at the first recommendation in Batch 7: `src/components/events/ProcurementForm.js` decreased from 364 to 277 physical lines.
- Purchase-only fields are isolated in `src/components/events/procurement/ProcurementPurchaseFields.js` (72 lines); planned loan return date is isolated in `ProcurementLoanFields.js` (22 lines); Vendor/Sponsor/other fulfillment is isolated in `ProcurementFulfillmentFields.js` (151 lines).
- The extracted purchase and loan fields remain mounted behind `hidden` wrappers, preserving draft values. The parent retains `useActionState`, controlled type/status/fulfillment state, and submitted draft restoration.
- No Server Action, validator, authorization, roster, Procurement–Finance, migration, RLS, or deployment behavior changed.
- Verification: `npm test` 55/55 pass, `npm run lint` exit 0, `npm run build` exit 0 with 19/19 static pages.
- Remaining Batch 8 candidates, in priority order: `EventSponsorCard.js`, `EventCommitteeList.js`, `EventForm.js`, and `TaskKanbanBoard.js`.

## Batch 8 — Sponsor card decomposition (23 December 2026)

- `src/components/events/EventSponsorCard.js` now retains sponsor summary, aggregate totals, status form, and section composition.
- Extracted contribution and benefit sections plus the cash receipt form into `src/components/events/sponsors/`.
- Shared sponsor currency formatting and input styling are isolated in `sponsor-card-utils.js`.
- Existing hidden IDs, `return_to`, receipt eligibility, pending buttons, labels, and Server Action boundaries are unchanged.
- No database, migration, RLS, authorization, deployment, or environment behavior changed.
- Verification: `npm test` 55/55 pass, `npm run lint` exit 0, `npm run build` exit 0 with 19/19 static pages.

## Batch 8 — Committee list decomposition (23 December 2026)

- `src/components/events/EventCommitteeList.js` now owns state, layout composition, modal mode, and navigation links.
- Search/division controls are extracted to `src/components/events/committee/EventCommitteeFilters.js`.
- Assignment card rendering and delete/edit actions are extracted to `EventCommitteeCard.js`.
- Filter, pagination, and initials derivation are extracted to `src/lib/events/committee.js`.
- Added `tests/committee-list.test.mjs` with 3 focused helper tests.
- Existing modal behavior, `saveEventMember`/`deleteEventMember`, hidden IDs, `return_to`, division/position/responsibility fields, and five-record pagination remain unchanged.
- Verification: `npm test` 58/58 pass, `npm run lint` exit 0, `npm run build` exit 0 with 19/19 static pages.

## Batch 8 — Event form timeline decomposition (23 December 2026)

- `src/components/events/EventForm.js` retains form state, automatic-status preview, draft value restoration, and overall submit/cancel actions.
- Timeline/status UI is extracted to `src/components/events/event-form/EventTimelineSection.js`.
- Automatic/manual status controls, timeline dates, error display, hints, and hidden preview status remain unchanged.
- `saveEvent`, `createEventSchema`, legacy-past-date handling, and Jakarta today logic were not changed.
- Verification: `npm test` 58/58 pass, `npm run lint` exit 0, `npm run build` exit 0 with 19/19 static pages.

## Batch 8 — Task Kanban decomposition (23 December 2026)

- `src/components/events/TaskKanbanBoard.js` retains optimistic state, rollback, pending-task tracking, drag/drop behavior, feedback, and modal state.
- Extracted status columns to `src/components/events/tasks/TaskKanbanColumn.js`.
- Extracted task cards and delete/edit/status controls to `TaskKanbanCard.js`.
- Extracted status, priority, and deadline presentation helpers to `src/lib/events/task-kanban.js`.
- Added `tests/task-kanban.test.mjs` with 3 focused helper tests.
- `updateTaskStatus`, `deleteTask`, `TaskForm`, event roster, validation, and return-path behavior remain unchanged.
- Verification: `npm test` 61/61 pass, `npm run lint` exit 0, `npm run build` exit 0 with 19/19 static pages.

## Batch 8 closeout (23 December 2026)

- All five decomposition recommendations recorded after Batch 7 are completed:
  - Procurement form
  - Sponsor card
  - Committee list
  - Event form timeline
  - Task Kanban board
- A source line-count audit found only `src/lib/exports/finance-workbook.js` and `src/lib/exports/workbooks-core.js` at or above 300 lines. They remain within the documented 300–600 allowed range and outside the completed Batch 8 UI scope.
- No migration, RLS, production data, environment, deployment, commit, push, PR, merge, or database operation was added during Batch 8.

## PR #59 and UAT status (23 December 2026)

- PR #59 is open from `feat/batch8-decompose-sponsor-card` to `main`.
- GitHub reports no merge conflicts and merge can be performed automatically.
- Checks: 2 successful, 1 skipped. Vercel Preview passed. Supabase Preview was skipped because preview branches per PR are disabled.
- Local read-only UAT:
  - Dashboard loaded for the signed-in Owner.
  - Kanban rendered four status columns and existing task card; add-task modal was inspectable.
  - Sponsor page rendered empty summary and add-sponsor modal.
  - Committee page rendered divisions, assignments, search/filter controls, and add-member modal.
  - Edit Event rendered timeline/status fields and switched automatic/manual preview locally without submitting.
- Existing Lottie and smooth-scroll browser console warnings were observed. No mutation, migration, merge, or deployment was performed.

### Interactive mutation UAT

- Added temporary task `UAT Batch 8 - record tes` on the test/staging target.
- Verified add/create rendering and status selector movement into `Sedang dikerjakan`.
- Reloaded and confirmed persisted status.
- Accepted native delete confirmation and verified cleanup restored the original task count.

### Batch 8 decomposition recommendations

| File (current lines) | Recommended focused extraction |
|---|---|
| `src/components/events/ProcurementForm.js` (364) | Split type-specific purchase, borrow, and inventory/sponsor fields. Keep conditional fields mounted and preserve draft values on type changes. |
| `src/components/events/EventSponsorCard.js` (completed) | Split contribution, benefit, and receipt sections; retain aggregate totals and Server Action ownership in the parent. |
| `src/components/events/EventCommitteeList.js` (completed) | Extract filtering/pagination derivation and assignment card/action rendering; preserve modal, query-state, and return-path behavior. |
| `src/components/events/EventForm.js` (completed) | Extract the event timeline form section; retain Asia/Jakarta validation and server-side date rules. |
| `src/components/events/TaskKanbanBoard.js` (completed) | Extract task cards/status columns; preserve optimistic updates, per-task pending state, rollback, and accessible status controls. |

These are recommendations only; no large UI refactor was made in Batch 7.

## 1. Feature inventory

| Module | Source-level implementation | Notes |
|---|---|---|
| Authentication | Register/login, Supabase session, redirect | Verify with real Owner/Panitia accounts |
| Onboarding/group | Group setup and group settings | Owner group context |
| Dashboard | Dynamic server-rendered dashboard and summary queries | User-reported Lighthouse Performance 96 |
| Group members | Create/read/update/delete member directory; five-record pagination and dedicated all-members view | Group-level directory; edit/delete preserve the dedicated view when opened from `/members/all` |
| Events | Create/read/update/delete events; five-record pagination and dedicated all-events view | Dynamic route `/events/[id]`; event status labels use the effective-status resolver |
| Event committee | Add/remove member assignment; event-scoped division CRUD; division dropdown; search/filter committee by division and text; search division master list; Polar Bear/Stitch visual refinement | `event_divisions` master data + `event_members` assignment; presentation-only changes in PR #29 and follow-up branch |
| Rundown | Create/update/delete schedule items; five-record pagination and dedicated all-items view | PIC restricted to current event roster; Edit and Hapus share the card action row, with Edit opening the modal |
| Tasks | Four-status Kanban with drag-and-drop, alternative status selector, and create/update/delete; full list and five-record pagination at dedicated all-tasks view | Assignee restricted to current event roster; optional deadline accepts past, current, or future dates on create/update |
| Procurement | Create/update/delete procurement items; five-record pagination and dedicated all-items view; assign budget category; separate requested/ordered/purchased/ready states | PIC restricted to current event roster; ordered items become budget commitments; purchased/ready items automatically create or update one linked finance expense |
| Finance | Budget categories, manual income/expense transactions, procurement-linked expenses, and ordered-item commitments | Linked procurement expenses are managed from Procurement; manual finance transactions remain editable; historical transaction dates remain allowed. The main Finance page places the manual transaction action above the transaction records. |
| Event export | Schedule, committee, members, tasks, procurement, and finance as styled XLSX | Members export is group-wide; committee, schedule, tasks, procurement, and finance are scoped to the selected event |
| Invitations | Create email-bound token and claim through RPC | Requires migration and correct email |
| Panitia workspace | List assigned events and read event/rundown/tasks/procurement | Read-only in current UI |
| Group logo | Upload/remove through Owner-authorized Server Actions and server-only Supabase admin client | Max 2 MB; JPG/PNG/WebP; Owner verified with \`requireGroup()\`; metadata update uses Owner session client. Owner confirms upload now succeeds after PR #16. Re-test removal separately. |
| Public catalog | Static \`/contoh-event\` page | Public content |
| Event subnavigation | Active tab based on pathname; event CRUD returns to the same subpage after success | Overview, Panitia, Rundown, Tugas, Pengadaan, Keuangan, Ekspor |

## 2. Important domain behavior

### Group member vs event committee member

- \`members\` stores people in the Owner's group.
- \`event_members\` stores the subset assigned to a specific event.
- Being in \`members\` does not imply assignment to every event.
- Rundown, task, and procurement forms query the current event's \`event_members\` roster for PIC/assignee options.
- Server Actions \`saveScheduleItem\`, \`saveTask\`, and \`saveProcurementItem\` validate the selected member against the same event and group.
- This behavior was introduced/fixed in PR #5, merged to \`main\` (merge commit \`71d7c95ad0ab8f822faaec5170a5022730c71ca8\`).


### Event-specific division master data

- Divisions are managed by the Owner per event from the Panitia tab; they are not a group-global list.
- Owner can create, list, edit, and delete division master records. Committee assignment forms select from that event's division dropdown instead of accepting free text.
- `event_members.division_id` is validated against the same event and group. Existing `event_members.division` text is backfilled and retained as a synchronized snapshot for Panitia pages and CSV exports.
- Renaming a master updates assignment snapshots. Deleting a master clears the reference but preserves the old label as historical text.
- Migration: `20261112_event_divisions.sql`. Authored in PR #22; not confirmed applied to Supabase.

### Event dates vs operational history

- New events require a start date on or after today in Asia/Jakarta. An optional end date must also be on or after today and cannot precede the start date.
- When editing an existing event, a past start/end date may remain unchanged. Any changed date must be today or later. The Server Action loads the stored values before applying this comparison.
- Rundown dates remain constrained to the event's inclusive start/end range. Past dates within an existing event are allowed for historical rundown records.
- Task deadlines are optional and fully flexible: create/update accepts past, current, or future dates; no minimum/maximum date rule is applied.
- Finance transaction dates may be in the past for historical bookkeeping.
- Procurement currently has no user-entered date field affected by this rule.
- The event form's HTML `min` attributes improve the input experience; Zod validation in the Server Action remains authoritative. No database migration or historical data rewrite is required.

## 3. Panitia and Owner workspace visual design

The Owner-facing Panitia tab and its dedicated division/committee management views use the approved Polar Bear reference: separate white panels, soft-blue tinted forms/search surfaces, individual committee cards, restrained blue accents, and minimal neutral borders/shadows. The Divisi event heading has no decorative ordinal tile such as `01`.

PR #29 applied the scoped Panitia refinement and merged at `5634b23a1538b36db2bf2c1fdbc1b5df607b8704`. PR #30 then established the shared Stitch-inspired Owner shell and global palette (topbar, sidebar/mobile navigation, event header/subnavigation, shared controls, and Member cards), merging at `6ab8e1bccd42edd65f6fef921375f252dc0a64c5`.

The follow-up branch `feat/stitch-management-ui-polish` extends the same simple, clean, soft visual language across Dashboard, Event and Member management, event forms/overview, Rundown, Tugas Kanban/full list, Pengadaan, Keuangan, Ekspor, and Pengaturan Grup. Shared neutral management surfaces keep panels and records distinct; forms and summary cards use light tints; blue remains a restrained action/link accent. No exaggerated blue shadow, glow, or decorative gradient is introduced.

These are presentation-only changes. Existing data fetching, CRUD, invitations, search/filter, pagination, dedicated routes, validated return paths, Server Actions, authorization, and database behavior remain unchanged. The follow-up does not modify schema, migration, RLS, production data, environment, or deployment configuration.

## 4. Pagination and dedicated list views

PR #23 applies five-record pagination and dedicated **Lihat semua** routes to group Event and Member lists, Panitia, Rundown, Pengadaan, and the three Keuangan lists. Tugas uses a four-status Kanban board on its main route and a five-record paginated full-list view at `/events/[id]/tugas/all`. Group-level routes are `/events/all` and `/members/all`. The member edit/delete flow validates and preserves `/members/all` as a return destination. These are UI/routing changes over group-scoped server queries; no database changes are introduced. Runtime verification remains pending until Preview is available and the Owner completes UAT.

## 4. Architecture notes

- Next.js 16.4.5 App Router, React 19.3.0, JavaScript, Tailwind CSS 4.
- Root source is \`src/\`; do not recreate nested legacy \`event-management/\`.
- \`src/proxy.js\` is the Next.js 16 Proxy convention.
- Supabase browser/server clients live in \`src/lib/supabase/\`.
- Auth helpers live in \`src/lib/auth.js\`.
- Zod schemas live in \`src/lib/validators/\`.
- Server Actions live in \`src/actions/\`.
- Static route: \`/contoh-event\` uses \`dynamic = "force-static"\`.
- Private Dashboard: \`/dashboard\` uses \`dynamic = "force-dynamic"\`.

## 5. Merged improvements

| PR | Summary | Status |
|---|---|---|
| #2 | Event subnavigation active state and docs | Merged |
| #3 | Dashboard data-query/payload improvements | Merged |
| #4 | Disable eager prefetch on Dashboard and primary Owner navigation links | Merged |
| #5 | Restrict event PIC/assignee selection to event committee membership; server-side validation | Merged |
| #8 | Add Lottie route-level loading animation | Merged |
| #9 | Add global loading feedback for navigation and shared form actions | Merged |
| #10 | Public project documentation and UAS rubric mapping | Merged |
| #11 | Shared AI project context and agent instructions | Merged |
| #16 | Move group-logo Storage upload/removal to Owner-authorized server actions | Merged; final logo upload path; owner reports upload now succeeds |
| #20 | Integrate Procurement with Finance: ordered commitments and linked purchase expenses | Merged 11 Nov 2026; migration application to Supabase is not confirmed |
| #21 | Automate event lifecycle status with automatic/manual modes | Merged 11 Nov 2026 at `a87556aa24480cd8e0e9d83f22409a7f9fb2ab80`; migration application to Supabase is not confirmed |
| #28 | Keep Panitia division quick-add on the main tab and move full CRUD to a dedicated page | Merged to main at `ed00f75ec0beda51f20c8b407f7b95721ef70253` |
| #29 | Apply restrained Polar Bear UI to Panitia management | Merged to main at `5634b23a1538b36db2bf2c1fdbc1b5df607b8704` |
| #30 | Apply Stitch-inspired shared Owner shell, global palette, shared controls, and member cards | Merged to main at `6ab8e1bccd42edd65f6fef921375f252dc0a64c5` |
| #32 | Move management create/edit forms into modals, including Rundown, Tasks, Procurement, Finance, Members, and Panitia | Merged to main at `905677f977233e7b7784a20081ff50419e681423` |

Confirm PR state on GitHub before assuming any later work is merged/deployed.

## 6. Lighthouse observations (user-reported)

- Dashboard previously reached Performance 96 after PR #4 was merged/deployed.
- A more recent Lighthouse run on the Vercel deployment was reported at Performance 82; the exact route and test conditions were not specified. Do not treat any one route's score as a global application score.
- An event/Panitia route screenshot showed Performance 91, Accessibility 100, Best Practices 100, SEO 100.
- Unused JavaScript diagnostics attributed the majority of transfer to Chrome extensions (one extension about 789.4 KiB and another about 28.1 KiB). First-party Vercel chunk shown was about 71.6 KiB, estimated savings 29.3 KiB.
- Panitia route bfcache diagnostic reported \`Cache-Control: no-store\` and a JavaScript resource with \`no-store\`. This is not actionable in Lighthouse; do not weaken private-page cache policy just to increase score.
- Scores are environment-dependent. Repeat with extensions disabled/incognito if comparing application bundle performance.

## 7. Known limitations / decisions

1. Panitia workspace is read-only in the current UI; no Panitia task-status mutation was found.
2. XLSX export type \`members\` queries all group members, not only event-assigned members; committee XLSX queries only the selected event's assignments. Confirm product intent before changing.
3. Removing a person from \`event_members\` while that person is assigned to existing rundown/tasks/procurement deserves a product/data-integrity decision. Do not silently delete or reassign related work.
4. Migration production status must be checked in the target Supabase project's migration history/schema. Repository files alone are not proof.
5. No Prisma/Drizzle ORM or Supabase CLI project configuration was found in \`package.json\`/repository tree reviewed.

## 8. Validation status

PR #18, PR #19, PR #20, and PR #21 are merged to `main`. PR #20 adds ordered procurement commitments plus database-triggered finance expenses for purchased/ready items. PR #21 adds automatic/manual event lifecycle status. The SQL files for PR #20 (`20261111_procurement_finance_integration.sql`) and PR #21 (`20261112_event_lifecycle_automation.sql`) are present in `main`, but application to the target Supabase database is **not confirmed**. PR #20 Vercel Preview succeeded before merge; PR #21 Preview later reported `build-rate-limit`, a deployment quota/rate-limit result rather than an application compile result. Neither Preview result proves Production deployment or runtime database behavior. The assistant has not run local `npm run lint`, `npm run build`, or browser E2E for PR #20/#21.

Use this checklist for future UAT:

- [ ] Owner register/login/logout and session refresh.
- [ ] Onboarding and group settings.
- [ ] Member CRUD and group scoping.
- [ ] Event CRUD and cross-group URL access rejection; confirm target budget input formats `500000` as `500.000` and normalizes it to a numeric value.
- [ ] After create/edit/delete in Panitia, Rundown, Tugas, Pengadaan, and Keuangan, confirm the app returns to the same active event subpage rather than Overview.
- [ ] Creating an event with a past start date is rejected.
- [ ] Creating an event with a past end date is rejected; an end date before the start date is rejected.
- [ ] Editing a legacy event while keeping its existing past dates unchanged is allowed.
- [ ] Changing a legacy event's start/end date to another past date is rejected; changing it to today/future is allowed when the date range remains valid.
- [ ] Rundown dates inside the event range are accepted even when historical; dates outside the event range are rejected.
- [ ] Task deadline is optional and accepts past/current/future dates on both create and update.
- [ ] Past finance transaction dates remain accepted.
- [ ] New event defaults to `status_mode=automatic`.
- [ ] Existing events remain in manual mode after migration and retain their saved status.
- [ ] Planning and preparation dates are both optional but must be supplied together; their order must be planning < preparation < event start.
- [ ] Automatic status transitions follow Asia/Jakarta calendar boundaries: Direncanakan → Perencanaan → Persiapan → Berlangsung → Evaluasi (if configured) → Selesai.
- [ ] Event end date is inclusive; a one-day event is ongoing on its start date and completed the following day unless evaluation is configured.
- [ ] Evaluation remains active through `evaluation_end_date` inclusive and becomes completed the next day.
- [ ] Manual status does not change when dates pass; cancellation is available only in manual mode.
- [ ] Switching automatic → manual preserves the currently effective status as the initial manual selection; switching back resumes timeline-derived status.
- [ ] Dashboard, event list, Owner workspace, and Panitia views display the same effective status.
- [ ] Forged hidden/browser status values cannot override server-side lifecycle resolution.
- [ ] Invalid timeline values are rejected by Server Action validation and database constraints after the migration is applied.
- [ ] Add/remove event committee assignment.
- [ ] Create, list, edit, and delete event-specific division master records as Owner.
- [ ] Confirm duplicate division names are rejected case-insensitively within one event but allowed in another event.
- [ ] Confirm committee assignment uses the division dropdown and rejects a forged division ID from another event/group.
- [ ] Rename a division and confirm Owner committee list, Panitia home/detail labels, and committee CSV reflect the new name.
- [ ] Delete a division and confirm the old assignment label remains as historical text while its master reference is cleared.
- [ ] Confirm legacy free-text division values are backfilled by migration without losing labels.
- [ ] Confirm Panitia cannot mutate division master records and RLS limits read access to assigned events.
- [ ] Search Kelola divisi by name and description; confirm matching records remain and non-matching records are hidden.
- [ ] Filter Susunan panitia by each master division and confirm only assignments for the selected division are shown.
- [ ] Select Tanpa divisi aktif and confirm assignments without a current `division_id` are shown, including historical labels after a master division is deleted.
- [ ] Search committee by member name, contact, division label, position, and responsibility.
- [ ] Combine text search and division filter; verify result count, no-match state, and reset behavior.
- [ ] Verify Kelola divisi and Susunan panitia each display at most five records per page.
- [ ] Navigate previous/next pages and confirm page count and visible range are correct.
- [ ] Change search/filter while on a later page and confirm pagination resets to page one.
- [ ] Open Lihat semua divisi and confirm the dedicated view contains only the division list, with search and five-record pagination.
- [ ] Open Lihat semua susunan panitia and confirm the dedicated view contains only committee assignments, with search, division filter, and five-record pagination.
- [ ] Confirm committee search and division filter are preserved when navigating to its dedicated view.
- [ ] Confirm back navigation returns to the main Panitia tab.
- [ ] Create/edit/delete a division from the dedicated division view and confirm redirect remains on that view.
- [ ] Edit/remove a committee assignment from the dedicated committee view and confirm redirect remains on that view.
- [ ] Rundown main page shows at most five schedule items; navigate pages and open the dedicated all-rundown view.
- [ ] Dedicated rundown view contains only schedule items, links back to Rundown, and edit/delete actions return to that view.
- [ ] Tugas main page displays the four existing statuses as a colored/icon Kanban board with correct counts and empty states.
- [ ] Drag-and-drop between all four status columns persists after refresh; the card status selector also works as a keyboard/touch alternative.
- [ ] Drag-and-drop and status selector move the card immediately before the Server Action finishes; a small spinner appears only on the card being saved.
- [ ] A task save failure or network error restores the card's previous column and displays feedback; another card can still be moved while the first card is pending.
- [ ] After an optimistic status update succeeds, navigate to `/events/[id]/tugas/all` and the event overview to confirm the persisted status is current.
- [ ] Kanban provides add/edit/delete controls; save/delete actions return to the Kanban page.
- [ ] **Detail seluruh tugas** opens the dedicated full-list view with status counts, descriptions/notes, CRUD, and five-record pagination.
- [ ] Dedicated tasks view links back to the Kanban board; create/edit/delete actions preserve the dedicated view.
- [ ] Procurement main page shows at most five items; navigate pages and open the dedicated all-procurement view.
- [ ] Dedicated procurement view contains only procurement items, links back to Pengadaan, and edit/delete/sync actions return to that view.
- [ ] Finance categories, transactions, and commitments each show at most five records on the main page and have independent pagination.
- [ ] Open each dedicated Finance view and confirm it contains only the selected list: categories, transactions, or commitments.
- [ ] Edit/delete a category or manual transaction from its dedicated view and confirm the action returns to the same view; confirm linked Procurement transactions remain read-only.
- [ ] Confirm all dedicated event-management views link back to the correct parent subpage and are restricted to the current Owner's event/group.
- [ ] Confirm non-assigned group member is absent from Rundown PIC dropdown.
- [ ] Add member to event and confirm they appear in Rundown PIC dropdown.
- [ ] Repeat assignment test for Task and Procurement.
- [ ] Confirm forged Server Action submissions are rejected for non-event-members.
- [ ] Test rundown date boundaries and time validation.
- [ ] Test task status/priority/deadline and task deletion.
- [ ] Test procurement quantities, price fields, status, and deletion; confirm estimated/actual unit prices format with thousand separators and are normalized to numeric values.
- [ ] Test procurement category mapping and purchase date; verify all statuses (Belum dimulai, Diminta, Dipesan, Sudah dibeli, Siap digunakan, Tidak diperlukan).
- [ ] Confirm Dipesan contributes to commitment totals but not cash expenses; verify category-level and overall remaining-after-commitment calculations.
- [ ] Confirm changing an item to Sudah dibeli with a positive actual price creates exactly one linked expense in Keuangan; saving it again or changing price/quantity/category/date updates the same transaction rather than duplicating it.
- [ ] Confirm Sudah dibeli/Siap digunakan without a positive actual price is rejected and does not partially save the item.
- [ ] Confirm linked procurement expenses are read-only in Keuangan and direct Server Action edits/deletes are rejected; manual finance transactions remain editable.
- [ ] Delete a purchased procurement item and confirm its expense remains in Keuangan with a Pengadaan-origin reference.
- [ ] For pre-integration purchased items, review whether they were already manually recorded before using Catat ke Keuangan; if the purchase date is blank, enter the actual historical date before syncing.
- [ ] Test budget category amount: typing `500000` displays `500.000` and is normalized to numeric `500000`; decimal and negative values are rejected (zero is allowed for a planned category).
- [ ] Test transaction amount: typing `500000` displays `500.000` and is normalized to numeric `500000`; zero, decimal, and negative values are rejected.
- [ ] Test invitation with correct email, wrong email, expired token, and reused token.
- [ ] Confirm Panitia only sees assigned events and direct URL to unassigned event is rejected.
- [ ] Confirm Panitia workspace remains read-only unless product requirements change.
- [ ] Download each CSV type and verify rows, encoding, and scope.
- [x] Test logo upload: owner confirmed successful after PR #16.
- [ ] Test logo removal after PR #16 and confirm old Storage object cleanup.
- [ ] Confirm missing server-only key produces a safe configuration error without exposing credentials.
- [ ] Check responsive layout, empty/loading/error/success states.
- [ ] Run \`npm run lint\` and \`npm run build\` locally.
- [ ] Verify Vercel production deployment after merge.

## 8. Next priorities

1. Complete focused end-to-end UAT for Owner and Panitia, especially invitations, event membership, direct-URL access, and cross-group isolation.
2. Confirm logo removal and replacement cleanup after the PR #16 server-side upload change.
3. Fix only UX/functional issues found during those real workflows.
4. Decide how to handle removing an event committee member who still owns rundown/task/procurement records.
5. Avoid broad rewrites or additional performance tuning without evidence.

## 9. Event lifecycle automation — PR #21 merged

- PR #21: https://github.com/Abdul-Fikri/mini-event-management/pull/21 — closed and merged to `main` on 11 November 2026.
- PR #21 merge commit: `a87556aa24480cd8e0e9d83f22409a7f9fb2ab80` (historical merge SHA; not the current `main` HEAD).
- Event baru default ke `status_mode=automatic`; event lama menjadi `manual` saat migration agar status tersimpan tidak berubah.
- Timeline: tanggal mulai perencanaan dan persiapan opsional tetapi harus berpasangan; tanggal mulai event wajib; tanggal selesai dan akhir evaluasi opsional.
- Urutan status otomatis berbasis tanggal kalender Asia/Jakarta: Direncanakan → Perencanaan → Persiapan → Berlangsung → Evaluasi (opsional) → Selesai. Tanggal akhir event dan evaluasi bersifat inklusif. Event satu hari dianggap berlangsung pada tanggal mulai.
- Dibatalkan hanya dipilih dalam mode manual. Status otomatis dihitung saat data dibaca; tidak memerlukan cron/background job.
- Resolver bersama: `src/lib/events/status.js`. Dashboard, daftar event, workspace Owner, dan tampilan event Panitia harus memakai resolver yang sama.
- Server Action menghitung status otomatis di server dan tidak mempercayai hidden field dari browser. Migration tidak mengubah RLS.
- Migration: `supabase/migrations/20261112_event_lifecycle_automation.sql`. Keberadaan file di `main` **tidak membuktikan migration diterapkan**. Penerapan pada Supabase target belum terkonfirmasi.
- Migration PR #20 `20261111_procurement_finance_integration.sql` juga ada di `main`; status penerapannya pada Supabase target belum terkonfirmasi.
- Vercel Preview PR #21 melaporkan `build-rate-limit` setelah sinkronisasi branch. Ini adalah hasil pembatasan kuota Preview, bukan bukti compile aplikasi gagal atau berhasil.
- Assistant belum menjalankan lint, build, atau browser E2E untuk PR #20/#21. Runtime UAT harus menunggu verifikasi migration history dan penerapan migration yang memang masih pending.
- Checklist acceptance criteria rinci tetap berada di [Event Lifecycle Requirements](EVENT_LIFECYCLE_REQUIREMENTS.md).

## 10. Next priorities

1. Verifikasi migration history aktual untuk kedua migration PR #20/#21 tanpa mengulang audit schema/RLS lama yang sudah dinyatakan lulus.
2. Review dan terapkan hanya migration yang benar-benar pending melalui workflow manual Supabase SQL Editor yang disetujui Owner.
3. Jalankan UAT Owner dan Panitia, terutama invitation flow, direct URL authorization, Procurement → Finance linked transaction, dan automatic/manual event lifecycle.
4. Uji upload, replace, delete, dan cleanup logo; uji CSV exports serta loading/error/empty states.
5. Perbaiki masalah konkret yang ditemukan. Hindari penambahan fitur besar sebelum stabilisasi.


## 11. Event division management — PR #22 merged

- PR #22: https://github.com/Abdul-Fikri/mini-event-management/pull/22 — merged to `main` on 12 November 2026.
- Merge commit: `20ca806309629eace877536f245409e546824fac`.
- Owner manages event-specific division master data from the Panitia tab: create, list, edit, and delete.
- Committee assignment uses a dropdown and validates `division_id` on the server against the same event and group.
- Existing free-text labels are backfilled into `event_divisions`; the legacy `event_members.division` text remains as a synchronized display/export snapshot.
- Migration: `supabase/migrations/20261112_event_divisions.sql`; its application to the target Supabase database is not confirmed.
- `supabase/schema.sql` includes the same structure for fresh database setup.
- Owner has CRUD; Panitia remains read-only and receives only assigned-event read access.

## 12. Panitia division search, filters, pagination, and dedicated views — PR #23 merged

- Branch: `feat/panitia-division-filters-search`, created from `main` after PR #22 merge.
- Kelola divisi adds client-side search across division name and description.
- Susunan panitia adds a division selector (all, a specific event division, or no active division) and text search across member name, contact, division label, position, and responsibility.
- Search and division filter combine; visible result count, no-match feedback, and reset controls are included.
- Both embedded lists display a maximum of five records per page, with previous/next controls. Search/filter changes reset pagination to page one.
- Each Lihat semua link opens a dedicated route containing only the selected data type: `/events/[id]/panitia/divisions` or `/events/[id]/panitia/committee`. Dedicated views retain five-record pagination and the relevant search/filter controls.
- The committee view carries the current search and division filter into its dedicated route. Both dedicated views link back to the main Panitia tab.
- Save/delete actions on dedicated views preserve the current view through a server-validated `return_to` path.
- This is a UI/routing change only: no database schema, migration, RLS, or server authorization behavior is changed.
- Source-level checks cover five-record slicing, Panitia search/filter, all dedicated management routes, query-state transfer, and validated return paths. Latest Vercel status for PR head `db308b7bdae6f4cea52b09dcc5b884f2a4973eea` reports `failure` with a `build-rate-limit` target URL (Preview quota/rate limit, not an application compile result). Local lint/build and browser E2E have not been run by the assistant; Owner Preview UAT remains required.


## 13. Event management list pagination and dedicated views — PR #23 merged

- Rundown and Pengadaan each show at most five records on their parent management page and provide a dedicated `/all` route. Tugas uses a four-status Kanban board on `/events/[id]/tugas`; `/events/[id]/tugas/all` contains the full list, CRUD, and five-record pagination.
- Keuangan paginates three independent lists: categories, transactions, and ordered procurement commitments. Each has a dedicated route that displays only that selected data type.
- Dedicated views provide a back link and preserve their route after supported edit/delete/sync actions using the server-validated event `return_to` allowlist.
- Add forms remain on the parent pages for Rundown, Pengadaan, and Keuangan. Tugas supports create/edit/delete on both Kanban and the dedicated all-tasks page. Existing server-side event/group authorization, event-roster PIC validation, and Procurement–Finance linked-transaction rules remain unchanged.
- Pagination is client-side over data loaded by the existing server-scoped queries. No database migration, schema, RLS, or production data changes are included.
- Historical Vercel status check for an earlier PR #23 head (`7d797a29f1dbc6c320cb1563f7b22d8fad3d3faf`) reported success. A later Preview attempt reported `build-rate-limit`; the latest inspected Task Kanban head (`4ed7109528765c65306c379da878b5cfebd58cec`) was `pending` (deployment in progress), not a compile result. Verify the final PR head. Local lint/build/browser E2E have not been run by the assistant; Owner Preview UAT remains required.


## Task Kanban extension — PR #23 merged

- The main `/events/[id]/tugas` page is a four-column Kanban board using the existing `todo`, `in_progress`, `done`, and `blocked` statuses.
- Cards support native drag-and-drop status changes, plus a status selector as an accessible touch/keyboard alternative. The Server Action validates the status and scopes the update to the authenticated Owner group and event/task.
- Kanban supports task creation, editing, and deletion. `/events/[id]/tugas/all` now holds the complete task-management list, status counts, descriptions/notes, CRUD, and five-record pagination.
- No database schema, migration, RLS, or production data changes are required. Owner Preview UAT, local lint/build, and browser E2E remain pending.

## 9. PR #23 — management list pagination (merged)

PR #23 adds search/filter and dedicated views to Panitia; five-record pagination to group Event/Member lists, Rundown, Pengadaan, and Finance categories/transactions/commitments; and a four-status drag-and-drop Kanban for Tugas. The complete task list, status counts, CRUD, and five-record pagination are available at `/events/[id]/tugas/all`. Dedicated pages link back to their parent and supported mutations preserve the originating view. No database migration, schema, RLS, production data, or deployment configuration changes are included.

PR #23 was merged to `main` at `5a2c2824623f5e2f12d4c668642511898d945c80`. The Owner-provided Vercel Production screenshot then showed `npm run build` failing with `Expected unicode escape` in `src/actions/events.js`; the source contained two literal `\\n` sequences between `revalidatePath` calls. The hotfix is tracked separately below. The assistant has not run local lint/build/browser E2E.


## 14. Production build syntax hotfix — PR #24 merged

- Owner-provided Vercel Production build log for merged PR #23 commit `5a2c2824623f5e2f12d4c668642511898d945c80` shows `npm run build` failed with Turbopack `Expected unicode escape` in `src/actions/events.js` at lines 96 and 116.
- Both lines contained a literal backslash-n sequence between two `revalidatePath` calls. The hotfix replaces each sequence with a real source line break; behavior is otherwise unchanged.
- Branch: `hotfix/fix-events-revalidate-syntax`. No database schema, migration, RLS, production data, environment, or direct `main` change.
- Source-level verification confirms both occurrences were corrected and no matching escaped sequence remains. Local lint/build/browser E2E have not been run; Vercel Preview result is pending.


## 15. Follow-up production build syntax hotfix — members actions

- After PR #24 merged, the Owner-provided Vercel build log showed a failing build with an import trace through `src/actions/members.js`, `MemberList.js`, and `members/page.js`.
- Current `main` contained two malformed literal backslash-n sequences in `src/actions/members.js`, between the member-list `revalidatePath` calls in save and delete actions.
- Both occurrences were replaced with real source line breaks on `hotfix/fix-members-revalidate-syntax`. Source check: two occurrences fixed, zero matching malformed sequences remain in the file.
- The 12 Server Action JavaScript files under `src/actions/` were scanned; the only matching literal backslash-n sequences were the two in `members.js`, now fixed. The prior `events.js` correction is present on `main`.
- PR #25 is merged. No database, migration, RLS, production data, or environment change was required. Local lint/build/browser E2E were not run in that hotfix session.


## 16. Task Kanban optimistic status updates — PR #26 merged

- Owner reported slow status changes on the four-column task Kanban. The prior client waited for `updateTaskStatus` to complete and then called `router.refresh()`, causing the card to wait for the server round-trip and a route refresh.
- The board now moves the card immediately using optimistic local state for both drag-and-drop and the status selector.
- The Server Action persists the change in the background. The affected card shows a small spinner and "Menyimpan status…" while pending; other cards remain interactive.
- If the Server Action rejects or throws, the card rolls back to its previous status and visible feedback is shown.
- The active Kanban route is no longer revalidated for status-only updates and the client no longer calls `router.refresh()`. Event overview and dedicated `/tugas/all` are still revalidated.
- No schema, migration, RLS, database, or production data changes.
- Source-level checks passed: optimistic state is updated before awaiting the Server Action, no `router.refresh()` remains, pending state is per task, spinner and rollback are present, and the active Kanban route is not revalidated. Vercel status for initial PR head `4379df45902c55699ceb4cf279e25cf84c35c0f5` reported `success` / deployment completed. Local lint/build/browser E2E have not been run. Verify Vercel Preview against the exact latest PR #26 head after this documentation update and complete Owner UAT for immediate move, spinner, rollback, and independent concurrent card updates.


## 17. Panitia division management layout — PR #28 in progress

- The main Panitia page no longer embeds the full division list, search, edit, and delete controls.
- It now shows a quick Tambah divisi button that opens the create form in place and a Kelola divisi link to `/events/[id]/panitia/divisions`.
- The quick-add form submits through the existing Owner-validated Server Action and returns to the Panitia page after a successful save.
- The dedicated Kelola divisi page retains the full division CRUD, search by name/description, five-record pagination, and return link.
- This is a UI/layout and route-navigation refinement only. No database schema, migration, RLS, Server Action authorization, or production data changes.
- An earlier PR #28 head received a successful Vercel Preview status. The latest PR #28 Preview check is rate-limited with `Deployment rate limited — retry in 24 hours` (`build-rate-limit`); this is a Preview quota limit, not an application compile result. Local lint/build and browser E2E have not been run by the assistant; complete Owner UAT after a usable Preview is available.


## PR #30 — Stitch-inspired global Owner UI (merged)

PR #30 is merged to `main` at `6ab8e1bccd42edd65f6fef921375f252dc0a64c5`. It establishes the shared Owner topbar, sidebar/mobile navigation, event header/subnavigation, global soft-neutral palette, shared Button/TextField/Alert/ListPagination styling, and separate Member cards. This is presentation-only; no database, migration, RLS, authorization, or production data changes.

## Owner management UI consistency follow-up — in progress

Branch: `feat/stitch-management-ui-polish`, created from the exact PR #30 merge commit. PR #31: https://github.com/Abdul-Fikri/mini-event-management/pull/31 (open, unmerged).

Scope:
- Remove the decorative `01` ordinal tile beside the Divisi event heading; it is a section heading, not a numbered step or record.
- Extend the same Stitch/Panitia visual language to Dashboard, Event lists and create/edit forms, Member lists and create/edit/invitation forms, event overview, Rundown, Tugas Kanban and full task list, Pengadaan, Keuangan (including dedicated category/transaction/commitment views), Ekspor, and Pengaturan Grup.
- Use reusable neutral management surfaces, separate outlined record cards, soft-tinted form/summary panels, consistent input/select treatments, subtle blue links/actions, and muted focus rings on Kanban drag/pending states.
- Keep topbar, sidebar, mobile navigation, event header, and subnavigation from PR #30 as the shared foundation.

Compatibility and safety:
- Preserve existing CRUD, invitation flows, data queries, Server Actions, search/filter, five-record pagination, dedicated routes, validated return paths, optimistic Kanban status updates, and Procurement–Finance linkage.
- Preserve Owner/Panitia role boundaries, group/event scoping, server-side authorization, Supabase RLS, and private cache behavior.
- No database/schema/migration/RLS, environment, production data, or deployment configuration changes are part of this UI work.

Verification:
- Source-level changes are limited to presentation classes/markup and reusable CSS surface classes; source review and exact diff inspection remain required.
- Local `npm run lint`, `npm run build`, and browser E2E have not been run in this environment. Do not claim they passed.
- Latest reviewed implementation/documentation head `8504173e158c6eb82b352640e29543fa6a5381ee` received Vercel Preview `success`. This is a Preview result only; local lint/build/browser E2E remain unrun. Complete Owner desktop/mobile visual UAT and functional regression checks before merge. A Preview result does not establish Production deployment.

### Owner workspace visual consistency — Owner UAT checklist

- [ ] Divisi event heading starts directly with its title; no decorative `01` tile remains.
- [ ] Dashboard summary panels and event/activity lists use the same neutral surface hierarchy.
- [ ] Event list, event create/edit forms, and event overview remain readable on desktop and mobile.
- [ ] Anggota Panitia cards, invitation form, and member create/edit forms use consistent spacing and controls.
- [ ] Rundown cards, PIC/date/time details, edit form, delete action, and five-record pagination remain usable.
- [ ] Tugas Kanban retains all four statuses, drag-and-drop, keyboard/touch status selector, optimistic movement, pending feedback, rollback, and CRUD.
- [ ] Full task list retains status counts, CRUD, and five-record pagination.
- [ ] Pengadaan retains status indicators, linked finance feedback, CRUD, and five-record pagination.
- [ ] Keuangan summary, category/transaction/commitment cards, linked procurement restrictions, CRUD, and each dedicated list remain correct.
- [ ] Ekspor links still download the correct CSV types.
- [ ] Pengaturan Grup logo upload/removal controls remain usable; verify actual upload/removal separately.
- [ ] Shared topbar, sidebar/mobile navigation, event header/subnavigation, button, input, alert, and pagination remain consistent.
- [ ] No excessive blue shadow, glow, saturated decorative background, or cramped record layout.
- [ ] Search/filter, return paths, authorization boundaries, and Owner/Panitia role access show no regressions.


## 5. Panitia add/edit modal UX — implemented in PR #32

Owner requested a focused modal interaction for create/edit actions on the Panitia module so forms do not expand inline among the data cards.

- Add committee member: open modal from the Susunan panitia section action; show only members not yet assigned.
- Edit committee assignment: open modal from the corresponding member card.
- Quick-add division on main Panitia page: open modal.
- Add/edit division on dedicated Kelola divisi page: open modal; no expandable forms inside division cards.
- Keep the list/cards visible and unchanged behind the overlay. Use responsive dialog sizing, scrollable modal content, close button, Escape/backdrop dismissal, focus containment/restoration, and body scroll lock.
- Reuse existing `EventMemberForm`, `DivisionForm`, Server Actions, Zod validation, and validated `return_to` behavior. Success continues through the existing redirect/revalidation; validation feedback stays in the open dialog.
- The initial Panitia phase was extended in the same PR #32 to Rundown, Tasks, Procurement, Finance, and Members; see section 6.
- No database/schema/migration/RLS, authorization, query, or production-data changes.
- PR #32: https://github.com/Abdul-Fikri/mini-event-management/pull/32 — merged by Owner on 25 November 2026 at `905677f977233e7b7784a20081ff50419e681423`. The earlier Preview success on `830a0f60d16ae7ef45a6461d8685213aee4a184f` was for an earlier PR head and is historical; it does not verify the merged/latest production deployment.


## 6. Modal UX rollout — other management pages (PR #32)

Implementation is present in the current PR branch; the following items are source-level implemented, not yet independently runtime-verified:

- [x] Rundown: create/edit schedule item opens a modal; existing date, PIC, time, and return path fields are reused.
- [x] Tasks: create/edit from Kanban and all-tasks list opens a modal; drag-and-drop, optimistic status update, pending indicator, rollback, delete, and pagination logic are retained.
- [x] Procurement: create/edit need opens a modal; status, purchase-date/actual-price validation, finance synchronization, linked transaction restriction, and delete flow are retained.
- [x] Finance: create/edit category and manual transaction opens a modal; linked procurement transactions remain managed from Procurement; commitment details remain informational.
- [x] Members: add/edit member and invitation-link creation open modals; invitation copy link and connected-account state remain in the existing flow.
- [x] Shared modal is reused across modules with close button, Escape/backdrop dismissal, focus handling, body scroll lock, and scrollable responsive content.
- [x] Dedicated EventForm, GroupForm onboarding, and group logo settings remain standalone workflows.
- [x] Existing Server Actions, authorization, group/event scope, validation, database/schema/migration/RLS, and return paths were not intentionally changed by this UI rollout.
- [x] Panitia: tombol Edit penugasan berada sejajar dengan Keluarkan di area aksi kartu; tombol full-width di bawah record dihapus.
- [ ] Run local lint/build and browser E2E, then Owner UAT against latest PR Preview before merge.

Latest PR head at documentation update: `ba45793345ca773a3de244b522042aa5048510ed`. The earlier application commit `830a0f60d16ae7ef45a6461d8685213aee4a184f` had a successful Vercel Preview; that result does not verify the latest head. Local lint/build, browser E2E, and Owner UAT remain pending.


## 26 November 2026 — Rundown action-row refinement

- Current `main` after PR #32 merge: `905677f977233e7b7784a20081ff50419e681423`.
- Owner requested that Rundown cards follow the approved Panitia pattern: **Edit** beside **Hapus** in the card's upper action row, not a full-width edit strip below the data.
- Updated `ScheduleSection` to group Edit and Hapus in a compact right-aligned action row. Edit still opens the existing modal.
- Preserved delete confirmation/action, schedule form, CRUD, pagination, standalone all-rundown route, and validated return path.
- No database/schema/migration/RLS, authorization, validation, business-rule, or production-data changes.
- PR #32 is merged. This follow-up is tracked separately; local lint/build/browser E2E and Owner UAT remain pending.
- PR #33: https://github.com/Abdul-Fikri/mini-event-management/pull/33 — Rundown card action-row refinement; open/unmerged. Exact-head Preview, local lint/build, browser E2E, and Owner UAT pending.

## 26 November 2026 — Management card action consistency (PR #33)

- Owner requested a consistent action placement following Panitia: Edit beside Hapus in the same compact card action row; remove long/full-width Edit strips beneath cards.
- Updated: detailed Tasks, Procurement, Finance budget categories, Finance manual transactions, and Event Division management cards. Rundown was updated in the preceding commit of this PR.
- Already consistent: Panitia (Edit/Keluarkan), Group Members (Edit/Hapus), and Kanban task cards (Edit/Hapus).
- Edit actions retain existing modals; delete confirmation and Server Actions remain unchanged. Procurement-linked Finance transactions remain controlled from Procurement.
- No database/schema/migration/RLS, authorization, validation, or business-rule changes.
- PR #33: https://github.com/Abdul-Fikri/mini-event-management/pull/33 — open/unmerged. Exact latest-head Preview, local lint/build, browser E2E, and Owner UAT pending. No merge or Production deployment.

## 26 November 2026 — Procurement finance-sync pending feedback

- [x] Added a compact Lottie loading animation and **Mencatat ke Keuangan...** label to the legacy procurement Catat ke Keuangan submit button.
- [x] Pending state uses useFormStatus, is scoped to the relevant form, and disables the button during submission.
- [x] Existing Server Action, hidden event/item/return fields, warning content, and sync flow are retained.
- [x] No database/schema/migration/RLS, authorization, finance business logic, or production data changes.
- [ ] Run local lint/build and browser E2E; verify Preview for the exact latest PR head and complete Owner UAT.

PR #33 management action consistency is merged at 322ee62801a9114987b02e9fa13461efc853e518. This loading-feedback fix is a separate follow-up branch.

## 26 November 2026 — Procurement types and loan-return tracking

- [x] Procurement form now distinguishes Pembelian, Peminjaman, and Inventaris tersedia.
- [x] Price, budget category, and purchase date inputs are shown only for purchases; non-purchase form submissions clear finance-only fields.
- [x] Server validation rejects purchase-only statuses for borrowing/inventory and validates Owner/event/PIC/category boundaries as before.
- [x] Added optional planned return date for borrowed items and Owner action to mark a borrowed item returned.
- [x] Procurement cards show type and return status; finance totals/link action are limited to purchase items.
- [x] Authored migration `20261126_procurement_types_and_loans.sql`; existing rows default to purchase. Finance trigger/upsert now explicitly skip and reject non-purchase items.
- [x] Updated initial `supabase/schema.sql` to match the new fields and trigger guards.
- [ ] Owner review and application of the migration to the intended Supabase environment.
- [ ] Local lint/build, browser E2E for purchase/borrow/inventory, exact-head Preview, and Owner UAT.

No production SQL or data was changed by this implementation. Migration is authored only; remote application is unconfirmed.

### PR #35 — review and verification status

PR #35: https://github.com/Abdul-Fikri/mini-event-management/pull/35 (open/unmerged, stacked on PR #34). Vercel Preview status was pending at initial PR head `cafef1ee68d01231bda91a33ad9d99ee98b69d54`. Local lint/build/browser E2E and migration/UAT are not yet verified. Merge PR #34 first, retarget #35 to main, then recheck the exact final Preview and run purchase/borrow/inventory/return scenarios.

## Follow-up UX — procurement form draft preservation (26 November 2026)

- Form Pengadaan mempertahankan nilai field Pembelian dan tanggal rencana pengembalian saat jenis berubah; field terkait disembunyikan tanpa di-unmount.
- Ketika Server Action mengembalikan error, form dipulihkan dari submitted values, termasuk selector jenis/status dan input uncontrolled yang memakai defaultValue.
- Aturan persistence tetap di Server Action: data harga/kategori/tanggal pembelian hanya untuk Pembelian; expected return date hanya untuk Peminjaman.
- Implemented on branch `fix/procurement-form-preserve-draft` based on the merged PR #35 feature branch commit. No database/schema/migration/RLS changes.
- Local lint/build/browser E2E and Owner UAT are not yet run.

PR #36: https://github.com/Abdul-Fikri/mini-event-management/pull/36 — open/unmerged to `main`. It includes the Procurement types/loans dependency from PR #35 (which was merged into a non-main branch) and the form draft-preservation fix. GitHub reported the PR clean/mergeable at the checked head; local lint/build/browser E2E and Owner UAT remain pending.


## 2026-11-28 — Pengelolaan akun Panitia

Source implementation ditambahkan pada branch `feat/member-account-management`: form anggota menggabungkan data Panitia dan kredensial akun, Server Action membuat/memperbarui akun Auth melalui Admin API, daftar anggota menampilkan status akun, dan email akun disimpan pada `members.account_email`.

Migration baru: `supabase/migrations/20261128_member_account_management.sql`. Status deployment/verification belum terkonfirmasi. Migration harus diterapkan pada Supabase sebelum versi ini digunakan; lint/build, Preview, dan Owner/Panitia UAT perlu dilakukan sebelum merge/deploy.


## 1 December 2026 — Panitia own group workspace (in progress)

- Added profile-settings entry from the Panitia workspace and a dedicated `/panitia/pengaturan` page.
- Panitia can create one Owner group using the existing group form; group ownership is derived from the authenticated user.
- Added explicit server-side workspace selection cookie: login defaults linked Panitia accounts to Panitia; Owner workspace entry is through the profile action; logout clears selection.
- `/onboarding` now routes linked Panitia accounts to profile settings.
- No new database migration. Verification is pending: lint/build, direct URL behavior, cookie reset across login/logout, group creation, Owner dashboard access, and Supabase RLS on Preview/test environment.


## Product planning — Master Vendor (1 December 2026)

- Owner proposed a reusable **Master Vendor** directory for vendor/supplier types of any kind used across events.
- Requirements are documented in `docs/VENDOR_MASTER_REQUIREMENTS.md`: group-level reusable vendor records, flexible category/tags, optional contact/service/indicative price fields, event-specific booking/price/PIC details, and future connection to Procurement without bypassing the existing Finance sync rules.
- This is product planning only; Vendor UI, schema, migrations, RLS, and event assignment have not been implemented.

## Engineering standard — file size (1 December 2026)

- Added `docs/CLEAN_CODE_STANDARDS.md` as the project standard.
- Target 300–500 lines/file; evaluate splitting at around 300 lines; hard maximum **600 lines per maintained file**. Do not exceed 600. Split by cohesive responsibility and avoid artificial one-function files.


## Engineering standard — file size (1 December 2026)

- The permitted range for maintained source-code files is 300–600 physical lines; 600 is a strict hard maximum.
- Smaller focused files below 300 lines remain valid. Do not add code just to reach a minimum line count.
- Review splitting around 300–500 lines when responsibilities grow or become mixed. Split by cohesive responsibility.
- Documentation and generated/lock files are not forced to meet a source-code minimum; never manipulate line counts by compressing statements.
- Reference: `docs/CLEAN_CODE_STANDARDS.md`.


## Vendor Management — planning only (1 December 2026)
- Requirements: `docs/VENDOR_MASTER_REQUIREMENTS.md`.
- Flow/logical design: `docs/VENDOR_MANAGEMENT_FLOW_AND_DATA_DESIGN.md`.
- Not implemented: Master Vendor table/schema, `vendor_id` on Procurement, RLS/policies, CRUD UI, Server Actions, vendor selection, and tests.
- No Vendor migration file exists yet; no Vendor SQL should be applied.
- Design reuses existing Procurement → Finance integration. A future Finance expense remains linked through `transactions.procurement_item_id`; do not create a separate payment ledger or duplicate expense.
- PR #39 is open/draft/unmerged; latest reviewed head `907231ba66dd0bdcd599200d6f63a0bb9e7f2f3a`. Preview/build status for this exact head is not verified here.


## Vendor Master status — 1 December 2026

**Status: schema migration draft only; not applied and not runtime implemented.**

- Migration draft: `supabase/migrations/20261201_vendor_master_and_procurement_reference.sql` on branch `feat/vendor-master-migration`.
- It adds group-scoped Master Vendor data, a nullable composite group-scoped `procurement_items.vendor_id`, archive status, Owner CRUD RLS, event-assigned Panitia read policy, and a trigger to keep legacy `supplier` text synchronized when selecting an active vendor.
- Existing Finance integration is intentionally unchanged; the trace remains Finance transaction → Procurement item → Vendor.
- Not yet done: Owner Vendor CRUD/search/archive UI, Server Actions/validation, Procurement vendor selector, integration tests, cross-group/RLS testing, and target Supabase migration application.
- Do not run the migration until the target database's migration history and actual schema are reconciled and the SQL is reviewed.


## Vendor Master — implementation draft (1 December 2026)

**Status: UI and application integration added on PR #40; database migration is still a draft and has not been applied.**

- Owner /vendors page supports create/edit and archive/reactivate. Server Actions use requireGroup, group filters, and Zod validation.
- Master Vendor is available in primary navigation and as an optional selector in Procurement. The selected Vendor's name is synchronized to the existing supplier snapshot; Finance linkage remains unchanged.
- Procurement action checks the presence of vendor_id so legacy Procurement saves remain possible before the migration is applied.
- Migration/RLS draft: supabase/migrations/20261201_vendor_master_and_procurement_reference.sql.
- Pending: lint/build, test database migration application, automated RLS/cross-group tests, verify preview after migration, and review/merge PR #40 after PR #39 dependency is resolved.


## 2 December 2026 — Daftar Tugas export XLSX (in progress)

- Replaced the Daftar Tugas CSV export action with a styled XLSX download in the existing export grid; no extra card is added.
- Workbook fields: Tugas, Deskripsi, PIC, Deadline, Prioritas, Status, Catatan. Priority/status values use the same Indonesian labels as the task UI.
- Workbook uses an Excel Table, blue header, banded rows, autofilter, frozen header, readable column widths, and thin black borders on cells. Download uses the existing fetch/blob loading and error-feedback control.
- Task query remains scoped to the selected event and Owner group; PIC relation uses the exact composite FK `tasks_assigned_to_group_id_fkey`, verified from the live Supabase schema. This avoids repeating the previous rundown export failure caused by guessing an FK name.
- Project Handbook now records export format policy, exact-FK verification, query-error debugging, and required real-file validation.
- PR is draft/open; not merged or deployed. Build/lint, end-to-end download, and Excel open/recovery validation remain pending.


## 2 December 2026 — Pengadaan export XLSX (in progress)

- Replaced the existing Pengadaan / perlengkapan CSV action with XLSX in the same export grid; no extra card is added.
- Preserved the existing export fields: name, specification, quantity, unit, estimated unit price, actual unit price, PIC, status, supplier, and notes. Price values are formatted as Indonesian Rupiah; statuses use the Indonesian labels from the procurement workflow.
- Workbook uses a real Excel Table, blue header, banded rows, autofilter, frozen header, readable column widths, and thin black cell borders. Download uses the existing fetch/blob button with loading/error feedback.
- Verified the PIC relation against live Supabase schema and use exact composite FK `procurement_items_pic_member_id_group_id_fkey` rather than guessing a simple FK name.
- Project Handbook export policy updated; its FK validation and workbook verification requirements remain applicable.
- PR is draft/open; not merged or deployed. Build/lint, end-to-end download, and Excel open/recovery validation remain pending.


## 2 December 2026 — Finance export detail XLSX (PR #51 merged)

- PR #51 converted all six export categories to styled XLSX in the existing export grid. Finance transaction detail preserves the current `public.transactions` fields: type, date, description, amount, budget category, recorder, and reference.
- Finance category and recorder relations use the exact Supabase FKs `transactions_category_id_event_id_fkey` and `transactions_recorded_by_group_id_fkey`; null values have safe display fallbacks.
- The merged finance workbook initially contained transaction detail only. User feedback requested totals and budget context, so the finance summary is being added in a follow-up change.

## 2 December 2026 — Finance export template alignment (PR #53)

- Add two worksheets: `Ringkasan` and `Riwayat Transaksi`.
- Summary metrics: event target budget, total category budget, total income, actual expenses, ordered purchase-type procurement commitment (estimated unit price × quantity; borrowing and inventory are excluded), remaining category budget after actual expense and commitment, cash balance (income − expense), and transaction count.
- Include category-level budget, actual expense, commitment, and remaining amount. Uncategorized actuals/commitments remain included in overall totals and are shown separately when present.
- Use event/group-scoped data from transactions, budget categories, and procurement; procurement-generated finance transactions are not double-counted.
- Workbook layout and styling are matched in code to the user-provided `panggung-transaksi-keuangan-rapi.xlsx` reference (same `Ringkasan` row structure, `Riwayat Transaksi` column order/widths, navy header, grey cell borders, alternating fills, and native numeric currency/date cells). Do not independently redesign this workbook.
- PR #52 was merged before the final template alignment was committed; PR #53 contains the follow-up alignment.
- Route syntax is checked. A workbook-cell bug was found during follow-up: the generic cell writer was stringifying formula objects and numbers. Finance now uses a dedicated writer that emits native `<f>` formula cells and numeric `<v>` cells, while text remains inline strings. The style map was then checked cell-by-cell against the uploaded workbook: title/section heading sizes, row heights, summary alternating fills and boldness, blue manual-input cells, transaction count number format, date and Rupiah formats, and every-cell grey borders were corrected to match the sample. The generated style XML declares 29 cell styles and contains all 29. Build/lint, real download, and Excel/LibreOffice open/recovery validation remain pending. Follow-up from the user's Excel screenshot showed formula cells were missing cached calculation values, making summary metrics and category actuals appear blank. Formula cells now include cached values from the server-side summary/category calculations while retaining formulas; string formula results use the correct cell type. The remaining-budget formula now correctly subtracts actual expense and ordered procurement commitment from total category budget (B6), not event target budget (B5).


## Procurement XLSX template
- User supplied `panggung-pengadaan_rapi.xlsx` as the required export reference. The procurement export is being aligned to its single `Pengadaan` sheet, exact 10-column order, widths, Arial 10 typography, navy #1F3864 header, thin black cell borders, row heights, frozen header, hidden gridlines, and `ProcurementData` Excel Table using `TableStyleMedium2`.
- Quantity and unit prices are native numeric Excel cells; unit prices use an Indonesian Rupiah number format, not preformatted text. Other procurement fields remain text.
- Current implementation branch: `feat/procurement-xlsx-template`. Syntax and static style structure checked; build/lint, actual endpoint download, and Excel/LibreOffice open validation remain pending.


### Daftar Tugas XLSX
- Export Daftar Tugas mengikuti workbook referensi `panggung-daftar-tugas_rapi.xlsx`: 7 kolom dengan urutan Tugas, Deskripsi, PIC, Deadline, Prioritas, Status, Catatan; header navy #1F3864, font Arial 10, border hitam tipis, lebar kolom sesuai contoh, freeze baris pertama, dan Excel Table/filter `TaskData`.
- Deadline ditulis sebagai serial tanggal Excel (bukan teks ISO) dengan format `dd mmm yyyy`, sehingga dapat diurutkan sebagai tanggal.
- Conditional formatting dinamis menggunakan `TODAY()` untuk menandai merah deadline yang sudah lewat saat workbook dibuka, selama status bukan `Selesai`.
- Prioritas: Tinggi merah, Sedang kuning, Rendah hijau. Status: Selesai hijau, Sedang dikerjakan biru, Belum mulai abu-abu. Status database `todo` ditampilkan sebagai `Belum mulai`.
- Validasi syntax route lolos; build/lint, download endpoint aktual, dan uji buka di Excel/LibreOffice masih perlu dijalankan.

## 3 December 2026 — Rundown XLSX template alignment (same PR #57)

- Updated the existing Rundown Acara export in the same task-export PR; no separate PR or additional export card.
- Match the supplied `panggung-rundown_rapi.xlsx` layout: seven columns in this order — Tanggal, Waktu, Agenda, Lokasi, PIC, Catatan, Urutan — with widths 14/18/30/20/18/32/10, Arial 10, navy #1F3864 header with white bold text, thin black cell borders, header row height 30, data row height 22, and left alignment for text / centered date-time-order values.
- Date is written as an Excel serial with `dd mmm yyyy` number format. The combined Waktu column displays zero-padded start and end times as `HH:mm - HH:mm`. Urutan is written as a numeric Excel cell with integer semantics.
- Freeze the first row and retain a filterable Excel Table named `ScheduleData`.
- Note: the single visible Waktu column represents a start–end range; it is formatted as readable zero-padded text because Excel cannot display two independent native time values in one ordinary cell. The date and Urutan columns are native sortable numeric values.
- Build/lint, actual download, and Excel/LibreOffice open/recovery validation remain pending.

## 3 December 2026 — Susunan Panitia XLSX template alignment (same PR #57)

- Align the existing Susunan Panitia export to the supplied `panggung-susunan-panitia_rapi.xlsx` reference: one `Susunan Panitia` sheet with the exact five columns — Nama anggota, Kontak, Divisi, Jabatan, Tanggung jawab.
- Match supplied column widths 24/18/20/22/40, Arial 10, navy #1F3864 header with white bold text, thin #BFBFBF borders, 28-point header row, 24-point data rows, hidden gridlines, frozen first row, and filterable `CommitteeData` Excel Table.
- Keep Kontak as text and center-align it so leading zeroes in phone numbers are preserved; other text columns are left-aligned with the template's indentation.
- No new export card or separate PR; this updates the existing committee XLSX endpoint in PR #57.
- Route syntax and generated workbook structure still need validation; build/lint, actual endpoint download, and Excel/LibreOffice open/recovery validation remain pending.



## 3 December 2026 — Data Anggota XLSX template alignment (same PR #57)

- Align the existing Data Anggota export to the supplied `panggung-data-anggota_rapi.xlsx` reference: sheet `Data Anggota`, exact columns Nama lengkap, Kontak, Email akun.
- Match widths 26/18/34, Arial 10, navy #1F3864 header with white bold text, thin #BFBFBF borders, header row height 28, data row height 22, hidden gridlines, frozen first row, and filterable `MemberData` Excel Table.
- Kontak is written as text with the Excel text number format and centered alignment to preserve leading zeroes. Names and email addresses are left-aligned with the template's indentation.
- No new export card or separate PR; this updates the existing Data Anggota XLSX endpoint in PR #57.
- Route syntax and generated workbook structure need validation; build/lint, actual endpoint download, and Excel/LibreOffice open/recovery validation remain pending.


## 3 December 2026 — Vendor Event search, filters, and pagination

- Simplified the Vendor Event page guidance to plain language: users can add vendors available in the group directory and monitor their collaboration status.
- Added client-side search across vendor name, category, contact, phone, email, event service, and notes.
- Added independent filters for collaboration status (planned/contacted/booked/completed/cancelled) and event connection status (active/archived).
- Added five-record pagination using the shared `ListPagination` component. Changing search or filters resets the page to page one.
- Kept existing event/group-scoped data queries, Server Actions, Procurement/Finance summaries, and status workflows unchanged. No schema, migration, RLS, or production data changes.
- Static review completed; lint/build and browser interaction testing remain pending.

## 11 December 2026 — Keuangan: Guard Transaksi Sponsor & Roster Pencatat Event

- Memperbaiki konsistensi `FinanceSection.js`: transaksi yang terhubung ke penerimaan Sponsor (`sponsor_receipt_id`) kini berstatus baca-saja di Keuangan (tombol Edit/Hapus disembunyikan dan diarahkan ke halaman Sponsor Event), serta pesan error `sponsor_managed` ditampilkan pada halaman utama Keuangan maupun `/keuangan/transactions`.
- Menyelaraskan dropdown `Dicatat oleh` pada seluruh halaman Keuangan Owner dan Panitia (`page`, `transactions`, `categories`) melalui helper `src/lib/events/get-finance-data.js` agar hanya menampilkan anggota yang terdaftar di `event_members` sesuai validasi server `saveTransaction`, sambil tetap mempertahankan nama pencatat lama pada riwayat transaksi.
- Mengekstrak kalkulasi dan klasifikasi sumber transaksi ke `src/lib/events/finance.js` serta menambahkan unit test pada `tests/finance-helpers.test.mjs`. Tidak ada perubahan schema/migration database.

## 21 December 2026 — Batch 2: Refactor Modul Ekspor XLSX & Unit Tests

- Memecah `src/app/api/events/[id]/export/[type]/route.js` dari 726 baris menjadi 141 baris agar mematuhi batas maksimal 600 baris pada `docs/CLEAN_CODE_STANDARDS.md`.
- Mengekstrak utilitas ZIP/XML, builder workbook (Data Anggota, Susunan Panitia, Rundown Acara, Daftar Tugas, Pengadaan, Keuangan), agregasi ringkasan Keuangan, serta konfigurasi/mapper ke `src/lib/exports/` (`xlsx.js`, `workbooks-core.js`, `finance-workbook.js`, `event-export-config.js`) tanpa mengubah kontrak HTTP, otorisasi Owner/Panitia, header cache, nama sheet/tabel, rumus, maupun styling XLSX.
- Memperluas `tests/export-helpers.test.mjs` untuk memverifikasi isi ZIP/XML semua workbook, escaping karakter khusus XML, proteksi formula CSV, serial tanggal Excel, conditional formatting tugas, dan agregasi ringkasan Keuangan. Tidak ada perubahan schema/migration database.

## 21 December 2026 — Batch 3: Penguatan Validasi Sponsor & Audit UI

- Mengekstrak konstanta status/tipe, helper tanggal kalender & nominal/jumlah, schema Zod, serta guard kelayakan penerimaan dana ke `src/lib/validators/sponsor.js` selaras dengan constraint SQL `event_sponsor_management` dan `sponsor_receipt_limit_guard`.
- Memperketat `src/actions/event-sponsors.js`: validasi allowlist status kontribusi, validasi tanggal kalender `due_date` dan batas `quantity` pada benefit, penolakan nilai nominal kosong, pemblokiran penerimaan dana pada kontribusi `cancelled` (`contribution_cancelled`), serta pemetaan kode `23514` ke `over_receipt` tanpa membocorkan detail DB.
- Memperbarui `src/components/events/EventSponsorManager.js`: memakai konstanta label tunggal dari `sponsor.js`, menambahkan pesan error `contribution_cancelled`, dan mengubah tanggal default penerimaan dana dari UTC ke `getTodayJakartaDate()` (Asia/Jakarta). Tidak ada perubahan schema/migration database.
- Menambahkan unit test pada `tests/sponsor-validators.test.mjs`. Rekomendasi lanjutan: pencarian, filter status, pagination 5 item, dan form modal pada Sponsor Event agar selaras dengan Vendor Event.

## 21 December 2026 — Batch 4: UX Sponsor Event (Pencarian, Filter, Pagination, Modal, Catatan Benefit)

- Mengekstrak helper murni daftar sponsor (`filterSponsors`, `paginateItems`, `summarizeEventSponsors`, `SPONSOR_ERROR_MESSAGES`) ke `src/lib/events/sponsors.js`.
- Memecah kartu sponsor ke `src/components/events/EventSponsorCard.js` dan memperbarui `src/components/events/EventSponsorManager.js` menjadi Client Component selaras pola `EventVendorManager.js`: pencarian case-insensitive (nama, kontak, paket, email, telepon, catatan), filter status berdasarkan `SPONSOR_STATUSES`, tombol Reset, pagination 5 item dengan `ListPagination` (otomatis kembali ke halaman 1 saat query/filter berubah), serta dialog modal `+ Tambah Sponsor` dengan `Modal`.
- Menambahkan field opsional `notes` pada form **Tambah benefit** dan menampilkan `benefit.notes` yang tersimpan (sesuai kolom `sponsor_benefits.notes` dan `sponsorBenefitSchema`). Kesamaan alur Owner & Panitia, alert error (`contribution_cancelled`, `over_receipt`), serta tanggal default `getTodayJakartaDate()` tetap dipertahankan.
- Menambahkan unit test pada `tests/sponsor-list.test.mjs`. Tidak ada perubahan schema/migration database.

## 21 December 2026 — Batch 5: Penguatan Validasi Vendor Event & Sinkronisasi Label

- Mengekstrak allowlist status, label, pesan error, schema Zod, dan helper `buildEventVendorStatusPayload` ke `src/lib/validators/event-vendor.js` selaras dengan constraint SQL `event_vendor_associations`.
- Memperketat `src/actions/event-vendors.js`: validasi UUID untuk `event_id`, `vendor_id`, dan `event_vendor_id` sebelum query database, batas panjang `service_snapshot` (300) dan `notes` (1.000), allowlist `booking_status` dan `status`, serta error handling aman dengan paritas Owner/Panitia (`requireEventAccess`).
- Menyelaraskan `src/components/events/EventVendorManager.js` untuk memakai `EVENT_VENDOR_BOOKING_LABELS`, `EVENT_VENDOR_STATUS_LABELS`, dan `EVENT_VENDOR_ERROR_MESSAGES` dari sumber tunggal `event-vendor.js`.
- Menambahkan unit test pada `tests/event-vendor-validators.test.mjs`. Tidak ada perubahan schema/migration database.

## 21 December 2026 — Batch 6: Konsolidasi Roster Event & Status Pending Form

- Membuat helper terpusat `src/lib/events/get-event-roster.js` untuk deduplikasi ID `event_members`, pemisahan `activeMembers` (dropdown PIC/penanggung jawab/pencatat) dari `members` (gabungan dengan `historicalMemberIds` opsional), pengurutan nama `id-ID`, penggunaan ulang `assignments` agar tidak menambah round trip DB, serta penanganan error query eksplisit.
- Mengonsolidasikan 12 route Owner & Panitia (`rundown`, `rundown/all`, `tugas`, `tugas/all`, `pengadaan`, `pengadaan/all`) serta `src/lib/events/get-finance-data.js` agar memakai `getEventRoster` dengan pemeriksaan error query utama.
- Menambahkan varian `success` pada `src/components/ui/Button.js` (yang sudah terhubung ke `useFormStatus` dan `AppLoadingProvider`), memigrasikan 5 tombol submit pada `EventSponsorCard.js` ke `<Button>`, serta menambahkan `pendingText` kontekstual di `EventSponsorManager.js` dan `EventVendorManager.js` untuk mencegah double submit.
- Menambahkan unit test `tests/event-roster.test.mjs` (4 test). Verifikasi aktual: `npm test` 37/37 pass, `npm run lint` exit 0, `npm run build` exit 0 (19/19 halaman statis). Tidak ada perubahan schema/migration database.

## Rekapitulasi Riwayat Batch 1–7 & Next Plan

| Batch | Waktu Aktual (WIB) | Ringkasan | Verifikasi Aktual |
| --- | --- | --- | --- |
| Batch 1 | 2026-12-11 09:53:31–09:57:26 | Baseline hijau (HEAD `dffaefd`, 2 draft SQL migration belum di-apply); Finance Sponsor-Link Guard & Event-Scoped Recorder Roster (16 file + `tests/finance-helpers.test.mjs`). | `npm test` 14/14 pass, lint exit 0, build exit 0 (19/19 pages) |
| Batch 2 | 2026-12-21 08:32:04–08:35:11 | Refactor ekspor XLSX `route.js` (726 → 141 baris) ke `src/lib/exports/` + perluasan `tests/export-helpers.test.mjs`. | `npm test` 18/18 pass, lint exit 0, build exit 0 (19/19 pages) |
| Batch 3 | 2026-12-21 08:35:58–08:37:52 | Penguatan validasi server Sponsor (`src/lib/validators/sponsor.js`, `src/actions/event-sponsors.js`, `EventSponsorManager.js`, `tests/sponsor-validators.test.mjs`). | `npm test` 25/25 pass, lint exit 0, build exit 0 (19/19 pages) |
| Batch 4 | 2026-12-21 08:38:36–08:40:17 | UX Sponsor Event (`src/lib/events/sponsors.js`, `EventSponsorCard.js`, `EventSponsorManager.js`: search, filter status, pagination 5 item, Modal, `notes` benefit, `tests/sponsor-list.test.mjs`). | `npm test` 29/29 pass, lint exit 0, build exit 0 (19/19 pages) |
| Batch 5 | 2026-12-21 08:41:11–08:42:46 | Penguatan validasi Zod Vendor Event (`src/lib/validators/event-vendor.js`, `src/actions/event-vendors.js`, `EventVendorManager.js`, `tests/event-vendor-validators.test.mjs`). | `npm test` 33/33 pass, lint exit 0, build exit 0 (19/19 pages) |
| Batch 6 | 2026-12-21 09:47:13–09:49:40 | Konsolidasi roster `event_members` (`src/lib/events/get-event-roster.js`, 12 route rundown/tugas/pengadaan Owner & Panitia, `get-finance-data.js`), feedback pending `useFormStatus` (`Button.js`, `EventSponsorCard.js`, `EventSponsorManager.js`, `EventVendorManager.js`), `tests/event-roster.test.mjs`. | `npm test` 37/37 pass, lint exit 0, build exit 0 (19/19 pages) |
| Batch 7 | 2026-12-21 15:00:49.529–15:12:16.982 | UUID/date/SQL-aligned validator hardening, explicit query errors for Schedule/Tasks/Procurement/Event Divisions, Procurement–Finance guard tests, and >300-line UI decomposition recommendations. | `npm test` 55/55 pass (0 fail, 0 skipped), lint exit 0, build exit 0 (19/19 pages) |

**Next Plan:**
- **Batch 8:** completed. Procurement, Sponsor, Committee, Event Form, and Task Kanban decompositions have been implemented and verified locally.
- **Verifikasi lanjutan:** Owner dapat melakukan UAT Preview/staging dan pemeriksaan unduhan XLSX. Pengguna melaporkan dua migration Desember 2026 telah diterapkan ke Supabase Production; laporan tersebut tidak diverifikasi atau diubah oleh pekerjaan Batch 7 ini.
- **Persetujuan Owner:** tidak ada operasi database yang dilakukan. Commit, push, pembuatan PR, dan operasi deployment tetap di luar scope ini dan memerlukan instruksi/otorisasi terpisah.
