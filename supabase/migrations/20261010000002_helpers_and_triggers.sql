-- =====================================================================
-- Вспомогательные функции доступа, уведомления, журнал и триггеры
-- безопасности (защита полей, правила безопасности пищевых продуктов).
--
-- Принцип: всё, что клиент делает напрямую через PostgREST, выполняется
-- от роли authenticated/anon и ограничивается RLS + триггерами
-- (_is_client_op() = true). Привилегированные операции идут только через
-- RPC-функции (SECURITY DEFINER), которые сами проверяют роль пользователя
-- и помечают транзакцию как доверенную через _trusted().
-- =====================================================================

-- ---------------------------------------------------------------------
-- Функции контекста текущего пользователя (используются в RLS)
-- ---------------------------------------------------------------------
create or replace function public.current_app_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = auth.uid() and not p.is_blocked;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and not p.is_blocked
  );
$$;

-- Организация текущего пользователя (у пользователя максимум одна)
create or replace function public.my_org_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select o.id
  from public.organizations o
  join public.profiles p on p.id = o.owner_id
  where o.owner_id = auth.uid() and not p.is_blocked;
$$;

create or replace function public.is_verified_volunteer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'volunteer' and p.is_verified and not p.is_blocked
  );
$$;

-- Является ли текущий пользователь контрагентом организации
-- (подтверждённая бронь между организациями или назначенная доставка).
-- Только контрагенты видят закрытые контакты организации.
create or replace function public.is_counterparty(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reservations r
    where r.status in ('confirmed', 'in_transit', 'delivered', 'completed')
      and (
        (r.donor_org_id = p_org_id and r.recipient_org_id = public.my_org_id())
        or (r.recipient_org_id = p_org_id and r.donor_org_id = public.my_org_id())
      )
  ) or exists (
    select 1
    from public.deliveries d
    join public.reservations r on r.id = d.reservation_id
    where d.volunteer_id = auth.uid()
      and d.status in ('assigned', 'picked_up', 'delivered')
      and (r.donor_org_id = p_org_id or r.recipient_org_id = p_org_id)
  );
$$;

-- Видит ли текущий пользователь бронь (участник сделки или волонтёр)
create or replace function public.can_see_reservation(p_reservation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reservations r
    where r.id = p_reservation_id
      and (r.donor_org_id = public.my_org_id() or r.recipient_org_id = public.my_org_id())
  ) or exists (
    select 1 from public.deliveries d
    where d.reservation_id = p_reservation_id and d.volunteer_id = auth.uid()
  );
$$;

