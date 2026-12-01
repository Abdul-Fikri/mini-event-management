-- Event-level Vendor association: distinguish reusable Master Vendor from a vendor used in a specific event.
-- Additive; keeps existing procurement_items.vendor_id and Finance linkage intact.
begin;

do $$
begin
  if to_regclass('public.vendors') is null
     or to_regclass('public.events') is null
     or to_regclass('public.procurement_items') is null then
    raise exception 'Event Vendor migration requires vendors, events, and procurement_items.';
  end if;
end;
$$;

create table public.event_vendors (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  event_id uuid not null,
  vendor_id uuid not null,
  service_snapshot text check (char_length(btrim(service_snapshot)) <= 300),
  booking_status text not null default 'planned'
    check (booking_status in ('planned','contacted','booked','completed','cancelled')),
  status text not null default 'active'
    check (status in ('active','archived')),
  notes text check (char_length(btrim(notes)) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_vendors_event_group_fkey
    foreign key (event_id, group_id)
    references public.events (id, group_id) on delete cascade,
  constraint event_vendors_vendor_group_fkey
    foreign key (vendor_id, group_id)
    references public.vendors (id, group_id) on delete restrict,
  constraint event_vendors_event_vendor_key unique (event_id, vendor_id),
  constraint event_vendors_id_event_group_key unique (id, event_id, group_id)
);

create index event_vendors_group_event_status_idx
  on public.event_vendors (group_id, event_id, status);
create index event_vendors_vendor_idx
  on public.event_vendors (vendor_id, group_id);

drop trigger if exists event_vendors_set_updated_at on public.event_vendors;
create trigger event_vendors_set_updated_at
  before update on public.event_vendors
  for each row execute function public.set_updated_at();

alter table public.event_vendors enable row level security;
revoke all on public.event_vendors from anon, authenticated;
grant select, insert, update on public.event_vendors to authenticated;

create policy event_vendors_owner_all on public.event_vendors
  for all to authenticated
  using (exists (
    select 1 from public.groups g
     where g.id = event_vendors.group_id
       and g.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.groups g
     where g.id = event_vendors.group_id
       and g.owner_id = (select auth.uid())
  ));

create policy event_vendors_panitia_select on public.event_vendors
  for select to authenticated
  using (public.is_event_member(event_id));

create policy event_vendors_panitia_insert on public.event_vendors
  for insert to authenticated
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.vendors v
       where v.id = event_vendors.vendor_id
         and v.group_id = event_vendors.group_id
         and v.status = 'active'
    )
  );

create policy event_vendors_panitia_update on public.event_vendors
  for update to authenticated
  using (public.is_event_member(event_id))
  with check (public.is_event_member(event_id));

-- Backfill vendors already selected on Procurement items so existing event usage
-- immediately appears in the new Event Vendor view. Archived master vendors
-- remain linked historically but are not offered for new procurement.
insert into public.event_vendors (
  group_id, event_id, vendor_id, status, booking_status
)
select distinct
  p.group_id,
  p.event_id,
  p.vendor_id,
  case when v.status = 'active' then 'active' else 'archived' end,
  'planned'
from public.procurement_items p
join public.vendors v
  on v.id = p.vendor_id
 and v.group_id = p.group_id
where p.vendor_id is not null
on conflict (event_id, vendor_id) do nothing;

comment on table public.event_vendors is
  'Event-specific association for a reusable Master Vendor. Event usage/status only; prices and transactions remain in Procurement/Finance.';
comment on column public.event_vendors.service_snapshot is
  'What this vendor is providing for this event; not a price or financial transaction.';
comment on column public.event_vendors.booking_status is
  'Event relationship/booking progress. Procurement and Finance statuses remain in their existing modules.';

commit;