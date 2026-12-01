-- Event-scoped Sponsor Management and Finance receipt linkage.
begin;

create table public.event_sponsors (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  event_id uuid not null,
  sponsor_name text not null check (char_length(btrim(sponsor_name)) between 1 and 160),
  contact_name text check (char_length(btrim(contact_name)) <= 120),
  email text check (char_length(btrim(email)) <= 254),
  phone text check (char_length(btrim(phone)) <= 40),
  package_name text check (char_length(btrim(package_name)) <= 120),
  agreed_value bigint not null default 0 check (agreed_value >= 0),
  status text not null default 'prospect' check (status in ('prospect','contacted','negotiating','confirmed','fulfilled','cancelled')),
  notes text check (char_length(btrim(notes)) <= 2000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (event_id, group_id) references public.events(id, group_id) on delete cascade,
  unique (id, event_id, group_id)
);

create table public.sponsor_contributions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  event_id uuid not null,
  event_sponsor_id uuid not null,
  contribution_type text not null check (contribution_type in ('cash','product','service','facility','other')),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  quantity numeric(12,2) check (quantity is null or quantity > 0),
  unit text check (char_length(btrim(unit)) <= 40),
  estimated_value bigint not null default 0 check (estimated_value >= 0),
  status text not null default 'committed' check (status in ('planned','committed','partially_received','received','cancelled')),
  notes text check (char_length(btrim(notes)) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (event_sponsor_id, event_id, group_id) references public.event_sponsors(id, event_id, group_id) on delete cascade,
  unique (id, event_id, group_id)
);

create table public.sponsor_benefits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  event_id uuid not null,
  event_sponsor_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text check (char_length(btrim(description)) <= 1000),
  quantity numeric(12,2) check (quantity is null or quantity > 0),
  unit text check (char_length(btrim(unit)) <= 40),
  status text not null default 'pending' check (status in ('pending','in_progress','completed','not_applicable')),
  due_date date,
  notes text check (char_length(btrim(notes)) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (event_sponsor_id, event_id, group_id) references public.event_sponsors(id, event_id, group_id) on delete cascade
);

create table public.sponsor_receipts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  event_id uuid not null,
  contribution_id uuid not null,
  amount bigint not null check (amount > 0),
  received_at date not null default current_date,
  notes text check (char_length(btrim(notes)) <= 500),
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (contribution_id, event_id, group_id) references public.sponsor_contributions(id, event_id, group_id) on delete restrict,
  unique (id, event_id, group_id)
);

alter table public.transactions
  add column if not exists sponsor_receipt_id uuid unique
  references public.sponsor_receipts(id) on delete restrict;

create index event_sponsors_group_event_idx on public.event_sponsors(group_id,event_id,status);
create index sponsor_contributions_event_sponsor_idx on public.sponsor_contributions(group_id,event_id,event_sponsor_id);
create index sponsor_benefits_event_sponsor_idx on public.sponsor_benefits(group_id,event_id,event_sponsor_id,status);
create index sponsor_receipts_event_contribution_idx on public.sponsor_receipts(group_id,event_id,contribution_id);

do $$
declare tbl text;
begin
  foreach tbl in array array['event_sponsors','sponsor_contributions','sponsor_benefits','sponsor_receipts'] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('revoke all on public.%I from anon, authenticated', tbl);
    execute format('grant select, insert, update on public.%I to authenticated', tbl);
    execute format('create policy %I on public.%I for all to authenticated using (exists (select 1 from public.groups g where g.id = %I.group_id and g.owner_id = (select auth.uid()))) with check (exists (select 1 from public.groups g where g.id = %I.group_id and g.owner_id = (select auth.uid())))', tbl || '_owner_all', tbl, tbl, tbl);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_event_member(event_id))', tbl || '_panitia_select', tbl);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_event_member(event_id))', tbl || '_panitia_insert', tbl);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_event_member(event_id)) with check (public.is_event_member(event_id))', tbl || '_panitia_update', tbl);
  end loop;
end $$;

create or replace function public.create_sponsor_receipt_finance_transaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare sponsor_name text; contribution_title text;
begin
  select es.sponsor_name, sc.title into sponsor_name, contribution_title
  from public.sponsor_contributions sc
  join public.event_sponsors es on es.id = sc.event_sponsor_id and es.event_id = sc.event_id and es.group_id = sc.group_id
  where sc.id = new.contribution_id and sc.event_id = new.event_id and sc.group_id = new.group_id;

  insert into public.transactions (
    group_id,event_id,type,trx_date,description,amount,recorded_by,reference,sponsor_receipt_id
  ) values (
    new.group_id,new.event_id,'income',new.received_at,
    'Sponsor: ' || coalesce(sponsor_name,'Sponsor') || ' — ' || coalesce(contribution_title,'Kontribusi tunai'),
    new.amount,new.recorded_by,'Penerimaan Sponsor',new.id
  );
  return new;
end;
$$;

drop trigger if exists sponsor_receipt_create_finance_transaction on public.sponsor_receipts;
create trigger sponsor_receipt_create_finance_transaction
after insert on public.sponsor_receipts
for each row execute function public.create_sponsor_receipt_finance_transaction();

