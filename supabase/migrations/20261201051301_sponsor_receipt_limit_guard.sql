-- Protect sponsor cash agreement limits against concurrent receipt inserts.
begin;

create or replace function public.validate_sponsor_receipt_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $guard$
declare
  v_type text;
  v_status text;
  v_limit bigint;
  v_received bigint;
begin
  select sc.contribution_type, sc.status, sc.estimated_value
    into v_type, v_status, v_limit
    from public.sponsor_contributions sc
   where sc.id = new.contribution_id
     and sc.event_id = new.event_id
     and sc.group_id = new.group_id
   for update;

  if not found or v_type <> 'cash' or v_status = 'cancelled' then
    raise exception 'Receipt must reference an active cash sponsor contribution.';
  end if;

  select coalesce(sum(sr.amount), 0)
    into v_received
    from public.sponsor_receipts sr
   where sr.contribution_id = new.contribution_id
     and sr.event_id = new.event_id
     and sr.group_id = new.group_id;

  if v_received + new.amount > v_limit then
    raise exception 'Sponsor receipts cannot exceed the agreed cash contribution.'
      using errcode = '23514';
  end if;
  return new;
end;
$guard$;

drop trigger if exists sponsor_receipts_validate_limit on public.sponsor_receipts;
create trigger sponsor_receipts_validate_limit
before insert on public.sponsor_receipts
for each row execute function public.validate_sponsor_receipt_limit();

-- Receipts are immutable audit records. Corrections should be handled as a
-- separate adjustment flow, not by editing/deleting an existing receipt.
revoke update, delete on public.sponsor_receipts from authenticated;
grant select, insert on public.sponsor_receipts to authenticated;

commit;