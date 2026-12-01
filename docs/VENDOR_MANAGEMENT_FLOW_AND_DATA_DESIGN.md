# Vendor Management — Flow & Logical Data Design

Status: **design proposal; not implemented**. This document is the next planning step after `docs/VENDOR_MASTER_REQUIREMENTS.md`. It does not authorize a database migration, UI, Server Action, or production change.

## 1. Product decisions proposed for MVP

1. Master Vendor is group-owned and reusable across that group's events.
2. No vendor login, vendor portal, or external vendor account in MVP.
3. Owner manages the group vendor directory. Panitia may see/use a vendor only within assigned event permissions; Panitia cannot edit the group master in MVP.
4. A vendor can be selected for an event without immediately creating a Finance transaction.
5. When the vendor is procured, use the existing Procurement module and its established Procurement → Finance integration. Do not create a parallel vendor-payment ledger or duplicate Finance transaction.
6. Event-specific price, quantity, service, PIC, booking state, and requirements must not overwrite Master Vendor information.
7. Categories/tags should remain flexible. Avoid a fixed exhaustive vendor-type enum.
8. Vendor records are archived rather than hard-deleted when historical event/procurement references exist.

These are recommended MVP decisions for review, not schema changes already applied.

## 2. User flow

### A. Manage the group directory (Owner)

1. Owner opens **Vendor / Master Vendor** from the group workspace.
2. Search/filter by name, category/tag, and active/archive status.
3. Owner creates or edits the reusable vendor profile.
4. Owner may archive a vendor. Archived vendors are excluded from new selections by default but remain visible in history.

### B. Use a vendor in an event

1. Owner or authorized Panitia opens the event's **Pengadaan** flow.
2. Select an existing Master Vendor; show relevant contact/service details for reference.
3. Enter event-specific item/service, quantity, event date, internal PIC, quote/final agreed amount, requirements, and notes in the appropriate event/procurement record.
4. If the vendor is not in Master Vendor, MVP should allow a deliberate choice: add it to the group directory first, then select it. Do not silently create duplicates.
5. The selected vendor reference and event-specific details remain scoped to the event/group.

### C. Procurement and Finance

1. Selecting/associating a vendor alone creates no financial transaction.
2. Creating a procurement item follows the existing procurement status and budget rules.
3. When an item reaches the existing state that creates an ordered commitment, retain the current commitment behavior.
4. When an item reaches the existing purchased/ready state, retain the current linked-expense behavior.
5. The linked Finance expense must be traceable to its procurement item and therefore to the selected vendor/event.
6. Updating or retrying the same procurement action must update/reuse its existing linked Finance record according to current behavior; it must not create duplicate expenses.
7. Manual Finance transactions remain available as currently implemented. Vendor-linked procurement expenses should be managed through Procurement, not separately recreated as manual expenses.

## 3. Logical data model

The names below are **logical entities**, not approved physical table names. During implementation, inspect the current migrations/schema and map these concepts onto existing tables where possible.

### Master Vendor

One reusable profile owned by one group.

| Attribute | Purpose |
|---|---|
| id | Stable vendor identifier |
| group_id | Owner group boundary |
| name | Vendor/business or provider name |
| category / tags | Flexible classification |
| contact_name, phone, email | Optional contact details |
| address, website | Optional location/reference |
| description, services, service_area | Optional profile details |
| indicative_price / price_note | Optional reference only; not a commitment |
| status | active or archived |
| created_at, updated_at | Audit timestamps |

Avoid making all contact fields mandatory. Define normalization and deduplication rules before implementation.

### Event Vendor association (optional logical layer)

A link between a group vendor and its use in an event, if the product needs a vendor booking/relationship view separate from procurement.

| Attribute | Purpose |
|---|---|
| id | Association identifier |
| group_id, event_id | Tenant/event scope |
| vendor_id | Reference to Master Vendor |
| service_snapshot | What this vendor is providing for this event |
| internal_pic_id | Internal responsible person, validated against event roster |
| booking_status | Event relationship/booking status, if separate from procurement |
| agreed_price, quantity, event_date | Event-specific commercial details |
| requirements, notes | Event-specific details |
| created_at, updated_at | Audit timestamps |

**MVP recommendation:** Do not create a separate Event Vendor table unless the app needs booking/communication statuses that are not represented by existing Procurement items. If procurement is the only event usage workflow, attach the vendor reference directly to the existing procurement item and avoid a redundant association table.

### Existing Procurement and Finance records

