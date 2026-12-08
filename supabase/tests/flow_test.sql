-- =====================================================================
-- Интеграционный тест бизнес-логики БД (выполняется в транзакции и
-- откатывается). Запуск: npm run db:test
-- Проверяет RLS, правила безопасности продуктов, бронирование,
-- защиту от двойного резервирования, доставку и модерацию.
-- =====================================================================
\set ON_ERROR_STOP 1
begin;

create temporary table t_ids (k text primary key, v uuid);
-- Статистика до теста (в базе могут быть демо-данные)
create temporary table t_stats as select public.public_stats() as v;
grant all on t_ids to authenticated, anon;

create or replace function pg_temp.id(p text) returns uuid language sql as $$ select v from t_ids where k = p $$;

create or replace function pg_temp.act_as(p text) returns void language plpgsql as $$
begin
  -- В PostgREST каждый запрос — отдельная транзакция; здесь сбрасываем флаг вручную
  perform set_config('app.trusted_op', '', true);
  if p = 'anon' then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', (select v from t_ids where k = p), 'role', 'authenticated')::text, true);
  end if;
end $$;

create or replace function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'TEST FAILED: expected % but statement succeeded: %', p_code, p_sql;
exception when others then
  if sqlerrm like 'TEST FAILED%' or sqlerrm <> p_code then
    raise exception 'TEST FAILED: expected %, got: %', p_code, sqlerrm;
  end if;
  raise notice 'ok (expected error) %', p_code;
end $$;

grant execute on function pg_temp.id(text) to authenticated, anon;
grant execute on function pg_temp.act_as(text) to authenticated, anon;
grant execute on function pg_temp.expect_error(text, text) to authenticated, anon;

-- ---------------------------------------------------------------- users
insert into t_ids values
  ('donor', gen_random_uuid()), ('recipient', gen_random_uuid()), ('recipient2', gen_random_uuid()),
  ('volunteer', gen_random_uuid()), ('admin', gen_random_uuid());

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
select pg_temp.id(k), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       k || '@test.local', crypt('password123', gen_salt('bf')), now(), meta, '{"provider":"email","providers":["email"]}', now(), now()
from (values
  ('donor', '{"role":"donor","full_name":"Донор","phone":"+998901112233","org":{"org_type":"bakery","name":"Тест Пекарня","city":"Ташкент","address":"ул. Тестовая, 1","legal_name":"ООО Тест","tax_id":"123456789"}}'::jsonb),
  ('recipient', '{"role":"recipient","full_name":"Получатель","phone":"+998901234567","org":{"org_type":"charity","name":"Тест Фонд","city":"Ташкент","address":"ул. Фондовая, 2","legal_name":"ННО Тест","tax_id":"987654321"}}'::jsonb),
  ('recipient2', '{"role":"recipient","full_name":"Получатель 2","phone":"+998901234568","org":{"org_type":"shelter","name":"Тест Приют","city":"Ташкент","address":"ул. Приютская, 3","legal_name":"ННО Приют","tax_id":"111222333"}}'::jsonb),
  ('volunteer', '{"role":"volunteer","full_name":"Волонтёр","phone":"+998907778899","city":"Ташкент"}'::jsonb),
  ('admin', '{"role":"admin","full_name":"Админ"}'::jsonb)
) as u(k, meta);

do $$ begin
  assert (select role from public.profiles where id = pg_temp.id('admin')) = 'volunteer', 'admin role must not be self-assigned';
  assert (select count(*) from public.organizations where owner_id in (select v from t_ids)) = 3, 'organizations created from metadata';
  assert (select count(*) from auth.users where id in (select v from t_ids) and raw_user_meta_data ? 'org') = 0, 'org metadata stripped';
  raise notice 'ok signup trigger';
end $$;

update public.profiles set role = 'admin' where id = pg_temp.id('admin');
insert into t_ids select 'donor_org', id from public.organizations where owner_id = pg_temp.id('donor');
insert into t_ids select 'recipient_org', id from public.organizations where owner_id = pg_temp.id('recipient');
insert into t_ids select 'recipient2_org', id from public.organizations where owner_id = pg_temp.id('recipient2');

-- ------------------------------------------------- client-side protections
set role authenticated;
select pg_temp.act_as('donor');

