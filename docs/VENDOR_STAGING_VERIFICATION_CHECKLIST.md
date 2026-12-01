# Master Vendor — Staging Verification Checklist

Status: **test plan only**. This checklist does not apply migrations or alter any database. Run it only against a dedicated Supabase staging/test project after reviewing the migration history and current schema.

Related migration: `supabase/migrations/20261201_vendor_master_and_procurement_reference.sql`

## 0. Before applying the migration

- [ ] Confirm the target is staging/test, not production.
- [ ] Confirm the migration history does not already record this migration.
- [ ] Review the actual definitions of `groups`, `events`, `event_members`, `procurement_items`, `transactions`, and the existing RLS policies.
- [ ] Confirm `public.is_event_member(uuid)` and `public.set_updated_at()` exist and match the migration assumptions.
- [ ] Confirm the existing Procurement → Finance migration has been applied in the test database.
- [ ] Take a database backup/snapshot or use a disposable database.
- [ ] Apply the migration through the project's approved migration workflow; do not paste it into production SQL Editor as an ad-hoc change.

## 1. Test identities and fixtures

Prepare authenticated test identities and records:

- [ ] Owner A with Group A.
- [ ] Owner B with Group B.
- [ ] Panitia A assigned to Event A1 in Group A.
- [ ] Panitia A not assigned to Event A2 in Group A.
- [ ] Event A1 and A2 belong to Group A; Event B1 belongs to Group B.
- [ ] Existing Procurement item without `vendor_id` and a legacy supplier string.
- [ ] Procurement item with a linked Finance expense, created through the existing purchase flow.

Use only disposable test data. Record the IDs in the test run notes; do not put real personal contact details in fixtures.

## 2. Owner Master Vendor CRUD

As Owner A:

- [ ] Create an active Vendor in Group A.
- [ ] Edit name and optional fields; confirm `updated_at` changes.
- [ ] Confirm duplicate trimmed/case-insensitive Vendor names in Group A are rejected.
- [ ] Confirm the same Vendor name may exist independently in Group B.
- [ ] Archive and reactivate a Vendor.
- [ ] Confirm Owner A cannot read, update, or delete Owner B's Vendor by changing the ID.
- [ ] Confirm archive is non-destructive and referenced historical Procurement remains readable.

Expected: all mutations are group-scoped; unauthorized IDs do not expose or modify another group's data.

## 3. Panitia permissions

As Panitia A:

- [ ] Read the Vendor directory for Group A when assigned to an event in that group.
- [ ] Confirm Panitia cannot insert, update, archive, or delete Master Vendor rows.
- [ ] Confirm Panitia not assigned to any event in Group A cannot read Group A's Vendor directory.
- [ ] Confirm Panitia cannot attach a Group B Vendor to a Group A Procurement item.
- [ ] Confirm event assignment and group scope are checked by existing Procurement authorization as well as Vendor RLS.

Expected: read-only access is limited to group event membership; Vendor master writes remain Owner-only.

## 4. Procurement integration

As authorized Owner/Panitia for Event A1:

- [ ] Save a legacy Procurement item with no Vendor; confirm it still saves and supplier text is retained.
- [ ] Select an active Group A Vendor; confirm `vendor_id` is saved and `supplier` snapshot matches the Vendor name.
- [ ] Confirm a Vendor selection alone does not create a Finance transaction.
- [ ] Attempt to select an archived Vendor for a new item; confirm rejection.
- [ ] Confirm a previously linked archived Vendor remains attached/readable on its historical item.
- [ ] Attempt a cross-group Vendor ID; confirm database FK/server validation rejects it.
- [ ] Confirm a Vendor can be used by multiple Procurement items/events in the same group.

## 5. Procurement → Finance idempotency

Use a disposable Procurement purchase item with valid category, quantity, actual unit price, and purchase date.

- [ ] Move the item to the existing purchased/ready state and confirm one linked expense is created.
- [ ] Repeat the save/update action; confirm the same `transactions.procurement_item_id` is reused and no duplicate expense appears.
- [ ] Change the Procurement supplier snapshot through the Vendor rename path; confirm the existing linked expense reference updates according to the current implementation policy.
- [ ] Confirm the expense remains linked to the same Procurement item, event, and group.
- [ ] Confirm manual Finance actions still reject editing/deleting the linked Procurement expense, consistent with existing behavior.
- [ ] Confirm an ordered item remains a commitment and does not create an actual expense.

Expected: one linked expense per Procurement item, maintained by the existing unique `procurement_item_id` path.

## 6. Vendor rename behavior

- [ ] Rename a Vendor referenced by multiple Procurement items.
- [ ] Confirm the supplier snapshot updates only for items referencing that Vendor in the same group.
- [ ] Confirm the existing Finance sync trigger updates the existing linked expense, not a second row.
- [ ] Confirm Procurement items without that Vendor and other groups are unaffected.

**Policy note:** current implementation uses the current Master Vendor name in the supplier snapshot and linked Finance reference. If product requirements prefer immutable purchase-time supplier names, change and test this policy before production migration.

## 7. Regression and completion

- [ ] Existing Procurement items with `vendor_id = null` continue to work.
- [ ] Existing Procurement status transitions and budget commitment totals remain unchanged.
- [ ] Existing Finance transaction totals and linked records remain correct.
- [ ] No RLS policy grants Panitia Vendor write access.
- [ ] Capture test evidence and failures; fix before marking PR #40 ready for review.
- [ ] Run the project's build/lint checks after migration-backed code is exercised.

## SQL spot checks (read-only)

Run only after migration has been applied to the staging database. These queries inspect schema and relationships; they do not insert, update, or delete data.

```sql
-- Confirm the Vendor table and reference column exist.
select to_regclass('public.vendors') as vendors_table;

select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'procurement_items'
  and column_name in ('vendor_id', 'supplier')
order by column_name;

-- Confirm Vendor RLS is enabled.
select relrowsecurity, relforcerowsecurity
from pg_class
where oid = 'public.vendors'::regclass;

-- Confirm composite group integrity constraint exists.
select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.procurement_items'::regclass
  and conname = 'procurement_items_vendor_id_group_fkey';

-- Inspect any linked expenses whose Procurement item has a Vendor.
select t.id as transaction_id,
       t.procurement_item_id,
       p.vendor_id,
       p.supplier,
       t.reference
from public.transactions t
join public.procurement_items p
  on p.id = t.procurement_item_id
 and p.event_id = t.event_id
 and p.group_id = t.group_id
where p.vendor_id is not null
order by t.created_at desc;
```

Do not use SQL Editor as an authenticated-user RLS test substitute. Test policies through authenticated sessions with the actual Owner and Panitia test accounts.