- Extend/reuse the current procurement item to reference the selected Master Vendor (nullable to preserve existing items and any supported non-vendor procurement).
- Preserve existing procurement item fields, budget category, status transitions, and current Finance link.
- Keep Finance transaction as the financial source of truth. Do not store an independent vendor balance/payment ledger in the vendor module.
- If the existing finance link is a one-to-one procurement expense, preserve that cardinality and idempotent create/update behavior.
- Vendor name/contact snapshots may be retained for historical display if needed, but the stable vendor reference should remain where possible; archival must not break history.

## 4. Relationship sketch

```text
Group
  └── Master Vendor (many)
        └── selected by Procurement Item (many, across events)
              ├── Event
              ├── Budget Category
              └── linked Finance Expense (existing integration)
```

The same Master Vendor may be referenced by procurement items in multiple events in the same group. Cross-group references must be rejected server-side and by database policies.

## 5. Data integrity and authorization

- Every vendor query/mutation must derive and validate group scope from the authenticated Owner/group context; never trust a submitted group_id alone.
- Validate vendor.group_id equals procurement/event group_id before attaching it.
- Validate event and internal PIC against the same group and event roster using the existing project pattern.
- RLS must prevent reading or mutating another group's vendor, including through direct IDs.
- Panitia authorization must be event-scoped and consistent with existing Panitia read-only behavior unless a separate permission is explicitly approved.
- Archive is non-destructive. Do not hard-delete a vendor with historical references.
- Preserve the existing Finance transaction uniqueness/link rules to prevent duplicate expense creation.

## 6. Migration and implementation sequence

1. Review current migrations and actual Procurement/Finance schema, including the migration that introduced the linked expense/commitment behavior.
2. Confirm whether existing procurement rows already have a suitable vendor field/reference.
3. Decide physical schema only after that review; avoid duplicate tables/columns.
4. Add nullable vendor reference and appropriate indexes/constraints if required.
5. Add RLS/policies and server-side validation before exposing UI.
6. Implement Owner Master Vendor CRUD/search/archive.
7. Integrate vendor selection into existing Procurement form.
8. Verify Finance linked expense and ordered commitment behavior remains unchanged and idempotent.
9. Test cross-group access, archived vendor history, multiple events using one vendor, old procurement rows, and repeat status updates.

## 7. MVP acceptance tests

- Owner can create, edit, search, filter, and archive a group vendor.
- One vendor can be used by procurement items in multiple events of the same group.
- Vendor profile indicative price is not overwritten by event final price.
- Choosing a vendor or creating a draft procurement item does not create a Finance transaction by itself.
- Existing procurement status transitions still create/update the expected commitment/expense in Finance.
- Repeated update/retry does not create duplicate Finance expenses.
- Finance record can be traced to procurement item, event, and vendor.
- Another group's vendor cannot be fetched or attached by manipulating IDs.
- Archived vendor cannot be selected for new procurement by default but remains visible in historical records.
- Existing procurement/Finance records without a vendor continue to work.

## 8. Out of scope for MVP

- Vendor login/portal or vendor-side account management.
- Vendor payments, invoice upload/approval workflow, accounts payable aging, or vendor balance ledger.
- Global/shared vendor directory across Owner groups.
- Automatic vendor payment or bank integration.
- A separate booking module unless discovery shows Procurement does not represent the required booking lifecycle.


## 9. Existing schema findings (reviewed 1 Dec 2026)

Reviewed the merged Procurement → Finance migration `supabase/migrations/20261111_procurement_finance_integration.sql` and the current `src/actions/procurement.js` / `src/actions/finance.js` behavior.

Existing integration already provides:
- `procurement_items` with event/group scope, supplier text, purchase status, quantity, actual unit price, category, and purchased date (some fields were added by existing migrations).
- `transactions.procurement_item_id` as a unique nullable link to a Finance expense.
- Composite event/group foreign-key integrity for the Procurement ↔ Finance link.
- Trigger-based create/update of one linked expense when a purchase reaches `purchased` or `ready`.
- Linked expense synchronization from procurement fields, and Finance-side protection from editing/deleting linked expenses.
- `ordered` items contribute to budget commitments but do not count as actual cash expenses.

The existing migration is present in repository history; repository presence does not prove it has been applied to the target Supabase database.

### Refined MVP mapping

