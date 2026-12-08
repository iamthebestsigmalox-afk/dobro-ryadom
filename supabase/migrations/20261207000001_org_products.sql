-- =====================================================================
-- Продукты от организаций обоих типов (donor и recipient)
--
-- До этой миграции публиковать предложения могла только организация
-- kind = 'donor'. Теперь это разрешено и получателям (kind = 'recipient'),
-- но по-прежнему только своей проверенной организацией.
--
-- Администратор создаёт продукт от имени любой проверенной организации
-- через отдельную SECURITY DEFINER-функцию admin_create_product().
-- Прямые RLS-политики для администратора не расширяются.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. validate_product: убираем требование kind = 'donor'
--    Проверка status = 'verified' сохраняется, поэтому непроверенные
--    и приостановленные организации публиковать продукты не могут.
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
  if v_org.kind is null then
    raise exception 'ORG_NOT_FOUND';
  end if;
  -- Публиковать может организация любого типа, но только проверенная.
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

-- ---------------------------------------------------------------------
-- 2. RLS products: владелец-организация любого типа
-- ---------------------------------------------------------------------
drop policy if exists products_insert_owner on public.products;
create policy products_insert_owner on public.products
  for insert to authenticated
  with check (
    organization_id = (select public.my_org_id())
    and (select public.current_app_role()) in ('donor', 'recipient')
  );

drop policy if exists products_update_owner on public.products;
create policy products_update_owner on public.products
  for update to authenticated
  using (
    organization_id = (select public.my_org_id())
    and (select public.current_app_role()) in ('donor', 'recipient')
  )
  with check (organization_id = (select public.my_org_id()));

drop policy if exists products_delete_owner on public.products;
create policy products_delete_owner on public.products
  for delete to authenticated
  using (
    organization_id = (select public.my_org_id())
    and (select public.current_app_role()) in ('donor', 'recipient')
    and status = 'draft'
    and published_at is null
  );

-- ---------------------------------------------------------------------
-- 3. Storage: фото в папку своей организации может загружать владелец
--    организации любого типа. Чужие папки по-прежнему запрещены.
-- ---------------------------------------------------------------------
drop policy if exists "product_photos_insert_own_folder" on storage.objects;
create policy "product_photos_insert_own_folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'product-photos'
    and (storage.foldername(name))[1] = (select public.my_org_id())::text
    and (select public.current_app_role()) in ('donor', 'recipient')
  );

drop policy if exists "product_photos_delete_own_folder" on storage.objects;
create policy "product_photos_delete_own_folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'product-photos'
    and (storage.foldername(name))[1] = (select public.my_org_id())::text
  );

