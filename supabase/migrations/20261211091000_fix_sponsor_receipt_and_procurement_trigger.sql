-- Fix 1: Sponsor receipt finance trigger must not copy auth.users.id directly
--        into transactions.recorded_by (which references public.members(id, group_id)).
-- Fix 2: Restore procurement_type = 'purchase' guard in sync_procurement_expense()
--        so borrow/inventory items with status 'ready' do not fail, and linked
--        transactions cannot be bypassed by switching to 'sponsor'.
begin;

create or replace function public.create_sponsor_receipt_finance_transaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sponsor_name text;
  contribution_title text;
  v_member_id uuid;
begin
  select es.sponsor_name, sc.title
    into sponsor_name, contribution_title
    from public.sponsor_contributions sc
    join public.event_sponsors es
      on es.id = sc.event_sponsor_id
     and es.event_id = sc.event_id
     and es.group_id = sc.group_id
   where sc.id = new.contribution_id
     and sc.event_id = new.event_id
     and sc.group_id = new.group_id;

  -- Resolve optional member_id if the recorder is a member of this group;
  -- if recorded by the Owner (who has no row in members), recorded_by is NULL
  -- while audit trail remains preserved in sponsor_receipts.recorded_by (auth.users.id).
  if new.recorded_by is not null then
    select m.id
      into v_member_id
      from public.members m
     where m.group_id = new.group_id
       and m.auth_user_id = new.recorded_by
     limit 1;
  end if;

  insert into public.transactions (
    group_id,
    event_id,
    type,
    trx_date,
    description,
    amount,
    recorded_by,
    reference,
    sponsor_receipt_id
  ) values (
    new.group_id,
    new.event_id,
    'income',
    new.received_at,
    left('Sponsor: ' || coalesce(sponsor_name, 'Sponsor') || ' — ' || coalesce(contribution_title, 'Kontribusi tunai'), 200),
    new.amount,
    v_member_id,
    'Penerimaan Sponsor',
    new.id
  );

  return new;
end;
$$;

create or replace function public.sync_procurement_expense()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  linked_transaction_id uuid;
begin
  if tg_op = 'INSERT' then
    if new.procurement_type = 'purchase'
       and new.fulfillment_source <> 'sponsor'
       and new.status in ('purchased', 'ready') then
      perform public.upsert_procurement_expense_for_item(new.id, new.event_id, new.group_id);
    end if;
    return new;
  end if;

  select t.id
    into linked_transaction_id
    from public.transactions t
   where t.procurement_item_id = new.id
     and t.event_id = new.event_id
     and t.group_id = new.group_id
   limit 1;

  if new.procurement_type <> 'purchase' or new.fulfillment_source = 'sponsor' then
    if linked_transaction_id is not null then
      raise exception 'Item yang sudah terhubung ke transaksi Keuangan tidak dapat diubah menjadi Peminjaman, Inventaris, atau Sponsor.'
        using errcode = '23514';
    end if;
    return new;
  end if;

  if linked_transaction_id is not null then
    perform public.upsert_procurement_expense_for_item(new.id, new.event_id, new.group_id);
  elsif new.status in ('purchased', 'ready')
    and (old.status not in ('purchased', 'ready')
      or old.procurement_type is distinct from 'purchase') then
    perform public.upsert_procurement_expense_for_item(new.id, new.event_id, new.group_id);
  end if;

  return new;
end;
$$;

commit;