- Keep `procurement_items.supplier` for backward compatibility and historical display. It is currently free-text supplier information.
- Add a nullable stable `vendor_id` reference to `procurement_items` when the vendor feature is implemented. Existing procurement rows remain valid with `vendor_id = null`.
- Master Vendor should be group-scoped, with a unique composite key such as `(id, group_id)`; the Procurement reference should validate `(vendor_id, group_id)` against that key so cross-group attachment is impossible at the database level.
- On selection, synchronize `supplier` to the vendor's display name for compatibility with current Procurement/Finance UI and the existing expense trigger. Keep `vendor_id` as the canonical identity; do not rely on supplier text for joins.
- The existing Finance transaction should continue to reference the Procurement item via `procurement_item_id`. A separate `transactions.vendor_id` is not required for MVP because the trace path is Finance transaction → Procurement item → Master Vendor.
- Current implementation policy: renaming a Master Vendor refreshes the linked Procurement supplier snapshot. If the Procurement item already has a Finance expense, the existing Procurement → Finance synchronization updates that same linked transaction's reference (unique `procurement_item_id`), rather than creating a duplicate. This is an intentional current-name display policy; confirm whether immutable purchase-time snapshots are preferred before production migration.
- No new event-vendor association table is recommended for MVP: the existing Procurement item already represents the event's purchased requirement. Add a separate event association only if a real booking/communication workflow requires fields not represented by Procurement.

This refines the earlier generic model: reuse the current Procurement and Finance structures rather than introducing a second procurement or vendor-payment layer.


## 10. Migration draft and implementation status (1 December 2026)

A draft migration now exists at `supabase/migrations/20261201_vendor_master_and_procurement_reference.sql` on branch `feat/vendor-master-migration`.

The schema audit confirmed the existing Owner RLS pattern (`groups.owner_id = auth.uid()`), Panitia read-only event helper (`public.is_event_member(event_id)`), and the existing `procurement_items.supplier` text snapshot used by the Finance expense trigger. The draft therefore:

- Creates `public.vendors` as group-owned reusable master data.
- Adds nullable `procurement_items.vendor_id` with a composite `(vendor_id, group_id)` FK.
- Keeps `supplier` as a compatibility snapshot and syncs it when an active vendor is selected.
- Restricts Owner CRUD to their group; Panitia assigned to an event in that group can read the group's master vendor list to select a vendor. Panitia cannot manage master records.
- Preserves the existing Finance linkage and does not create a separate vendor-payment ledger.

The migration is **not applied** to Supabase. The Vendor feature is not runtime-complete: UI, Server Actions, validators, Procurement selection, and automated tests remain. Before migration application, reconcile remote migration history/schema and review the SQL with the Owner.


## 11. Application progress (1 December 2026)

Owner Master Vendor CRUD/archive UI and the optional Procurement selector have been added to the stacked PR #40. The Server Action scopes reads/writes to the Owner's group and rejects archived vendors for new Procurement. The selected Vendor name is retained in the existing supplier snapshot for Finance compatibility.

The migration is still unapplied. Before the column exists, Procurement omits vendor_id and continues using the manual supplier field. Panitia read policy was refined to permit read access to a group's vendor master only when the Panitia is assigned to an event in that group; mutation remains Owner-only.


### Vendor rename synchronization review (1 December 2026)

Code review found that editing a Master Vendor name would otherwise leave the existing `procurement_items.supplier` snapshot stale, even though the Procurement UI displays the current name through `vendor_id`. The Vendor migration draft now adds an `after update of name` trigger to update supplier snapshots for linked Procurement items. The existing Finance synchronization trigger listens to supplier updates and upserts the same unique `transactions.procurement_item_id` expense, so this path should update the existing linked expense rather than create a second one.

This behavior is implemented in the migration draft only and has **not been tested against Supabase**. Confirm the intended historical naming policy and verify trigger/RLS behavior in a test database before applying.


## 12. Event Vendor association — implementation update (1 December 2026)

Implemented in branch `feat/event-vendor-management` and applied as Supabase migrations `event_vendor_associations` and `event_vendor_policy_hardening`:

- Added `public.event_vendors` to link a group Master Vendor to a specific event, with event-specific service description, booking progress, and active/archived association status.
- Existing Procurement items with a `vendor_id` are backfilled into the association table, so historical vendor usage appears in Vendor Event.
- Event Vendor is an event-level relationship/management view. It does not store purchase prices or create Finance transactions.
- Procurement now validates that a selected Master Vendor is connected to the current event. Existing Procurement → Finance integration remains the source of linked expenses through `procurement_item_id`.
- The Event Vendor page summarizes Procurement items and linked Finance expense amounts for each vendor; these values are read-only summaries.
- Master Vendor page microcopy explicitly distinguishes reusable vendor information from event-specific pricing and transactions.
