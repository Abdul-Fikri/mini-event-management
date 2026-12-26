-- Grant Panitia Full Access (scoped to assigned events via is_event_member(event_id))
-- on operational event modules: schedule_items, tasks, procurement_items,
-- budget_categories, and transactions (manual transactions & categories).
-- Group settings, members, invitations, master vendors, events, and divisions remain Owner-only.
begin;

-- schedule_items (Rundown)
drop policy if exists schedule_items_panitia_insert on public.schedule_items;
create policy schedule_items_panitia_insert on public.schedule_items
  for insert to authenticated
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = schedule_items.event_id
         and e.group_id = schedule_items.group_id
    )
  );

drop policy if exists schedule_items_panitia_update on public.schedule_items;
create policy schedule_items_panitia_update on public.schedule_items
  for update to authenticated
  using (public.is_event_member(event_id))
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = schedule_items.event_id
         and e.group_id = schedule_items.group_id
    )
  );

drop policy if exists schedule_items_panitia_delete on public.schedule_items;
create policy schedule_items_panitia_delete on public.schedule_items
  for delete to authenticated
  using (public.is_event_member(event_id));

-- tasks (Tugas)
drop policy if exists tasks_panitia_insert on public.tasks;
create policy tasks_panitia_insert on public.tasks
  for insert to authenticated
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = tasks.event_id
         and e.group_id = tasks.group_id
    )
  );

drop policy if exists tasks_panitia_update on public.tasks;
create policy tasks_panitia_update on public.tasks
  for update to authenticated
  using (public.is_event_member(event_id))
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = tasks.event_id
         and e.group_id = tasks.group_id
    )
  );

drop policy if exists tasks_panitia_delete on public.tasks;
create policy tasks_panitia_delete on public.tasks
  for delete to authenticated
  using (public.is_event_member(event_id));

-- procurement_items (Pengadaan)
drop policy if exists procurement_items_panitia_insert on public.procurement_items;
create policy procurement_items_panitia_insert on public.procurement_items
  for insert to authenticated
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = procurement_items.event_id
         and e.group_id = procurement_items.group_id
    )
  );

drop policy if exists procurement_items_panitia_update on public.procurement_items;
create policy procurement_items_panitia_update on public.procurement_items
  for update to authenticated
  using (public.is_event_member(event_id))
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = procurement_items.event_id
         and e.group_id = procurement_items.group_id
    )
  );

drop policy if exists procurement_items_panitia_delete on public.procurement_items;
create policy procurement_items_panitia_delete on public.procurement_items
  for delete to authenticated
  using (public.is_event_member(event_id));

-- budget_categories (Kategori Anggaran)
drop policy if exists budget_categories_panitia_insert on public.budget_categories;
create policy budget_categories_panitia_insert on public.budget_categories
  for insert to authenticated
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = budget_categories.event_id
         and e.group_id = budget_categories.group_id
    )
  );

drop policy if exists budget_categories_panitia_update on public.budget_categories;
create policy budget_categories_panitia_update on public.budget_categories
  for update to authenticated
  using (public.is_event_member(event_id))
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = budget_categories.event_id
         and e.group_id = budget_categories.group_id
    )
  );

drop policy if exists budget_categories_panitia_delete on public.budget_categories;
create policy budget_categories_panitia_delete on public.budget_categories
  for delete to authenticated
  using (public.is_event_member(event_id));

-- transactions (Keuangan: Panitia may manage manual transactions & procurement trigger sync;
-- linked procurement/sponsor transactions are guarded against manual edit/delete in Server Actions)
drop policy if exists transactions_panitia_insert on public.transactions;
create policy transactions_panitia_insert on public.transactions
  for insert to authenticated
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = transactions.event_id
         and e.group_id = transactions.group_id
    )
  );

drop policy if exists transactions_panitia_update on public.transactions;
create policy transactions_panitia_update on public.transactions
  for update to authenticated
  using (public.is_event_member(event_id))
  with check (
    public.is_event_member(event_id)
    and exists (
      select 1 from public.events e
       where e.id = transactions.event_id
         and e.group_id = transactions.group_id
    )
  );

drop policy if exists transactions_panitia_delete on public.transactions;
create policy transactions_panitia_delete on public.transactions
  for delete to authenticated
  using (public.is_event_member(event_id));

commit;
