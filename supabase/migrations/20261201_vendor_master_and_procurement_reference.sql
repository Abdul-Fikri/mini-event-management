-- Master Vendor directory scoped to an Owner group.
-- Additive; preserves supplier snapshots and existing Procurement/Finance links.
-- Review remote migration history and schema before applying to Supabase.
begin;

-- Fail early with a clear message if prerequisite migrations/schema are absent.
do $$
begin
  if to_regclass('public.groups') is null
     or to_regclass('public.procurement_items') is null then
    raise exception 'Vendor migration requires groups and procurement_items tables.';
  end if;
  if to_regprocedure('public.set_updated_at()') is null then
    raise exception 'Vendor migration requires public.set_updated_at() from the initial schema.';
  end if;
  if to_regprocedure('public.is_event_member(uuid)') is null then
    raise exception 'Vendor migration requires 20261108_owner_panitia_foundation.sql (is_event_member).';
  end if;
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public'
       and table_name = 'procurement_items'
       and column_name = 'supplier'
       and data_type = 'text'
  ) then
    raise exception 'Vendor migration requires procurement_items.supplier text column.';
  end if;
end;
$$;

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category text check (char_length(btrim(category)) <= 80),
  tags text[] not null default '{}' check (cardinality(tags) <= 20),
  contact_name text check (char_length(btrim(contact_name)) <= 120),
  phone text check (char_length(btrim(phone)) <= 60),
  email text check (char_length(btrim(email)) <= 254),
  address text check (char_length(btrim(address)) <= 500),
  website text check (char_length(btrim(website)) <= 500),
  service_area text check (char_length(btrim(service_area)) <= 200),
  description text check (char_length(btrim(description)) <= 1000),
  indicative_price_note text check (char_length(btrim(indicative_price_note)) <= 250),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vendors_id_group_key unique (id, group_id),
  constraint vendors_group_fkey foreign key (group_id)
    references public.groups (id) on delete cascade
);

create unique index vendors_group_name_uidx
  on public.vendors (group_id, lower(btrim(name)));
create index vendors_group_status_idx
  on public.vendors (group_id, status, lower(name));

alter table public.procurement_items add column vendor_id uuid;

alter table public.procurement_items
  add constraint procurement_items_vendor_id_group_fkey
  foreign key (vendor_id, group_id)
  references public.vendors (id, group_id)
  on delete restrict;

create index procurement_items_vendor_idx
  on public.procurement_items (vendor_id) where vendor_id is not null;

-- vendor_id is canonical; supplier remains the compatible display snapshot.
create or replace function public.sync_procurement_vendor_snapshot()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  vendor_name text;
  vendor_status text;
begin
  if new.vendor_id is null then return new; end if;
  if tg_op = 'UPDATE' then
    if new.vendor_id is not distinct from old.vendor_id then
      return new;
    end if;
  end if;

  select v.name, v.status into vendor_name, vendor_status
    from public.vendors v
   where v.id = new.vendor_id and v.group_id = new.group_id;

  if not found then
    raise exception 'Vendor tidak ditemukan pada grup Procurement ini.'
      using errcode = '23503';
  end if;
  if vendor_status <> 'active' then
    raise exception 'Vendor arsip tidak dapat dipilih untuk pengadaan baru.'
      using errcode = '23514';
  end if;

  new.supplier := vendor_name;
  return new;
end;
$$;

drop trigger if exists procurement_sync_vendor_snapshot on public.procurement_items;
create trigger procurement_sync_vendor_snapshot
  before insert or update of vendor_id on public.procurement_items
  for each row execute function public.sync_procurement_vendor_snapshot();

drop trigger if exists vendors_set_updated_at on public.vendors;
create trigger vendors_set_updated_at
  before update on public.vendors
  for each row execute function public.set_updated_at();

alter table public.vendors enable row level security;
revoke all on public.vendors from anon, authenticated;
grant select, insert, update, delete on public.vendors to authenticated;

create policy vendors_owner_all on public.vendors
  for all to authenticated
  using (exists (
    select 1 from public.groups g
     where g.id = vendors.group_id and g.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.groups g
     where g.id = vendors.group_id and g.owner_id = (select auth.uid())
  ));

-- Panitia assigned to any event in this group can read the master list
-- to choose a vendor for new Procurement. Their event scope is enforced again
-- when saving the Procurement item; Owner-only policy still controls writes.
create policy vendors_panitia_read on public.vendors
  for select to authenticated
  using (
    exists (
      select 1
        from public.events e
       where e.group_id = vendors.group_id
         and public.is_event_member(e.id)
    )
  );

revoke all on function public.sync_procurement_vendor_snapshot() from public, anon;
grant execute on function public.sync_procurement_vendor_snapshot() to authenticated;

comment on table public.vendors is
  'Reusable Master Vendor directory owned by one Owner group. Archive rather than delete referenced vendors.';
comment on column public.procurement_items.vendor_id is
  'Nullable stable Master Vendor reference. supplier remains a compatibility/display snapshot.';
comment on column public.procurement_items.supplier is
  'Legacy supplier display snapshot; vendor_id is canonical when present.';



-- Keep the legacy supplier snapshot (and its linked Finance reference) current
-- when an Owner renames a Master Vendor.
create or replace function public.sync_vendor_name_to_procurement_snapshot()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.name is distinct from old.name then
    update public.procurement_items
       set supplier = new.name
     where vendor_id = new.id
       and group_id = new.group_id
       and supplier is distinct from new.name;
  end if;
  return new;
end;
$$;

drop trigger if exists vendors_sync_procurement_snapshot on public.vendors;
create trigger vendors_sync_procurement_snapshot
  after update of name on public.vendors
  for each row execute function public.sync_vendor_name_to_procurement_snapshot();

revoke all on function public.sync_vendor_name_to_procurement_snapshot() from public, anon;
grant execute on function public.sync_vendor_name_to_procurement_snapshot() to authenticated;

commit;