update public.profiles set role = 'admin', is_verified = true, full_name = 'Донор Изменён' where id = pg_temp.id('donor');
update public.organizations set status = 'verified', reservation_limit = 99 where id = pg_temp.id('donor_org');

do $$ begin
  assert (select role from public.profiles where id = pg_temp.id('donor')) = 'donor', 'role protected';
  assert (select full_name from public.profiles where id = pg_temp.id('donor')) = 'Донор Изменён', 'name editable';
  assert (select status from public.organizations where id = pg_temp.id('donor_org')) = 'pending', 'org status protected';
  raise notice 'ok field protection';
end $$;

-- unverified org cannot publish
select pg_temp.expect_error(format($q$
  insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
    pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
  values (%L, (select id from public.categories where slug = 'bakery'), 'Хлеб', 10, 'pcs', public.today_uz() + 2,
    'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '1 day', true, true, true, array['x/1.jpg'], 'published')
$q$, pg_temp.id('donor_org')), 'ORG_NOT_VERIFIED');

-- admin RPC is forbidden for donor
select pg_temp.expect_error(format($q$ select public.admin_set_org_status(%L, 'verified') $q$, pg_temp.id('donor_org')), 'FORBIDDEN');

-- ------------------------------------------------------------ admin verifies
select pg_temp.act_as('admin');
select public.admin_set_org_status(pg_temp.id('donor_org'), 'verified');
select public.admin_set_org_status(pg_temp.id('recipient_org'), 'verified', null, 2);
select public.admin_set_org_status(pg_temp.id('recipient2_org'), 'verified');

-- --------------------------------------------------------- food safety rules
select pg_temp.act_as('donor');

select pg_temp.expect_error(format($q$
  insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
    pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
  values (%L, (select id from public.categories where slug = 'bakery'), 'Просрочка', 10, 'pcs', public.today_uz() - 1,
    'Ташкент', 'ул. Тестовая, 1', now() - interval '2 day', now() + interval '1 day', true, true, true, array['x/1.jpg'], 'published')
$q$, pg_temp.id('donor_org')), 'PRODUCT_EXPIRED');

select pg_temp.expect_error(format($q$
  insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
    pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
  values (%L, (select id from public.categories where slug = 'dairy'), 'Молоко', 10, 'l', public.today_uz() + 3,
    'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '1 day', true, true, true, array['x/1.jpg'], 'published')
$q$, pg_temp.id('donor_org')), 'STORAGE_MISMATCH');

select pg_temp.expect_error(format($q$
  insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
    pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status, storage)
  values (%L, (select id from public.categories where slug = 'dairy'), 'Молоко', 10, 'l', public.today_uz() + 3,
    'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '1 day', true, true, true, array['x/1.jpg'], 'published', 'chilled')
$q$, pg_temp.id('donor_org')), 'TEMPERATURE_REQUIRED');

select pg_temp.expect_error(format($q$
  insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
    pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
  values (%L, (select id from public.categories where slug = 'bakery'), 'Без упаковки', 10, 'pcs', public.today_uz() + 2,
    'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '1 day', false, true, true, array['x/1.jpg'], 'published')
$q$, pg_temp.id('donor_org')), 'SAFETY_CONFIRMATION_REQUIRED');

select pg_temp.expect_error(format($q$
  insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
    pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
  values (%L, (select id from public.categories where slug = 'bakery'), 'Позже срока', 10, 'pcs', public.today_uz(),
    'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '3 day', true, true, true, array['x/1.jpg'], 'published')
$q$, pg_temp.id('donor_org')), 'PICKUP_AFTER_EXPIRY');

-- valid product: new store → manual moderation
insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
  pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status, storage, temp_min, temp_max)
values (pg_temp.id('donor_org'), (select id from public.categories where slug = 'dairy'), 'Кефир 1%', 10, 'l', public.today_uz() + 3,
  'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '2 day', true, true, true, array['x/1.jpg'], 'published', 'chilled', 2, 6);

reset role;
insert into t_ids select 'product', id from public.products where title = 'Кефир 1%';
set role authenticated;

do $$ begin
  assert (select status from public.products where id = pg_temp.id('product')) = 'pending_review', 'new store goes to review';
  assert (select 'new_store' = any(review_flags) from public.products where id = pg_temp.id('product')), 'flag new_store';
  raise notice 'ok moderation flags';
end $$;

-- not visible publicly while on review
select pg_temp.act_as('anon');
set role anon;
do $$ begin
  assert (select count(*) from public.products where id = pg_temp.id('product')) = 0, 'anon sees no unpublished products';
  raise notice 'ok anon catalog filter';
end $$;
set role authenticated;

select pg_temp.act_as('admin');
select public.admin_moderate_product(pg_temp.id('product'), 'approve');

select pg_temp.act_as('anon');
set role anon;
do $$ begin
  assert (select count(*) from public.products where id = pg_temp.id('product')) = 1, 'published product visible to anon';
  assert (select count(*) from public.organization_private) = 0, 'private data hidden from anon';
  raise notice 'ok anon sees published';
end $$;
set role authenticated;

-- --------------------------------------------------------------- reservations
select pg_temp.act_as('recipient');

do $$ begin
  -- recipient cannot modify a product (RLS → 0 rows)
  update public.products set title = 'взлом' where id = pg_temp.id('product');
  assert (select title from public.products where id = pg_temp.id('product')) = 'Кефир 1%', 'recipient cannot edit product';
  assert (select count(*) from public.organization_private where organization_id = pg_temp.id('donor_org')) = 0, 'contacts hidden before confirmation';
  raise notice 'ok recipient restrictions';
end $$;

select pg_temp.expect_error(format($q$ select public.reserve_product(%L, 4, now() + interval '1 hour', true, null, false) $q$, pg_temp.id('product')), 'COLD_CHAIN_REQUIRED');
select pg_temp.expect_error(format($q$ select public.reserve_product(%L, 40, now() + interval '1 hour', true, null, true) $q$, pg_temp.id('product')), 'QUANTITY_NOT_AVAILABLE');
select pg_temp.expect_error(format($q$ select public.reserve_product(%L, 4, now() + interval '5 day', true, null, true) $q$, pg_temp.id('product')), 'PICKUP_TIME_INVALID');

select public.reserve_product(pg_temp.id('product'), 4, now() + interval '1 hour', true, 'Заберём к обеду', true);
select pg_temp.expect_error(format($q$ select public.reserve_product(%L, 1, now() + interval '1 hour', false, null, true) $q$, pg_temp.id('product')), 'ALREADY_RESERVED');

reset role;
insert into t_ids select 'reservation', id from public.reservations where product_id = pg_temp.id('product');
set role authenticated;

-- second recipient takes the rest → product fully reserved
select pg_temp.act_as('recipient2');
select public.reserve_product(pg_temp.id('product'), 6, now() + interval '2 hour', false, null, true);
select pg_temp.expect_error(format($q$ select public.reserve_product(%L, 1, now() + interval '1 hour', false, null, true) $q$, pg_temp.id('product')), 'PRODUCT_NOT_AVAILABLE');

do $$ begin
  assert (select count(*) from public.reservations) = 1, 'recipient2 sees only own reservation';
  raise notice 'ok reservation isolation';
end $$;

reset role;
do $$ begin
  assert (select status from public.products where id = pg_temp.id('product')) = 'reserved', 'fully reserved';
  assert (select quantity_available from public.products where id = pg_temp.id('product')) = 0, 'available = 0';
  raise notice 'ok double-reservation guard';
end $$;
set role authenticated;

-- recipient2 cancels → quantity returns, product back to published
select pg_temp.act_as('recipient2');
select public.reservation_action((select id from public.reservations limit 1), 'cancel');
reset role;
do $$ begin
  assert (select status from public.products where id = pg_temp.id('product')) = 'published', 'back to published';
  assert (select quantity_available from public.products where id = pg_temp.id('product')) = 6, 'quantity returned';
  raise notice 'ok cancel returns quantity';
end $$;
set role authenticated;

-- owner cannot edit while active reservation exists
select pg_temp.act_as('donor');
select pg_temp.expect_error(format($q$ update public.products set title = 'Кефир новый' where id = %L $q$, pg_temp.id('product')), 'PRODUCT_HAS_ACTIVE_RESERVATIONS');

-- donor confirms with delivery
select public.reservation_action(pg_temp.id('reservation'), 'confirm', 'Ждём', 2);

do $$ begin
  assert (select count(*) from public.organization_private where organization_id = pg_temp.id('recipient_org')) = 1, 'donor sees recipient contacts after confirm';
  raise notice 'ok counterparty contacts';
end $$;

-- ------------------------------------------------------------------ delivery
select pg_temp.act_as('volunteer');
select pg_temp.expect_error($q$ select public.claim_delivery((select id from public.deliveries limit 1)) $q$, 'VOLUNTEER_NOT_VERIFIED');
do $$ begin
  assert (select count(*) from public.deliveries) = 0, 'unverified volunteer sees no tasks';
  raise notice 'ok unverified volunteer';
end $$;

select pg_temp.act_as('admin');
select public.admin_set_user(pg_temp.id('volunteer'), true, null);

select pg_temp.act_as('volunteer');
reset role;
insert into t_ids select 'delivery', id from public.deliveries limit 1;
set role authenticated;
select public.claim_delivery(pg_temp.id('delivery'));
select pg_temp.expect_error(format($q$ select public.claim_delivery(%L) $q$, pg_temp.id('delivery')), 'DELIVERY_NOT_AVAILABLE');
do $$ begin
  assert (select count(*) from public.organization_private) = 2, 'volunteer sees both parties contacts';
  raise notice 'ok volunteer contacts';
end $$;
select public.delivery_action(pg_temp.id('delivery'), 'picked_up');
select public.delivery_action(pg_temp.id('delivery'), 'delivered', 'Передано охраннику');

select pg_temp.act_as('recipient');
select public.reservation_action(pg_temp.id('reservation'), 'confirm_receipt', 'Спасибо! Кефир получили свежим.', null, true);

reset role;
do $$ begin
  assert (select status from public.reservations where id = pg_temp.id('reservation')) = 'completed', 'completed';
  assert (select status from public.deliveries where id = pg_temp.id('delivery')) = 'delivered', 'delivered';
  assert ((public.public_stats() ->> 'transfers')::int) = (select (v ->> 'transfers')::int + 1 from t_stats), 'stats transfers';
  assert ((public.public_stats() ->> 'saved_kg')::numeric) = (select (v ->> 'saved_kg')::numeric + 4 from t_stats), 'stats kg';
  assert (select count(*) from public.success_stories(24) where id = pg_temp.id('reservation')) = 1, 'story published with consent';
  raise notice 'ok full delivery flow';
end $$;
set role authenticated;

-- ---------------------------------------------------------------- complaints
select pg_temp.act_as('recipient');
insert into public.complaints (reporter_id, product_id, reason, details)
values (pg_temp.id('recipient'), pg_temp.id('product'), 'damaged_packaging', 'Упаковка повреждена, вздутие');
select pg_temp.expect_error(format($q$ insert into public.complaints (reporter_id, product_id, reason, details) values (%L, %L, 'other', 'Повторная жалоба на продукт') $q$, pg_temp.id('recipient'), pg_temp.id('product')), 'COMPLAINT_DUPLICATE');

select pg_temp.act_as('recipient2');
insert into public.complaints (reporter_id, product_id, reason, details)
values (pg_temp.id('recipient2'), pg_temp.id('product'), 'storage_violation', 'Продукт был тёплым при выдаче');

reset role;
do $$ begin
  assert (select status from public.products where id = pg_temp.id('product')) = 'pending_review', 'auto-hidden by complaints';
  raise notice 'ok complaints auto-hide';
end $$;
set role authenticated;

select pg_temp.act_as('admin');
select public.admin_handle_complaint((select id from public.complaints where reason = 'storage_violation'), 'resolved', 'Подтверждено, предложение заблокировано', true);
reset role;
do $$ begin
  assert (select status from public.products where id = pg_temp.id('product')) = 'blocked', 'blocked by admin';
  assert (select count(*) from public.moderation_logs) >= 5, 'moderation log written';
  assert (select count(*) from public.notifications where type = 'product_safety_alert') >= 1, 'safety alert sent to recipients';
  raise notice 'ok admin moderation';
end $$;

-- ------------------------------------------------- product expiry lifecycle
-- Продукт живёт до expiry_date. pickup_until — только окно выдачи:
-- он не скрывает объявление и не переводит продукт в expired раньше срока.
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select set_config('app.trusted_op', 'on', true);

insert into public.products (organization_id, category_id, title, quantity, quantity_available, unit, expiry_date, city, pickup_address,
  pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
values (pg_temp.id('donor_org'), (select id from public.categories where slug = 'bakery'), 'Срок годности завтра', 10, 10, 'pcs',
  public.today_uz() + 1, 'Ташкент', 'ул. Тестовая, 1', now() - interval '1 day', now() + interval '1 hour',
  true, true, true, array['x/1.jpg'], 'published');
insert into t_ids select 'future_product', id from public.products where title = 'Срок годности завтра' limit 1;

-- Окно получения уже закончилось, но срок годности ещё нет
update public.products set pickup_until = now() - interval '1 hour' where id = pg_temp.id('future_product');
select public.expire_overdue();

do $$ begin
  assert (select status from public.products where id = pg_temp.id('future_product')) = 'published',
    'pickup_until must not expire product before expiry_date';
  raise notice 'ok pickup window does not expire product';
end $$;

select pg_temp.act_as('anon');
set role anon;
do $$ begin
  assert (select count(*) from public.products where id = pg_temp.id('future_product')) = 1,
    'product stays public until expiry_date';
  raise notice 'ok product visible until expiry_date';
end $$;
reset role;

-- Срок годности истёк → автоматическое истечение и скрытие из каталога
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select set_config('app.trusted_op', 'on', true);
update public.products set expiry_date = public.today_uz() - 1 where id = pg_temp.id('future_product');
select public.expire_overdue();

do $$ begin
  assert (select status from public.products where id = pg_temp.id('future_product')) = 'expired',
    'product must expire by expiry_date';
  assert (select count(*) from public.products where id = pg_temp.id('future_product')) = 1,
    'expired product must not be deleted';
  raise notice 'ok product expires by expiry_date';
end $$;

select pg_temp.act_as('anon');
set role anon;
do $$ begin
  assert (select count(*) from public.products where id = pg_temp.id('future_product')) = 0,
    'expired product hidden from public catalog';
  raise notice 'ok expired product hidden from catalog';
end $$;
reset role;

-- =====================================================================
-- Продукты от организаций обоих типов (donor и recipient)
-- =====================================================================
set role authenticated;

-- 1. Проверенный donor создаёт продукт своей организации.
--    Категория baby-food требует ручной модерации, поэтому обычный
--    пользователь не может обойти проверку.
select pg_temp.act_as('donor');
insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
  pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
values (pg_temp.id('donor_org'), (select id from public.categories where slug = 'baby-food'), 'Донор тест', 5, 'pcs',
  public.today_uz() + 3, 'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '2 day', true, true, true,
  array['x/1.jpg'], 'published');

do $$ begin
  assert (select status from public.products where title = 'Донор тест') = 'pending_review', 'donor product goes to moderation';
  assert (select created_by from public.products where title = 'Донор тест') = pg_temp.id('donor'), 'donor is author';
  raise notice 'ok donor creates own product';
end $$;

-- 2. Проверенный recipient создаёт продукт своей организации.
select pg_temp.act_as('recipient');
insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
  pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
values (pg_temp.id('recipient_org'), (select id from public.categories where slug = 'baby-food'), 'Получатель тест', 5, 'pcs',
  public.today_uz() + 3, 'Ташкент', 'ул. Фондовая, 2', now(), now() + interval '2 day', true, true, true,
  array['x/1.jpg'], 'published');

do $$ begin
  assert (select status from public.products where title = 'Получатель тест') = 'pending_review', 'recipient product goes to moderation';
  assert (select created_by from public.products where title = 'Получатель тест') = pg_temp.id('recipient'), 'recipient is author';
  raise notice 'ok recipient creates own product';
end $$;

-- 3. Donor не может создать продукт для recipient-организации.
select pg_temp.act_as('donor');
do $$ begin
  begin
    insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
      pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
    values (pg_temp.id('recipient_org'), (select id from public.categories where slug = 'bakery'), 'Чужой recipient', 5, 'pcs',
      public.today_uz() + 3, 'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '2 day', true, true, true,
      array['x/1.jpg'], 'draft');
    raise exception 'TEST FAILED: donor inserted product for recipient';
  exception when insufficient_privilege then
    raise notice 'ok donor cannot create for recipient';
  end;
end $$;

-- 4. Recipient не может создать продукт для donor-организации.
select pg_temp.act_as('recipient');
do $$ begin
  begin
    insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
      pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
    values (pg_temp.id('donor_org'), (select id from public.categories where slug = 'bakery'), 'Чужой donor', 5, 'pcs',
      public.today_uz() + 3, 'Ташкент', 'ул. Фондовая, 2', now(), now() + interval '2 day', true, true, true,
      array['x/1.jpg'], 'draft');
    raise exception 'TEST FAILED: recipient inserted product for donor';
  exception when insufficient_privilege then
    raise notice 'ok recipient cannot create for donor';
  end;
end $$;

-- 5. Пользователь не может создать продукт для чужой recipient-организации.
select pg_temp.act_as('recipient2');
do $$ begin
  begin
    insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
      pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
    values (pg_temp.id('recipient_org'), (select id from public.categories where slug = 'bakery'), 'Чужая организация', 5, 'pcs',
      public.today_uz() + 3, 'Ташкент', 'ул. Приютская, 3', now(), now() + interval '2 day', true, true, true,
      array['x/1.jpg'], 'draft');
    raise exception 'TEST FAILED: user inserted product for foreign organization';
  exception when insufficient_privilege then
    raise notice 'ok user cannot create for foreign organization';
  end;
end $$;

-- 6. Непроверенная организация не может публиковать.
select pg_temp.act_as('admin');
select public.admin_set_org_status(pg_temp.id('recipient2_org'), 'pending');

select pg_temp.act_as('recipient2');
select pg_temp.expect_error(format($q$
  insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
    pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
  values (%L, (select id from public.categories where slug = 'bakery'), 'Непроверенный', 5, 'pcs',
    public.today_uz() + 3, 'Ташкент', 'ул. Приютская, 3', now(), now() + interval '2 day', true, true, true,
    array['x/1.jpg'], 'published')
$q$, pg_temp.id('recipient2_org')), 'ORG_NOT_VERIFIED');

-- 7. Приостановленная (заблокированная) организация не может публиковать.
select pg_temp.act_as('admin');
select public.admin_set_org_status(pg_temp.id('recipient2_org'), 'suspended', 'Тестовая блокировка');

select pg_temp.act_as('recipient2');
select pg_temp.expect_error(format($q$
  insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
    pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
  values (%L, (select id from public.categories where slug = 'bakery'), 'Заблокированный', 5, 'pcs',
    public.today_uz() + 3, 'Ташкент', 'ул. Приютская, 3', now(), now() + interval '2 day', true, true, true,
    array['x/1.jpg'], 'published')
$q$, pg_temp.id('recipient2_org')), 'ORG_NOT_VERIFIED');

-- Возвращаем организацию в проверенное состояние для следующих тестов.
select pg_temp.act_as('admin');
select public.admin_set_org_status(pg_temp.id('recipient2_org'), 'verified');

-- 8. Volunteer не может создавать продукты.
select pg_temp.act_as('volunteer');
do $$ begin
  begin
    insert into public.products (organization_id, category_id, title, quantity, unit, expiry_date, city, pickup_address,
      pickup_from, pickup_until, packaging_intact, labeling_present, storage_confirmed, photos, status)
    values (pg_temp.id('donor_org'), (select id from public.categories where slug = 'bakery'), 'Волонтёр', 5, 'pcs',
      public.today_uz() + 3, 'Ташкент', 'ул. Тестовая, 1', now(), now() + interval '2 day', true, true, true,
      array['x/1.jpg'], 'draft');
    raise exception 'TEST FAILED: volunteer inserted product';
  exception when insufficient_privilege then
    raise notice 'ok volunteer cannot create product';
  end;
end $$;

-- 9. Admin создаёт продукт для проверенного donor.
select pg_temp.act_as('admin');
select public.admin_create_product(
  pg_temp.id('donor_org'), 'publish', 'Админ донор', null,
  (select id from public.categories where slug = 'bakery'),
  10, 'pcs', null, null, null, public.today_uz() + 3, 'use_by', 'ambient',
  null, null, null, 'Ташкент', 'ул. Тестовая, 1', null, null,
  now(), now() + interval '1 day', null,
  array[pg_temp.id('donor_org')::text || '/admin.jpg'],
  true, true, true
);

-- 10. Admin создаёт продукт для проверенного recipient.
select public.admin_create_product(
  pg_temp.id('recipient_org'), 'publish', 'Админ получатель', null,
  (select id from public.categories where slug = 'bakery'),
  10, 'pcs', null, null, null, public.today_uz() + 3, 'use_by', 'ambient',
  null, null, null, 'Ташкент', 'ул. Фондовая, 2', null, null,
  now(), now() + interval '1 day', null,
  array[pg_temp.id('recipient_org')::text || '/admin.jpg'],
  true, true, true
);

do $$ begin
  assert (select status from public.products where title = 'Админ донор') = 'published', 'admin product for donor published';
  assert (select created_by from public.products where title = 'Админ донор') = pg_temp.id('admin'), 'admin is author (donor)';
  assert (select status from public.products where title = 'Админ получатель') = 'published', 'admin product for recipient published';
  assert (select created_by from public.products where title = 'Админ получатель') = pg_temp.id('admin'), 'admin is author (recipient)';
  assert (select count(*) from public.moderation_logs where action = 'admin_product_created') >= 2, 'admin product creation logged';
  raise notice 'ok admin creates products for verified organizations';
end $$;

-- 11. Admin не может создать продукт для непроверенной организации.
select public.admin_set_org_status(pg_temp.id('recipient2_org'), 'pending');
do $$ begin
  begin
    perform public.admin_create_product(
      pg_temp.id('recipient2_org'), 'draft', 'Админ непроверенный', null,
      (select id from public.categories where slug = 'bakery'),
      10, 'pcs', null, null, null, public.today_uz() + 3, 'use_by', 'ambient',
      null, null, null, 'Ташкент', 'ул. Приютская, 3', null, null,
      now(), now() + interval '1 day', null,
      array[pg_temp.id('recipient2_org')::text || '/admin.jpg'],
      true, true, true
    );
    raise exception 'TEST FAILED: admin created product for unverified organization';
  exception when others then
    if sqlerrm <> 'ORG_NOT_VERIFIED' then
      raise exception 'TEST FAILED: expected ORG_NOT_VERIFIED, got %', sqlerrm;
    end if;
    raise notice 'ok admin cannot create for unverified organization';
  end;
end $$;
select public.admin_set_org_status(pg_temp.id('recipient2_org'), 'verified');

-- 12. Обычный пользователь не может вызвать административную операцию.
select pg_temp.act_as('donor');
do $$ begin
  begin
    perform public.admin_create_product(
      pg_temp.id('donor_org'), 'draft', 'Не админ', null,
      (select id from public.categories where slug = 'bakery'),
      10, 'pcs', null, null, null, public.today_uz() + 3, 'use_by', 'ambient',
      null, null, null, 'Ташкент', 'ул. Тестовая, 1', null, null,
      now(), now() + interval '1 day', null,
      array[pg_temp.id('donor_org')::text || '/admin.jpg'],
      true, true, true
    );
    raise exception 'TEST FAILED: non-admin called admin_create_product';
  exception when others then
    if sqlerrm <> 'FORBIDDEN' then
      raise exception 'TEST FAILED: expected FORBIDDEN, got %', sqlerrm;
    end if;
    raise notice 'ok non-admin cannot call admin operation';
  end;
end $$;

-- 13. Нельзя бронировать собственный продукт.
select pg_temp.act_as('recipient');
select pg_temp.expect_error(
  format($q$ select public.reserve_product(%L, 1, now() + interval '1 hour', false, null, false) $q$,
    (select id from public.products where title = 'Админ получатель')),
  'OWN_PRODUCT'
);

-- 14. Другая организация сохраняет возможность бронирования.
select pg_temp.act_as('recipient2');
select public.reserve_product(
  (select id from public.products where title = 'Админ получатель'),
  1, now() + interval '1 hour', false, 'Тестовая бронь', false
);
do $$ begin
  assert (select count(*) from public.reservations r
    join public.products p on p.id = r.product_id
    where p.title = 'Админ получатель'
      and r.donor_org_id = pg_temp.id('recipient_org')
      and r.recipient_org_id = pg_temp.id('recipient2_org')) = 1,
    'another organization can reserve recipient-owned product';
  raise notice 'ok another organization can reserve';
end $$;

-- 15. Модерация и автоматическое истечение продолжают работать.
-- Публичный каталог видит опубликованный продукт recipient-организации.
select pg_temp.act_as('anon');
set role anon;
do $$ begin
  assert (select count(*) from public.products where title = 'Админ получатель') = 1,
    'recipient product visible in public catalog';
  raise notice 'ok recipient product in public catalog';
end $$;
reset role;

-- Продукт recipient-организации истекает по expiry_date и не удаляется.
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select set_config('app.trusted_op', 'on', true);
update public.products set expiry_date = public.today_uz() - 1 where title = 'Получатель тест';
select public.expire_overdue();
do $$ begin
  assert (select status from public.products where title = 'Получатель тест') = 'expired',
    'recipient product expires by expiry_date';
  assert (select count(*) from public.products where title = 'Получатель тест') = 1,
    'expired recipient product is not deleted';
  raise notice 'ok recipient product expires by expiry_date';
end $$;
reset role;

-- 16. Storage: фото можно загружать только в папку своей организации.
select pg_temp.act_as('recipient');
set role authenticated;
insert into storage.objects (bucket_id, name)
values ('product-photos', pg_temp.id('recipient_org')::text || '/own.jpg');

do $$ begin
  begin
    insert into storage.objects (bucket_id, name)
    values ('product-photos', pg_temp.id('donor_org')::text || '/foreign.jpg');
    raise exception 'TEST FAILED: recipient uploaded to foreign folder';
  exception when insufficient_privilege then
    raise notice 'ok recipient cannot upload to foreign folder';
  end;
end $$;

-- Донор по-прежнему может загружать в свою папку.
select pg_temp.act_as('donor');
insert into storage.objects (bucket_id, name)
values ('product-photos', pg_temp.id('donor_org')::text || '/donor.jpg');

-- Волонтёр без организации не может загружать фото.
select pg_temp.act_as('volunteer');
do $$ begin
  begin
    insert into storage.objects (bucket_id, name)
    values ('product-photos', pg_temp.id('donor_org')::text || '/volunteer.jpg');
    raise exception 'TEST FAILED: volunteer uploaded photo';
  exception when insufficient_privilege then
    raise notice 'ok volunteer cannot upload photo';
  end;
end $$;

-- Администратор не загружает фото напрямую: только service role на сервере.
select pg_temp.act_as('admin');
do $$ begin
  begin
    insert into storage.objects (bucket_id, name)
    values ('product-photos', pg_temp.id('donor_org')::text || '/admin.jpg');
    raise exception 'TEST FAILED: admin uploaded photo directly';
  exception when insufficient_privilege then
    raise notice 'ok admin cannot upload photo directly';
  end;
end $$;

-- Удалять можно только фото своей организации.
select pg_temp.act_as('recipient');
set role authenticated;
select set_config('storage.allow_delete_query', 'true', true);
delete from storage.objects
  where bucket_id = 'product-photos' and name = pg_temp.id('donor_org')::text || '/donor.jpg';
reset role;
do $$ begin
  assert exists (select 1 from storage.objects
    where bucket_id = 'product-photos' and name = pg_temp.id('donor_org')::text || '/donor.jpg'),
    'recipient cannot delete foreign photo';
  raise notice 'ok recipient cannot delete foreign photo';
end $$;

set role authenticated;
delete from storage.objects
  where bucket_id = 'product-photos' and name = pg_temp.id('recipient_org')::text || '/own.jpg';
reset role;
do $$ begin
  assert not exists (select 1 from storage.objects
    where bucket_id = 'product-photos' and name = pg_temp.id('recipient_org')::text || '/own.jpg'),
    'recipient can delete own photo';
  raise notice 'ok recipient can delete own photo';
end $$;

rollback;
\echo ALL TESTS PASSED
