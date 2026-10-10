-- =====================================================================
-- Row Level Security. Политики — последняя линия защиты: даже при
-- ошибке в приложении клиент не получит чужие данные и не изменит их.
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_private enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.reservations enable row level security;
alter table public.deliveries enable row level security;
alter table public.notifications enable row level security;
alter table public.complaints enable row level security;
alter table public.moderation_logs enable row level security;
alter table public.contact_requests enable row level security;

-- TRUNCATE не подчиняется RLS — запрещаем его клиентским ролям
revoke truncate on all tables in schema public from anon, authenticated;

-- Активный (не заблокированный) пользователь
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and not is_blocked);
$$;

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and (select public.is_active_user()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- organizations
-- ---------------------------------------------------------------------
create policy organizations_select_public on public.organizations
  for select to anon, authenticated
  using (status = 'verified');

create policy organizations_select_related on public.organizations
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()) or public.is_counterparty(id));

create policy organizations_insert_own on public.organizations
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (select public.is_active_user())
    and kind::text = (select public.current_app_role())::text
  );

create policy organizations_update_own on public.organizations
  for update to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_active_user()))
  with check (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- organization_private (реквизиты и контакты)
-- ---------------------------------------------------------------------
create policy organization_private_select on public.organization_private
  for select to authenticated
  using (
    (select public.is_admin())
    or organization_id = (select public.my_org_id())
    or public.is_counterparty(organization_id)
  );

create policy organization_private_insert on public.organization_private
  for insert to authenticated
  with check (organization_id = (select public.my_org_id()));

create policy organization_private_update on public.organization_private
  for update to authenticated
  using (organization_id = (select public.my_org_id()))
  with check (organization_id = (select public.my_org_id()));

-- ---------------------------------------------------------------------
-- categories (управляет только администратор)
-- ---------------------------------------------------------------------
create policy categories_select on public.categories
  for select to anon, authenticated
  using (is_active or (select public.is_admin()));

create policy categories_admin_insert on public.categories
  for insert to authenticated
  with check ((select public.is_admin()));

create policy categories_admin_update on public.categories
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy categories_admin_delete on public.categories
  for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------
-- Публичный каталог: только опубликованные, не истёкшие, от проверенных доноров
create policy products_select_public on public.products
  for select to anon, authenticated
  using (
    status = 'published'
    and expiry_date >= (select public.today_uz())
    and pickup_until > now()
    and exists (
      select 1 from public.organizations o
      where o.id = products.organization_id and o.status = 'verified'
    )
  );

create policy products_select_related on public.products
  for select to authenticated
  using (
    organization_id = (select public.my_org_id())
    or (select public.is_admin())
    or public.can_see_product(id)
  );

create policy products_insert_owner on public.products
  for insert to authenticated
  with check (
    organization_id = (select public.my_org_id())
    and (select public.current_app_role()) = 'donor'
  );

create policy products_update_owner on public.products
  for update to authenticated
  using (organization_id = (select public.my_org_id()) and (select public.current_app_role()) = 'donor')
  with check (organization_id = (select public.my_org_id()));

-- Удалять можно только черновики, которые никогда не публиковались
create policy products_delete_owner on public.products
  for delete to authenticated
  using (
    organization_id = (select public.my_org_id())
    and (select public.current_app_role()) = 'donor'
    and status = 'draft'
    and published_at is null
  );

-- ---------------------------------------------------------------------
-- reservations (изменения — только через RPC)
-- ---------------------------------------------------------------------
create policy reservations_select on public.reservations
  for select to authenticated
  using (
    donor_org_id = (select public.my_org_id())
    or recipient_org_id = (select public.my_org_id())
    or (select public.is_admin())
    or public.can_see_reservation(id)
  );

-- ---------------------------------------------------------------------
-- deliveries (изменения — только через RPC)
-- ---------------------------------------------------------------------
create policy deliveries_select on public.deliveries
  for select to authenticated
  using (
    volunteer_id = (select auth.uid())
    or (status = 'open' and (select public.is_verified_volunteer()))
    or (select public.is_admin())
    or donor_org_id = (select public.my_org_id())
    or recipient_org_id = (select public.my_org_id())
  );

-- ---------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------
create policy notifications_select_own on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_delete_own on public.notifications
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- complaints
-- ---------------------------------------------------------------------
create policy complaints_insert on public.complaints
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select public.is_active_user()));

create policy complaints_select on public.complaints
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));

-- ---------------------------------------------------------------------
-- moderation_logs (только чтение администратором; запись — функциями)
-- ---------------------------------------------------------------------
create policy moderation_logs_select on public.moderation_logs
  for select to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- contact_requests
-- ---------------------------------------------------------------------
create policy contact_requests_insert on public.contact_requests
  for insert to anon, authenticated
  with check (status = 'new');

create policy contact_requests_admin_select on public.contact_requests
  for select to authenticated
  using ((select public.is_admin()));

create policy contact_requests_admin_update on public.contact_requests
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Контакт волонтёра для участников доставки (без e-mail и прочих данных)
-- ---------------------------------------------------------------------
create or replace function public.delivery_volunteer_contact(p_reservation_id uuid)
returns table (full_name text, phone text)
language sql
stable
security definer
set search_path = ''
as $$
  select pr.full_name, pr.phone
  from public.deliveries d
  join public.reservations r on r.id = d.reservation_id
  join public.profiles pr on pr.id = d.volunteer_id
  where d.reservation_id = p_reservation_id
    and d.status in ('assigned', 'picked_up', 'delivered')
    and (
      r.donor_org_id = public.my_org_id()
      or r.recipient_org_id = public.my_org_id()
      or public.is_admin()
    );
$$;

revoke execute on function public.delivery_volunteer_contact(uuid) from public, anon;
grant execute on function public.delivery_volunteer_contact(uuid) to authenticated;