-- Может ли текущий пользователь видеть продукт вне публичного каталога
create or replace function public.can_see_product(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reservations r
    where r.product_id = p_product_id and r.recipient_org_id = public.my_org_id()
  ) or exists (
    select 1
    from public.deliveries d
    join public.reservations r on r.id = d.reservation_id
    where r.product_id = p_product_id and d.volunteer_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------
-- Внутренние функции (не доступны клиентам)
-- ---------------------------------------------------------------------
-- Признак «прямой» операции клиента через PostgREST (а не доверенной RPC).
-- RPC-функции вызывают _trusted(), который выставляет транзакционный флаг.
create or replace function public._is_client_op()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon')
     and coalesce(current_setting('app.trusted_op', true), '') <> 'on';
$$;

create or replace function public._trusted()
returns void
language sql
set search_path = ''
as $$
  select set_config('app.trusted_op', 'on', true);
$$;

create or replace function public.notify(p_user uuid, p_type text, p_payload jsonb default '{}'::jsonb, p_link text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, payload, link)
  values (p_user, p_type, coalesce(p_payload, '{}'::jsonb), p_link);
$$;

create or replace function public.notify_org(p_org uuid, p_type text, p_payload jsonb default '{}'::jsonb, p_link text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, payload, link)
  select o.owner_id, p_type, coalesce(p_payload, '{}'::jsonb), p_link
  from public.organizations o where o.id = p_org;
$$;

create or replace function public.notify_admins(p_type text, p_payload jsonb default '{}'::jsonb, p_link text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, payload, link)
  select p.id, p_type, coalesce(p_payload, '{}'::jsonb), p_link
  from public.profiles p where p.role = 'admin' and not p.is_blocked;
$$;

create or replace function public.log_action(
  p_action text, p_target_type text, p_target_id text,
  p_reason text default null, p_details jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.moderation_logs (actor_id, action, target_type, target_id, reason, details)
  values (auth.uid(), p_action, p_target_type, p_target_id, p_reason, coalesce(p_details, '{}'::jsonb));
$$;

create or replace function public._active_reservation_count(p_product_id uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.reservations
  where product_id = p_product_id and status in ('pending', 'confirmed', 'in_transit', 'delivered');
$$;

create or replace function public._completed_quantity(p_product_id uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(quantity), 0) from public.reservations
  where product_id = p_product_id and status = 'completed';
$$;

create or replace function public._org_state(p_org_id uuid, out kind public.org_kind, out status public.org_status, out approved_count int)
language sql
stable
security definer
set search_path = ''
as $$
  select o.kind, o.status,
    (select count(*)::int from public.products p where p.organization_id = o.id and p.published_at is not null)
  from public.organizations o where o.id = p_org_id;
$$;

revoke execute on function public.notify(uuid, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.notify_org(uuid, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.notify_admins(text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.log_action(text, text, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public._active_reservation_count(uuid) from public, anon, authenticated;
revoke execute on function public._completed_quantity(uuid) from public, anon, authenticated;
revoke execute on function public._org_state(uuid) from public, anon, authenticated;
revoke execute on function public._trusted() from public, anon, authenticated;
-- Функции контекста нужны в политиках RLS, но анонимам не нужны
revoke execute on function public.is_counterparty(uuid) from public, anon;
revoke execute on function public.can_see_reservation(uuid) from public, anon;
revoke execute on function public.can_see_product(uuid) from public, anon;
grant execute on function public.is_counterparty(uuid) to authenticated;
grant execute on function public.can_see_reservation(uuid) to authenticated;
grant execute on function public.can_see_product(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Регистрация: профиль и организация создаются из метаданных signUp
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  o jsonb := coalesce(new.raw_user_meta_data -> 'org', '{}'::jsonb);
  v_role public.user_role;
  v_phone text := nullif(trim(m ->> 'phone'), '');
  v_org_id uuid;
begin
  -- Роль администратора через регистрацию получить нельзя
  v_role := case m ->> 'role'
    when 'donor' then 'donor'::public.user_role
    when 'recipient' then 'recipient'::public.user_role
    else 'volunteer'::public.user_role
  end;

  if v_phone is not null and v_phone !~ '^\+?[0-9 ()-]{7,20}$' then
    v_phone := null;
  end if;

  insert into public.profiles (id, email, full_name, phone, role, city, locale)
  values (
    new.id,
    new.email,
    left(coalesce(m ->> 'full_name', ''), 120),
    v_phone,
    v_role,
    nullif(left(coalesce(m ->> 'city', ''), 60), ''),
    case when m ->> 'locale' = 'uz' then 'uz' else 'ru' end
  );

  if v_role in ('donor', 'recipient') and o <> '{}'::jsonb then
    begin
      insert into public.organizations (owner_id, kind, org_type, name, description, city, address, lat, lng, working_hours)
      values (
        new.id,
        v_role::text::public.org_kind,
        (o ->> 'org_type')::public.org_type,
        o ->> 'name',
        nullif(o ->> 'description', ''),
        o ->> 'city',
        o ->> 'address',
        nullif(o ->> 'lat', '')::double precision,
        nullif(o ->> 'lng', '')::double precision,
        nullif(o ->> 'working_hours', '')
      )
      returning id into v_org_id;

      insert into public.organization_private (organization_id, legal_name, tax_id, contact_name, contact_phone, contact_email)
      values (
        v_org_id,
        coalesce(nullif(o ->> 'legal_name', ''), o ->> 'name'),
        o ->> 'tax_id',
        coalesce(nullif(o ->> 'contact_name', ''), m ->> 'full_name'),
        coalesce(nullif(o ->> 'contact_phone', ''), v_phone),
        new.email
      );

      perform public.notify_admins(
        'org_registered',
        jsonb_build_object('org_name', o ->> 'name', 'kind', v_role),
        '/admin/organizations'
      );
    exception when others then
      -- Регистрация не должна падать: организацию можно заполнить позже в кабинете
      raise warning 'handle_new_user: organization not created: %', sqlerrm;
    end;
  end if;

  -- Реквизиты не храним в метаданных пользователя (они попадают в JWT)
  if new.raw_user_meta_data ? 'org' then
    update auth.users set raw_user_meta_data = raw_user_meta_data - 'org' where id = new.id;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- ---------------------------------------------------------------------
-- Защита служебных полей профиля от изменения клиентом
-- ---------------------------------------------------------------------
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public._is_client_op() then
    new.id := old.id;
    new.role := old.role;
    new.email := old.email;
    new.is_verified := old.is_verified;
    new.is_blocked := old.is_blocked;
    new.is_demo := old.is_demo;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------
-- Защита полей организации. Изменение названия/типа проверенной
-- организации отправляет её на повторную проверку.
-- ---------------------------------------------------------------------
create or replace function public.protect_org_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public._is_client_op() then
    if tg_op = 'INSERT' then
      new.owner_id := auth.uid();
      new.status := 'pending';
      new.status_reason := null;
      new.verified_at := null;
      new.verified_by := null;
      new.reservation_limit := 5;
      new.is_demo := false;
      perform public.notify_admins('org_registered', jsonb_build_object('org_name', new.name, 'kind', new.kind), '/admin/organizations');
      return new;
    end if;

    new.id := old.id;
    new.owner_id := old.owner_id;
    new.kind := old.kind;
    new.status := old.status;
    new.status_reason := old.status_reason;
    new.verified_at := old.verified_at;
    new.verified_by := old.verified_by;
    new.reservation_limit := old.reservation_limit;
    new.is_demo := old.is_demo;
    new.created_at := old.created_at;

    if old.status = 'verified' and (new.name is distinct from old.name or new.org_type is distinct from old.org_type) then
      new.status := 'pending';
      new.status_reason := 'reverification';
      perform public.notify_admins('org_reverification', jsonb_build_object('org_name', new.name), '/admin/organizations');
    elsif old.status = 'rejected' then
      -- Исправленная заявка снова уходит на проверку
      new.status := 'pending';
      perform public.notify_admins('org_registered', jsonb_build_object('org_name', new.name, 'kind', new.kind), '/admin/organizations');
    end if;
  end if;
  return new;
end;
$$;

create trigger organizations_protect before insert or update on public.organizations
  for each row execute function public.protect_org_fields();

-- Изменение реквизитов (ИНН, юр. название) → повторная проверка
create or replace function public.org_private_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and (new.tax_id is distinct from old.tax_id or new.legal_name is distinct from old.legal_name) then
    perform public._trusted();
    update public.organizations
      set status = 'pending', status_reason = 'reverification'
      where id = new.organization_id and status in ('verified', 'rejected');
    if found then
      perform public.notify_admins('org_reverification',
        jsonb_build_object('org_name', (select name from public.organizations where id = new.organization_id)),
        '/admin/organizations');
    end if;
  end if;
  return new;
end;
$$;

create trigger organization_private_changed after update on public.organization_private
  for each row execute function public.org_private_changed();

-- ---------------------------------------------------------------------
-- ПРАВИЛА БЕЗОПАСНОСТИ ПИЩЕВЫХ ПРОДУКТОВ
-- Жёсткие правила (исключение) действуют для всех, включая администратора.
-- Мягкие признаки (review_flags) отправляют предложение на ручную модерацию.
-- ---------------------------------------------------------------------
create or replace function public.validate_product()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_direct boolean := public._is_client_op();
  v_today date := public.today_uz();
  v_cat public.categories%rowtype;
  v_org record;
  v_flags text[] := '{}';
  v_content_changed boolean := true;
  v_status_changed boolean := tg_op = 'INSERT';
  v_validate boolean;
begin
  if tg_op = 'UPDATE' then
    v_status_changed := new.status is distinct from old.status;
    v_content_changed := row(
      new.title, new.description, new.category_id, new.quantity, new.unit, new.weight_kg, new.boxes_count,
      new.production_date, new.expiry_date, new.expiry_kind, new.storage, new.temp_min, new.temp_max,
      new.packaging_intact, new.labeling_present, new.storage_confirmed, new.allergens, new.city,
      new.pickup_address, new.lat, new.lng, new.pickup_from, new.pickup_until, new.pickup_notes, new.photos
    ) is distinct from row(
      old.title, old.description, old.category_id, old.quantity, old.unit, old.weight_kg, old.boxes_count,
      old.production_date, old.expiry_date, old.expiry_kind, old.storage, old.temp_min, old.temp_max,
      old.packaging_intact, old.labeling_present, old.storage_confirmed, old.allergens, old.city,
      old.pickup_address, old.lat, old.lng, old.pickup_from, old.pickup_until, old.pickup_notes, old.photos
    );
  end if;

  -- Ограничения для прямых действий владельца
  if v_direct then
    if tg_op = 'INSERT' then
      new.created_by := auth.uid();
      new.quantity_available := new.quantity;
      new.review_flags := '{}';
      new.moderation_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
      new.published_at := null;
      new.is_demo := false;
      if new.status not in ('draft', 'published') then
        raise exception 'STATUS_NOT_ALLOWED';
      end if;
    else
      new.id := old.id;
      new.organization_id := old.organization_id;
      new.created_by := old.created_by;
      new.created_at := old.created_at;
      new.is_demo := old.is_demo;
      new.moderation_note := old.moderation_note;
      new.reviewed_by := old.reviewed_by;
      new.reviewed_at := old.reviewed_at;
      new.published_at := old.published_at;
      new.review_flags := old.review_flags;
      new.quantity_available := old.quantity_available;

      if v_content_changed or v_status_changed then
        if old.status in ('blocked', 'completed', 'expired', 'reserved') then
          raise exception 'PRODUCT_LOCKED';
        end if;
        if public._active_reservation_count(old.id) > 0 then
          raise exception 'PRODUCT_HAS_ACTIVE_RESERVATIONS';
        end if;
        if v_status_changed and new.status not in ('draft', 'published', 'removed') then
          raise exception 'STATUS_NOT_ALLOWED';
        end if;
        -- Срок годности уже опубликованного продукта можно только сократить
        if old.published_at is not null and new.expiry_date > old.expiry_date then
          raise exception 'EXPIRY_EXTENSION_FORBIDDEN';
        end if;
      end if;

      if v_content_changed then
        new.quantity_available := new.quantity - public._completed_quantity(old.id);
        if new.quantity_available <= 0 then
          raise exception 'QUANTITY_BELOW_RESERVED';
        end if;
      end if;
    end if;
  end if;

  v_validate := new.status in ('published', 'pending_review') and (
    (v_direct and (v_content_changed or v_status_changed))
    or (not v_direct and tg_op = 'INSERT')
    -- одобрение модератором / повторная публикация через RPC
    or (not v_direct and tg_op = 'UPDATE' and old.status in ('pending_review', 'draft', 'removed') and new.status = 'published')
  );

  if not v_validate then
    return new;
  end if;

  select * into v_cat from public.categories c where c.id = new.category_id;
  if not found or not v_cat.is_active then
    raise exception 'CATEGORY_INVALID';
  end if;

  select * into v_org from public._org_state(new.organization_id);
  if v_org.kind is distinct from 'donor' then
    raise exception 'ORG_NOT_DONOR';
  end if;
  if v_org.status is distinct from 'verified' then
    raise exception 'ORG_NOT_VERIFIED';
  end if;

  -- 1. Срок годности: истёкшие продукты публиковать нельзя
  if new.expiry_date < v_today then
    raise exception 'PRODUCT_EXPIRED';
  end if;
  if new.production_date is not null and (new.production_date > v_today or new.production_date > new.expiry_date) then
    raise exception 'PRODUCTION_DATE_INVALID';
  end if;

  -- 2. Окно получения: в будущем и не позже окончания срока годности
  if new.pickup_until <= now() then
    raise exception 'PICKUP_WINDOW_PAST';
  end if;
  if (new.pickup_until at time zone 'Asia/Tashkent')::date > new.expiry_date then
    raise exception 'PICKUP_AFTER_EXPIRY';
  end if;

  -- 3. Обязательные подтверждения: упаковка, маркировка, условия хранения
  if not (new.packaging_intact and new.labeling_present and new.storage_confirmed) then
    raise exception 'SAFETY_CONFIRMATION_REQUIRED';
  end if;

  -- 4. Температурный режим
  if v_cat.default_storage <> 'ambient' and new.storage = 'ambient' then
    raise exception 'STORAGE_MISMATCH';
  end if;
  if v_cat.default_storage = 'frozen' and new.storage <> 'frozen' then
    raise exception 'STORAGE_MISMATCH';
  end if;
  if new.storage = 'chilled' then
    if new.temp_min is null or new.temp_max is null then
      raise exception 'TEMPERATURE_REQUIRED';
    end if;
    if new.temp_min < -1 or new.temp_max > 8 then
      raise exception 'TEMPERATURE_INVALID';
    end if;
  elsif new.storage = 'frozen' then
    if new.temp_max is null then
      raise exception 'TEMPERATURE_REQUIRED';
    end if;
    if new.temp_max > -18 then
      raise exception 'TEMPERATURE_INVALID';
    end if;
  end if;

  -- 5. Фотография обязательна
  if coalesce(array_length(new.photos, 1), 0) = 0 then
    raise exception 'PHOTO_REQUIRED';
  end if;

  -- Мягкие признаки → ручная модерация
  if v_cat.requires_review then
    v_flags := v_flags || 'category_requires_review'::text;
  end if;
  if v_cat.is_perishable and new.expiry_date <= v_today + 1 then
    v_flags := v_flags || 'short_shelf_life'::text;
  end if;
  if new.storage <> 'ambient' and (new.pickup_until - new.pickup_from) > interval '3 days' then
    v_flags := v_flags || 'long_cold_window'::text;
  end if;
  if coalesce(v_org.approved_count, 0) - (case when tg_op = 'UPDATE' and old.published_at is not null then 1 else 0 end) < 3 then
    v_flags := v_flags || 'new_store'::text;
  end if;

  new.review_flags := v_flags;

  if v_direct and new.status = 'published' and coalesce(array_length(v_flags, 1), 0) > 0 then
    new.status := 'pending_review';
  end if;

  if new.status = 'published' then
    new.published_at := coalesce(new.published_at, now());
  end if;

  return new;
end;
$$;

create trigger products_validate before insert or update on public.products
  for each row execute function public.validate_product();

-- Уведомление администраторов о предложениях на модерации
create or replace function public.product_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'pending_review' and (tg_op = 'INSERT' or old.status is distinct from 'pending_review') then
    perform public.notify_admins(
      'product_review_needed',
      jsonb_build_object('title', new.title, 'flags', to_jsonb(new.review_flags)),
      '/admin/products?status=pending_review'
    );
    perform public.notify_org(
      new.organization_id, 'product_pending_review',
      jsonb_build_object('title', new.title, 'flags', to_jsonb(new.review_flags)),
      '/dashboard/store/products'
    );
  end if;
  return new;
end;
$$;

create trigger products_after_change after insert or update of status on public.products
  for each row execute function public.product_after_change();

-- ---------------------------------------------------------------------
-- Жалобы: ограничения частоты и автоматическое снятие на проверку
-- ---------------------------------------------------------------------
create or replace function public.complaints_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  if auth.uid() is not null then
    new.reporter_id := auth.uid();
    new.status := 'open';
    new.resolution := null;
    new.handled_by := null;
    new.resolved_at := null;
  end if;

  if new.product_id is not null then
    select organization_id into v_org from public.products where id = new.product_id;
    if v_org is null then
      raise exception 'PRODUCT_NOT_FOUND';
    end if;
    new.organization_id := v_org;
  end if;

  if (select count(*) from public.complaints
      where reporter_id = new.reporter_id and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'COMPLAINT_LIMIT';
  end if;

  if new.product_id is not null and exists (
    select 1 from public.complaints
    where reporter_id = new.reporter_id and product_id = new.product_id and status in ('open', 'in_review')
  ) then
    raise exception 'COMPLAINT_DUPLICATE';
  end if;

  return new;
end;
$$;

create trigger complaints_before_insert before insert on public.complaints
  for each row execute function public.complaints_before_insert();

create or replace function public.complaints_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_open int;
  v_threshold int;
  v_product record;
begin
  perform public.notify_admins('complaint_new', jsonb_build_object('reason', new.reason), '/admin/complaints');

  if new.product_id is null then
    return new;
  end if;

  select id, title, status, organization_id into v_product from public.products where id = new.product_id;
  select count(*) into v_open from public.complaints
    where product_id = new.product_id and status in ('open', 'in_review');

  -- Жалобы на безопасность снимают предложение с публикации быстрее
  v_threshold := case when new.reason in ('expired', 'damaged_packaging', 'storage_violation') then 2 else 3 end;

  if v_product.status = 'published' and v_open >= v_threshold then
    perform public._trusted();
    update public.products
      set status = 'pending_review',
          review_flags = array(select distinct unnest(review_flags || array['complaints']))
      where id = new.product_id;
    perform public.log_action('auto_hide_by_complaints', 'product', new.product_id::text, null,
      jsonb_build_object('open_complaints', v_open));
  end if;

  return new;
end;
$$;

create trigger complaints_after_insert after insert on public.complaints
  for each row execute function public.complaints_after_insert();

-- ---------------------------------------------------------------------
-- Журнал изменений категорий
-- ---------------------------------------------------------------------
create or replace function public.categories_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Системные операции (миграции, скрипты) в журнал модерации не пишем
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' then
    perform public.log_action('category_deleted', 'category', old.id::text, null, jsonb_build_object('slug', old.slug));
    return old;
  end if;
  perform public.log_action(
    case when tg_op = 'INSERT' then 'category_created' else 'category_updated' end,
    'category', new.id::text, null,
    jsonb_build_object('slug', new.slug, 'is_active', new.is_active)
  );
  return new;
end;
$$;

create trigger categories_audit after insert or update or delete on public.categories
  for each row execute function public.categories_audit();