create or replace function public.set_sponsor_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger event_sponsors_set_updated_at before update on public.event_sponsors for each row execute function public.set_sponsor_updated_at();
create trigger sponsor_contributions_set_updated_at before update on public.sponsor_contributions for each row execute function public.set_sponsor_updated_at();
create trigger sponsor_benefits_set_updated_at before update on public.sponsor_benefits for each row execute function public.set_sponsor_updated_at();

comment on table public.event_sponsors is 'Event-scoped sponsor partnerships; no global Master Sponsor directory.';
comment on table public.sponsor_contributions is 'Sponsor cash, product, service, facility, and other contributions; estimated values are not cash transactions.';
comment on table public.sponsor_benefits is 'Organizer deliverables promised to each event sponsor.';
comment on table public.sponsor_receipts is 'Actual partial or full cash receipts; trigger creates exactly one linked Finance income transaction.';

-- Allow donated/in-kind sponsor fulfillment to be tracked in Procurement without creating a cash expense.
alter table public.procurement_items
  add column fulfillment_source text not null default 'other'
    check (fulfillment_source in ('vendor','sponsor','other')),
  add column sponsor_contribution_id uuid;

update public.procurement_items
set fulfillment_source = case when vendor_id is not null then 'vendor' else 'other' end;

alter table public.procurement_items
  drop constraint if exists procurement_items_procurement_type_check;
alter table public.procurement_items
  add constraint procurement_items_procurement_type_check
  check (procurement_type = any (array['purchase','borrow','inventory','sponsor']));

alter table public.procurement_items
  add constraint procurement_items_sponsor_contribution_fkey
  foreign key (sponsor_contribution_id,event_id,group_id)
  references public.sponsor_contributions(id,event_id,group_id) on delete restrict,
  add constraint procurement_items_sponsor_source_check
  check (
    (fulfillment_source = 'sponsor' and sponsor_contribution_id is not null and vendor_id is null and procurement_type = 'sponsor')
    or
    (fulfillment_source <> 'sponsor' and sponsor_contribution_id is null and procurement_type <> 'sponsor')
  );

create index procurement_items_sponsor_contribution_idx
  on public.procurement_items(group_id,event_id,sponsor_contribution_id)
  where sponsor_contribution_id is not null;

create or replace function public.validate_procurement_sponsor_contribution()
returns trigger language plpgsql set search_path = public as $function$
declare v_contribution_type text; v_contribution_status text;
begin
  if new.fulfillment_source = 'sponsor' then
    select sc.contribution_type, sc.status into v_contribution_type, v_contribution_status
    from public.sponsor_contributions sc
    where sc.id = new.sponsor_contribution_id and sc.event_id = new.event_id and sc.group_id = new.group_id;
    if v_contribution_type is null or v_contribution_type = 'cash' or v_contribution_status = 'cancelled' then
      raise exception 'Procurement must reference an active non-cash sponsor contribution.';
    end if;
  end if;
  return new;
end;
$function$;
create trigger procurement_items_validate_sponsor_contribution
before insert or update of fulfillment_source,sponsor_contribution_id,event_id,group_id
on public.procurement_items
for each row execute function public.validate_procurement_sponsor_contribution();

comment on column public.procurement_items.fulfillment_source is
  'Where the event requirement is fulfilled: vendor purchase/borrow, sponsor in-kind contribution, or other/internal source.';
comment on column public.procurement_items.sponsor_contribution_id is
  'Optional event-scoped non-cash sponsor contribution. Sponsor fulfillment uses procurement_type=sponsor and never syncs a cash expense.';


-- Existing purchase-sync triggers must treat sponsor in-kind fulfillment as non-cash.
create or replace function public.prepare_procurement_purchase_date()
returns trigger language plpgsql set search_path = '' as $function$
begin
  if new.procurement_type <> 'purchase' then
    new.purchased_date := null;
    return new;
  end if;
  if new.status in ('purchased', 'ready') and new.purchased_date is null then
    if tg_op = 'INSERT' then
      new.purchased_date := (now() at time zone 'Asia/Jakarta')::date;
    elsif old.status not in ('purchased', 'ready') then
      new.purchased_date := (now() at time zone 'Asia/Jakarta')::date;
    end if;
  end if;
  return new;
end;
$function$;

create or replace function public.sync_procurement_expense()
returns trigger language plpgsql set search_path = '' as $function$
declare linked_transaction_id uuid;
begin
  if new.fulfillment_source = 'sponsor' or new.procurement_type = 'sponsor' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status in ('purchased', 'ready') then
      perform public.upsert_procurement_expense_for_item(new.id, new.event_id, new.group_id);
    end if;
    return new;
  end if;
  select t.id into linked_transaction_id
  from public.transactions t
  where t.procurement_item_id = new.id and t.event_id = new.event_id and t.group_id = new.group_id
  limit 1;
  if linked_transaction_id is not null then
    perform public.upsert_procurement_expense_for_item(new.id, new.event_id, new.group_id);
  elsif new.status in ('purchased', 'ready') and old.status not in ('purchased', 'ready') then
    perform public.upsert_procurement_expense_for_item(new.id, new.event_id, new.group_id);
  end if;
  return new;
end;
$function$;

commit;