-- ---------------------------------------------------------------------
-- 4. reserve_product: запрет бронировать продукт своей организации
--    (актуально для recipient-организаций, которые теперь публикуют)
-- ---------------------------------------------------------------------
create or replace function public.reserve_product(
  p_product_id uuid,
  p_quantity numeric,
  p_pickup_at timestamptz,
  p_needs_delivery boolean default false,
  p_comment text default null,
  p_cold_chain_confirmed boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_org public.organizations%rowtype;
  v_product public.products%rowtype;
  v_donor_status public.org_status;
  v_active int;
  v_daily int;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if public.current_app_role() is distinct from 'recipient' then
    raise exception 'FORBIDDEN';
  end if;
  perform public._trusted();

  -- Блокируем организацию: лимиты считаются без гонок
  select * into v_org from public.organizations where owner_id = v_uid for update;
  if not found then
    raise exception 'ORG_REQUIRED';
  end if;
  if v_org.kind <> 'recipient' or v_org.status <> 'verified' then
    raise exception 'ORG_NOT_VERIFIED';
  end if;

  -- Блокируем продукт: защита от двойного резервирования
  select * into v_product from public.products where id = p_product_id for update;
  if not found then
    raise exception 'PRODUCT_NOT_FOUND';
  end if;

  -- Нельзя бронировать собственное предложение
  if v_product.organization_id = v_org.id then
    raise exception 'OWN_PRODUCT';
  end if;

  select status into v_donor_status from public.organizations where id = v_product.organization_id;
  if v_product.status <> 'published' or v_donor_status <> 'verified' then
    raise exception 'PRODUCT_NOT_AVAILABLE';
  end if;
  if v_product.expiry_date < public.today_uz() then
    raise exception 'PRODUCT_EXPIRED';
  end if;
  if v_product.pickup_until <= now() then
    raise exception 'PICKUP_WINDOW_PAST';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'QUANTITY_INVALID';
  end if;
  if v_product.unit in ('pcs', 'box', 'pack') and p_quantity <> trunc(p_quantity) then
    raise exception 'QUANTITY_INVALID';
  end if;
  if p_quantity > v_product.quantity_available then
    raise exception 'QUANTITY_NOT_AVAILABLE';
  end if;

  if p_pickup_at is null
     or p_pickup_at < v_product.pickup_from
     or p_pickup_at > v_product.pickup_until
     or p_pickup_at < now() - interval '10 minutes' then
    raise exception 'PICKUP_TIME_INVALID';
  end if;

  if v_product.storage <> 'ambient' and not coalesce(p_cold_chain_confirmed, false) then
    raise exception 'COLD_CHAIN_REQUIRED';
  end if;

  if char_length(p_comment) > 500 then
    raise exception 'NOTE_TOO_LONG';
  end if;

  if exists (
    select 1 from public.reservations
    where product_id = p_product_id and recipient_org_id = v_org.id
      and status in ('pending', 'confirmed', 'in_transit', 'delivered')
  ) then
    raise exception 'ALREADY_RESERVED';
  end if;

  select count(*) into v_active from public.reservations
    where recipient_org_id = v_org.id and status in ('pending', 'confirmed', 'in_transit', 'delivered');
  if v_active >= v_org.reservation_limit then
    raise exception 'RESERVATION_LIMIT';
  end if;

  select count(*) into v_daily from public.reservations
    where recipient_org_id = v_org.id and created_at > now() - interval '24 hours';
  if v_daily >= 10 then
    raise exception 'DAILY_LIMIT';
  end if;

  insert into public.reservations (
    product_id, donor_org_id, recipient_org_id, created_by, quantity,
    needs_delivery, pickup_at, comment, cold_chain_confirmed
  ) values (
    p_product_id, v_product.organization_id, v_org.id, v_uid, p_quantity,
    coalesce(p_needs_delivery, false), p_pickup_at, nullif(trim(p_comment), ''), coalesce(p_cold_chain_confirmed, false)
  )
  returning id into v_id;

  update public.products
    set quantity_available = quantity_available - p_quantity,
        status = case when quantity_available - p_quantity <= 0 then 'reserved'::public.product_status else status end
    where id = p_product_id;

  perform public.notify_org(
    v_product.organization_id, 'reservation_new',
    jsonb_build_object('title', v_product.title, 'org_name', v_org.name, 'quantity', p_quantity, 'unit', v_product.unit),
    '/dashboard/store/reservations'
  );

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Администраторское создание продукта от имени проверенной
--    организации любого типа. Отдельная SECURITY DEFINER-операция:
--    прямые RLS-политики products для администратора не расширяются.
-- ---------------------------------------------------------------------
create or replace function public.admin_create_product(
  p_org_id uuid,
  p_intent text,
  p_title text,
  p_description text,
  p_category_id int,
  p_quantity numeric,
  p_unit text,
  p_weight_kg numeric,
  p_boxes_count int,
  p_production_date date,
  p_expiry_date date,
  p_expiry_kind text,
  p_storage text,
  p_temp_min numeric,
  p_temp_max numeric,
  p_allergens text,
  p_city text,
  p_pickup_address text,
  p_lat double precision,
  p_lng double precision,
  p_pickup_from timestamptz,
  p_pickup_until timestamptz,
  p_pickup_notes text,
  p_photos text[],
  p_packaging_intact boolean,
  p_labeling_present boolean,
  p_storage_confirmed boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org public.organizations%rowtype;
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  perform public._trusted();

  select * into v_org from public.organizations where id = p_org_id;
  if not found then
    raise exception 'ORG_NOT_FOUND';
  end if;
  -- Администратор может создавать продукты только для проверенной
  -- организации. Приостановленные и отклонённые организации не подходят.
  if v_org.status is distinct from 'verified' then
    raise exception 'ORG_NOT_VERIFIED';
  end if;

  if p_intent not in ('draft', 'publish') then
    raise exception 'STATUS_NOT_ALLOWED';
  end if;

  if coalesce(array_length(p_photos, 1), 0) > 5 then
    raise exception 'TOO_MANY_PHOTOS';
  end if;
  -- Фото должны лежать в папке выбранной организации либо быть
  -- внешними https-ссылками демонстрационных данных.
  if exists (
    select 1
    from unnest(coalesce(p_photos, '{}'::text[])) as ph
    where ph !~ ('^' || v_org.id::text || '/[A-Za-z0-9._-]+$')
      and ph !~ '^https://'
  ) then
    raise exception 'PHOTO_PATH_INVALID';
  end if;

  insert into public.products (
    organization_id, created_by, title, description, category_id,
    quantity, quantity_available, unit, weight_kg, boxes_count,
    production_date, expiry_date, expiry_kind, storage, temp_min, temp_max,
    allergens, city, pickup_address, lat, lng, pickup_from, pickup_until,
    pickup_notes, packaging_intact, labeling_present, storage_confirmed,
    photos, status
  ) values (
    v_org.id, auth.uid(), p_title, p_description, p_category_id,
    p_quantity, p_quantity, p_unit::public.product_unit, p_weight_kg, p_boxes_count,
    p_production_date, p_expiry_date, p_expiry_kind::public.expiry_kind,
    p_storage::public.storage_type, p_temp_min, p_temp_max,
    p_allergens, p_city, p_pickup_address, p_lat, p_lng, p_pickup_from, p_pickup_until,
    p_pickup_notes, p_packaging_intact, p_labeling_present, p_storage_confirmed,
    coalesce(p_photos, '{}'::text[]),
    case when p_intent = 'publish' then 'published'::public.product_status else 'draft'::public.product_status end
  )
  returning id into v_id;

  perform public.log_action(
    'admin_product_created', 'product', v_id::text, null,
    jsonb_build_object(
      'organization_id', v_org.id,
      'organization_name', v_org.name,
      'organization_kind', v_org.kind,
      'title', p_title,
      'status', case when p_intent = 'publish' then 'published' else 'draft' end
    )
  );

  return v_id;
end;
$$;

revoke execute on function public.admin_create_product(
  uuid, text, text, text, int, numeric, text, numeric, int, date, date, text, text,
  numeric, numeric, text, text, text, double precision, double precision, timestamptz, timestamptz,
  text, text[], boolean, boolean, boolean
) from public, anon;

grant execute on function public.admin_create_product(
  uuid, text, text, text, int, numeric, text, numeric, int, date, date, text, text,
  numeric, numeric, text, text, text, double precision, double precision, timestamptz, timestamptz,
  text, text[], boolean, boolean, boolean
) to authenticated;
