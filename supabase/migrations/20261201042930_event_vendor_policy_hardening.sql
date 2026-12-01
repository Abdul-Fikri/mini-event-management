-- Keep Panitia event-vendor updates inside event scope and prevent reactivating
-- an event association when its Master Vendor has been archived.
begin;

drop policy if exists event_vendors_panitia_update on public.event_vendors;
create policy event_vendors_panitia_update on public.event_vendors
  for update to authenticated
  using (public.is_event_member(event_id))
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = event_vendors.event_id
         and e.group_id = event_vendors.group_id
    )
    and exists (
      select 1 from public.vendors v
       where v.id = event_vendors.vendor_id
         and v.group_id = event_vendors.group_id
         and (event_vendors.status = 'archived' or v.status = 'active')
    )
  );

commit;