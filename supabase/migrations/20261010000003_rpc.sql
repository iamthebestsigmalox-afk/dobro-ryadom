-- =====================================================================
-- RPC-функции: бронирование, управление статусами, доставки,
-- администрирование, публичная статистика, обслуживание.
-- Каждая функция сама проверяет права текущего пользователя.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Внутренние помощники
-- ---------------------------------------------------------------------

-- Вернуть количество в предложение после отмены/отклонения брони
create or replace function public._return_quantity(p_product_id uuid, p_qty numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.products p
  set quantity_available = least(p.quantity, p.quantity_available + p_qty),
      status = case
        when p.status = 'reserved' and p.expiry_date >= public.today_uz() and p.pickup_until > now()
          then 'published'::public.product_status
        when p.status = 'reserved' then 'expired'::public.product_status
        else p.status
      end
  where p.id = p_product_id;
end;
$$;

-- Отменить незавершённую доставку по брони и предупредить волонтёра
create or replace function public._cancel_delivery(p_reservation_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
begin
  for d in
    update public.deliveries
      set status = 'cancelled'
      where reservation_id = p_reservation_id and status in ('open', 'assigned')
      returning id, volunteer_id, pickup_address
  loop
    if d.volunteer_id is not null then
      perform public.notify(d.volunteer_id, 'delivery_cancelled',
        jsonb_build_object('address', d.pickup_address, 'reason', p_reason), '/dashboard/volunteer');
    end if;
  end loop;
end;
$$;

revoke execute on function public._return_quantity(uuid, numeric) from public, anon, authenticated;
revoke execute on function public._cancel_delivery(uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Бронирование продукта получателем (атомарно, с блокировкой строки)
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
-- Действия с бронью
--   донор:      confirm | reject | hand_over
--   получатель: cancel  | confirm_receipt
-- ---------------------------------------------------------------------
create or replace function public.reservation_action(
  p_reservation_id uuid,
  p_action text,
  p_note text default null,
  p_boxes int default null,
  p_share_story boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_my_org uuid := public.my_org_id();
  v_note text := nullif(trim(p_note), '');
  r public.reservations%rowtype;
  p public.products%rowtype;
  v_donor public.organizations%rowtype;
  v_recipient public.organizations%rowtype;
  v_payload jsonb;
  v_delivery_id uuid;
  v_window_end timestamptz;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if v_my_org is null then
    raise exception 'FORBIDDEN';
  end if;
  perform public._trusted();

  select * into r from public.reservations where id = p_reservation_id for update;
  if not found then
    raise exception 'RESERVATION_NOT_FOUND';
  end if;
  select * into p from public.products where id = r.product_id for update;
  select * into v_donor from public.organizations where id = r.donor_org_id;
  select * into v_recipient from public.organizations where id = r.recipient_org_id;

  if p_action in ('confirm', 'reject', 'hand_over') then
    if r.donor_org_id <> v_my_org then
      raise exception 'FORBIDDEN';
    end if;
  elsif p_action in ('cancel', 'confirm_receipt') then
    if r.recipient_org_id <> v_my_org then
      raise exception 'FORBIDDEN';
    end if;
  else
    raise exception 'ACTION_INVALID';
  end if;

  if char_length(v_note) > (case when p_action = 'confirm_receipt' then 1000 else 500 end) then
    raise exception 'NOTE_TOO_LONG';
  end if;

  v_payload := jsonb_build_object(
    'title', p.title, 'quantity', r.quantity, 'unit', p.unit,
    'donor', v_donor.name, 'recipient', v_recipient.name, 'note', v_note
  );

  if p_action = 'confirm' then
    if r.status <> 'pending' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    if v_donor.status <> 'verified' then
      raise exception 'ORG_NOT_VERIFIED';
    end if;
    if p.status = 'blocked' then
      raise exception 'PRODUCT_NOT_AVAILABLE';
    end if;
    if p.expiry_date < public.today_uz() then
      raise exception 'PRODUCT_EXPIRED';
    end if;
    if p_boxes is not null and (p_boxes < 1 or p_boxes > 1000) then
      raise exception 'BOXES_INVALID';
    end if;

    update public.reservations
      set status = 'confirmed', confirmed_at = now(), donor_note = v_note,
          boxes_count = coalesce(p_boxes, boxes_count, p.boxes_count, 1)
      where id = r.id;

    if r.needs_delivery then
      v_window_end := greatest(r.pickup_at, least(p.pickup_until, r.pickup_at + interval '2 hours'));
      insert into public.deliveries (
        reservation_id, product_title, donor_org_id, recipient_org_id, donor_name, recipient_name,
        city, pickup_address, pickup_lat, pickup_lng,
        dropoff_address, dropoff_lat, dropoff_lng, window_start, window_end,
        boxes_count, requires_cold_chain, notes, is_demo
      ) values (
        r.id, p.title, v_donor.id, v_recipient.id, v_donor.name, v_recipient.name,
        p.city, p.pickup_address, p.lat, p.lng,
        v_recipient.address, v_recipient.lat, v_recipient.lng, r.pickup_at, v_window_end,
        greatest(coalesce(p_boxes, r.boxes_count, p.boxes_count, 1), 1), p.storage <> 'ambient', p.pickup_notes, r.is_demo
      )
      returning id into v_delivery_id;

      -- Уведомить проверенных волонтёров города
      insert into public.notifications (user_id, type, payload, link)
      select pr.id, 'delivery_new',
        jsonb_build_object('title', p.title, 'city', p.city, 'pickup_at', r.pickup_at),
        '/dashboard/volunteer'
      from public.profiles pr
      where pr.role = 'volunteer' and pr.is_verified and not pr.is_blocked
        and (pr.city is null or pr.city = p.city);
    end if;

    perform public.notify_org(r.recipient_org_id, 'reservation_confirmed', v_payload, '/dashboard/recipient/reservations');

  elsif p_action = 'reject' then
    if r.status not in ('pending', 'confirmed') then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    if r.status = 'confirmed' and v_note is null then
      raise exception 'REASON_REQUIRED';
    end if;
    update public.reservations
      set status = 'rejected', cancelled_at = now(), donor_note = coalesce(v_note, donor_note)
      where id = r.id;
    perform public._return_quantity(p.id, r.quantity);
    perform public._cancel_delivery(r.id, v_note);
    perform public.notify_org(r.recipient_org_id, 'reservation_rejected', v_payload, '/dashboard/recipient/reservations');

  elsif p_action = 'hand_over' then
    if r.status <> 'confirmed' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    if p.expiry_date < public.today_uz() then
      raise exception 'PRODUCT_EXPIRED';
    end if;
    if exists (select 1 from public.deliveries where reservation_id = r.id and status = 'assigned') then
      -- Передача волонтёру
      update public.deliveries set status = 'picked_up', picked_up_at = now()
        where reservation_id = r.id and status = 'assigned';
      update public.reservations set status = 'in_transit', handed_over_at = now() where id = r.id;
      perform public.notify_org(r.recipient_org_id, 'delivery_picked_up', v_payload, '/dashboard/recipient/reservations');
    else
      -- Самовывоз получателем
      perform public._cancel_delivery(r.id, 'self_pickup');
      update public.reservations set status = 'delivered', handed_over_at = now() where id = r.id;
      perform public.notify_org(r.recipient_org_id, 'reservation_handed_over', v_payload, '/dashboard/recipient/reservations');
    end if;

  elsif p_action = 'cancel' then
    if r.status not in ('pending', 'confirmed') then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    update public.reservations set status = 'cancelled', cancelled_at = now() where id = r.id;
    perform public._return_quantity(p.id, r.quantity);
    perform public._cancel_delivery(r.id, v_note);
    perform public.notify_org(r.donor_org_id, 'reservation_cancelled', v_payload, '/dashboard/store/reservations');

  elsif p_action = 'confirm_receipt' then
    if r.status not in ('confirmed', 'in_transit', 'delivered') then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    update public.reservations
      set status = 'completed', completed_at = now(),
          receipt_note = v_note,
          share_story = coalesce(p_share_story, false) and v_note is not null
      where id = r.id;
    update public.deliveries set status = 'delivered', delivered_at = coalesce(delivered_at, now())
      where reservation_id = r.id and status = 'picked_up';
    perform public._cancel_delivery(r.id, 'received');
    if p.quantity_available <= 0 and public._active_reservation_count(p.id) = 0 and p.status = 'reserved' then
      update public.products set status = 'completed' where id = p.id;
    end if;
    perform public.notify_org(r.donor_org_id, 'reservation_completed', v_payload, '/dashboard/store/history');
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Экстренное снятие продукта донором (например, обнаружена порча)
-- ---------------------------------------------------------------------
create or replace function public.donor_withdraw_product(p_product_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.products%rowtype;
  rec record;
  v_reason text := nullif(trim(p_reason), '');
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  perform public._trusted();

  select * into p from public.products where id = p_product_id for update;
  if not found or p.organization_id is distinct from public.my_org_id() then
    raise exception 'FORBIDDEN';
  end if;
  if p.status in ('blocked', 'completed', 'expired', 'removed') then
    raise exception 'STATUS_TRANSITION_INVALID';
  end if;
  if char_length(v_reason) > 500 then
    raise exception 'NOTE_TOO_LONG';
  end if;

  for rec in
    update public.reservations
      set status = 'rejected', cancelled_at = now(), donor_note = coalesce(v_reason, 'withdrawn')
      where product_id = p.id and status in ('pending', 'confirmed')
      returning id, recipient_org_id, quantity
  loop
    perform public._cancel_delivery(rec.id, v_reason);
    perform public.notify_org(rec.recipient_org_id, 'reservation_rejected',
      jsonb_build_object('title', p.title, 'note', coalesce(v_reason, 'withdrawn')),
      '/dashboard/recipient/reservations');
  end loop;

  update public.products set status = 'removed' where id = p.id;
  perform public.log_action('product_withdrawn_by_donor', 'product', p.id::text, v_reason);
end;
$$;

-- ---------------------------------------------------------------------
-- Доставки: волонтёр берёт задачу (атомарно), меняет статусы
-- ---------------------------------------------------------------------
create or replace function public.claim_delivery(p_delivery_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_active int;
  d public.deliveries%rowtype;
  r public.reservations%rowtype;
  v_title text;
  v_name text;
begin
  if not public.is_verified_volunteer() then
    raise exception 'VOLUNTEER_NOT_VERIFIED';
  end if;
  perform public._trusted();

  select count(*) into v_active from public.deliveries
    where volunteer_id = v_uid and status in ('assigned', 'picked_up');
  if v_active >= 3 then
    raise exception 'VOLUNTEER_LIMIT';
  end if;

  update public.deliveries
    set volunteer_id = v_uid, status = 'assigned', assigned_at = now()
    where id = p_delivery_id and status = 'open' and volunteer_id is null
    returning * into d;
  if not found then
    raise exception 'DELIVERY_NOT_AVAILABLE';
  end if;

  select * into r from public.reservations where id = d.reservation_id;
  if r.status <> 'confirmed' then
    raise exception 'DELIVERY_NOT_AVAILABLE';
  end if;
  select title into v_title from public.products where id = r.product_id;
  select full_name into v_name from public.profiles where id = v_uid;

  perform public.notify_org(r.donor_org_id, 'delivery_assigned',
    jsonb_build_object('title', v_title, 'volunteer', v_name), '/dashboard/store/reservations');
  perform public.notify_org(r.recipient_org_id, 'delivery_assigned',
    jsonb_build_object('title', v_title, 'volunteer', v_name), '/dashboard/recipient/reservations');
end;
$$;

create or replace function public.delivery_action(p_delivery_id uuid, p_action text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_note text := nullif(trim(p_note), '');
  d public.deliveries%rowtype;
  r public.reservations%rowtype;
  v_title text;
  v_payload jsonb;
begin
  if not public.is_verified_volunteer() then
    raise exception 'VOLUNTEER_NOT_VERIFIED';
  end if;
  perform public._trusted();

  select * into d from public.deliveries where id = p_delivery_id for update;
  if not found or d.volunteer_id is distinct from v_uid then
    raise exception 'FORBIDDEN';
  end if;
  if char_length(v_note) > 500 then
    raise exception 'NOTE_TOO_LONG';
  end if;

  select * into r from public.reservations where id = d.reservation_id for update;
  select title into v_title from public.products where id = r.product_id;
  v_payload := jsonb_build_object('title', v_title, 'note', v_note);

  if p_action = 'release' then
    if d.status <> 'assigned' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    update public.deliveries set status = 'open', volunteer_id = null, assigned_at = null where id = d.id;
    perform public.notify_org(r.donor_org_id, 'delivery_released', v_payload, '/dashboard/store/reservations');
    perform public.notify_org(r.recipient_org_id, 'delivery_released', v_payload, '/dashboard/recipient/reservations');

  elsif p_action = 'picked_up' then
    if d.status <> 'assigned' or r.status <> 'confirmed' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    update public.deliveries set status = 'picked_up', picked_up_at = now(), volunteer_note = coalesce(v_note, volunteer_note)
      where id = d.id;
    update public.reservations set status = 'in_transit', handed_over_at = now() where id = r.id;
    perform public.notify_org(r.recipient_org_id, 'delivery_picked_up', v_payload, '/dashboard/recipient/reservations');

  elsif p_action = 'delivered' then
    if d.status <> 'picked_up' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    update public.deliveries set status = 'delivered', delivered_at = now(), volunteer_note = coalesce(v_note, volunteer_note)
      where id = d.id;
    if r.status = 'in_transit' then
      update public.reservations set status = 'delivered' where id = r.id;
    end if;
    perform public.notify_org(r.recipient_org_id, 'delivery_delivered', v_payload, '/dashboard/recipient/reservations');
    perform public.notify_org(r.donor_org_id, 'delivery_delivered', v_payload, '/dashboard/store/reservations');
  else
    raise exception 'ACTION_INVALID';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Уведомления
-- ---------------------------------------------------------------------
create or replace function public.mark_notifications_read(p_id uuid default null)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
    set read_at = now()
    where user_id = auth.uid() and read_at is null and (p_id is null or id = p_id);
$$;

-- ---------------------------------------------------------------------
-- АДМИНИСТРИРОВАНИЕ (все функции проверяют is_admin() на сервере)
-- ---------------------------------------------------------------------
create or replace function public.admin_set_org_status(
  p_org_id uuid,
  p_status public.org_status,
  p_reason text default null,
  p_reservation_limit int default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.organizations%rowtype;
  v_reason text := nullif(trim(p_reason), '');
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  perform public._trusted();

  if p_status in ('rejected', 'suspended') and v_reason is null then
    raise exception 'REASON_REQUIRED';
  end if;
  if p_reservation_limit is not null and (p_reservation_limit < 0 or p_reservation_limit > 100) then
    raise exception 'LIMIT_INVALID';
  end if;

  update public.organizations
    set status = p_status,
        status_reason = v_reason,
        verified_at = case when p_status = 'verified' then now() else verified_at end,
        verified_by = case when p_status = 'verified' then auth.uid() else verified_by end,
        reservation_limit = coalesce(p_reservation_limit, reservation_limit)
    where id = p_org_id
    returning * into o;
  if not found then
    raise exception 'ORG_NOT_FOUND';
  end if;

  perform public.notify(o.owner_id, 'org_' || p_status::text,
    jsonb_build_object('org_name', o.name, 'reason', v_reason), '/dashboard');
  perform public.log_action('org_' || p_status::text, 'organization', o.id::text, v_reason,
    jsonb_build_object('name', o.name, 'reservation_limit', o.reservation_limit));
end;
$$;

create or replace function public.admin_moderate_product(p_product_id uuid, p_action text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.products%rowtype;
  rec record;
  v_reason text := nullif(trim(p_reason), '');
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  perform public._trusted();

  select * into p from public.products where id = p_product_id for update;
  if not found then
    raise exception 'PRODUCT_NOT_FOUND';
  end if;

  if p_action = 'approve' then
    if p.status <> 'pending_review' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    -- Жёсткие правила безопасности проверит триггер validate_product
    update public.products
      set status = 'published', reviewed_by = auth.uid(), reviewed_at = now(), moderation_note = v_reason
      where id = p.id;
    perform public.notify_org(p.organization_id, 'product_approved',
      jsonb_build_object('title', p.title, 'reason', v_reason), '/dashboard/store/products');

  elsif p_action = 'reject' then
    if p.status <> 'pending_review' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    if v_reason is null then
      raise exception 'REASON_REQUIRED';
    end if;
    update public.products
      set status = 'draft', reviewed_by = auth.uid(), reviewed_at = now(), moderation_note = v_reason
      where id = p.id;
    perform public.notify_org(p.organization_id, 'product_rejected',
      jsonb_build_object('title', p.title, 'reason', v_reason), '/dashboard/store/products');

  elsif p_action = 'block' then
    if p.status = 'blocked' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    if v_reason is null then
      raise exception 'REASON_REQUIRED';
    end if;
    update public.products
      set status = 'blocked', reviewed_by = auth.uid(), reviewed_at = now(), moderation_note = v_reason
      where id = p.id;

    -- Активные брони отменяются, получатель предупреждается
    for rec in
      update public.reservations
        set status = 'cancelled', cancelled_at = now(), donor_note = 'blocked_by_moderator'
        where product_id = p.id and status in ('pending', 'confirmed')
        returning id, recipient_org_id
    loop
      perform public._cancel_delivery(rec.id, 'blocked_by_moderator');
      perform public.notify_org(rec.recipient_org_id, 'product_safety_alert',
        jsonb_build_object('title', p.title, 'reason', v_reason, 'stage', 'cancelled'),
        '/dashboard/recipient/reservations');
    end loop;

    -- Если продукт уже передан — срочное предупреждение не употреблять
    for rec in
      select distinct recipient_org_id from public.reservations
      where product_id = p.id
        and (status in ('in_transit', 'delivered') or (status = 'completed' and completed_at > now() - interval '7 days'))
    loop
      perform public.notify_org(rec.recipient_org_id, 'product_safety_alert',
        jsonb_build_object('title', p.title, 'reason', v_reason, 'stage', 'received'),
        '/dashboard/recipient/history');
    end loop;

    perform public.notify_org(p.organization_id, 'product_blocked',
      jsonb_build_object('title', p.title, 'reason', v_reason), '/dashboard/store/products');

  elsif p_action = 'unblock' then
    if p.status <> 'blocked' then
      raise exception 'STATUS_TRANSITION_INVALID';
    end if;
    update public.products
      set status = 'draft', reviewed_by = auth.uid(), reviewed_at = now(), moderation_note = v_reason
      where id = p.id;
    perform public.notify_org(p.organization_id, 'product_unblocked',
      jsonb_build_object('title', p.title, 'reason', v_reason), '/dashboard/store/products');
  else
    raise exception 'ACTION_INVALID';
  end if;

  perform public.log_action('product_' || p_action, 'product', p.id::text, v_reason,
    jsonb_build_object('title', p.title, 'previous_status', p.status));
end;
$$;

create or replace function public.admin_handle_complaint(
  p_complaint_id uuid,
  p_status public.complaint_status,
  p_resolution text default null,
  p_block_product boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.complaints%rowtype;
  v_resolution text := nullif(trim(p_resolution), '');
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  perform public._trusted();

  if p_status in ('resolved', 'dismissed') and v_resolution is null then
    raise exception 'REASON_REQUIRED';
  end if;

  update public.complaints
    set status = p_status,
        resolution = coalesce(v_resolution, resolution),
        handled_by = auth.uid(),
        resolved_at = case when p_status in ('resolved', 'dismissed') then now() else null end
    where id = p_complaint_id
    returning * into c;
  if not found then
    raise exception 'COMPLAINT_NOT_FOUND';
  end if;

  if p_block_product and c.product_id is not null then
    if exists (select 1 from public.products where id = c.product_id and status <> 'blocked') then
      perform public.admin_moderate_product(c.product_id, 'block', coalesce(v_resolution, 'complaint'));
    end if;
  end if;

  if p_status in ('resolved', 'dismissed') then
    perform public.notify(c.reporter_id, 'complaint_' || p_status::text,
      jsonb_build_object('reason', c.reason, 'resolution', v_resolution), '/dashboard/notifications');
  end if;

  perform public.log_action('complaint_' || p_status::text, 'complaint', c.id::text, v_resolution,
    jsonb_build_object('product_id', c.product_id, 'blocked', p_block_product));
end;
$$;

create or replace function public.admin_set_user(
  p_user_id uuid,
  p_is_verified boolean default null,
  p_is_blocked boolean default null,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u public.profiles%rowtype;
  v_reason text := nullif(trim(p_reason), '');
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  if p_user_id = auth.uid() and p_is_blocked then
    raise exception 'CANNOT_BLOCK_SELF';
  end if;
  if p_is_blocked and v_reason is null then
    raise exception 'REASON_REQUIRED';
  end if;
  perform public._trusted();

  update public.profiles
    set is_verified = coalesce(p_is_verified, is_verified),
        is_blocked = coalesce(p_is_blocked, is_blocked)
    where id = p_user_id
    returning * into u;
  if not found then
    raise exception 'USER_NOT_FOUND';
  end if;

  -- Заблокированный или снятый с проверки волонтёр теряет незавершённые задачи
  if u.is_blocked or not u.is_verified then
    update public.deliveries set status = 'open', volunteer_id = null, assigned_at = null
      where volunteer_id = u.id and status = 'assigned';
  end if;

  if p_is_verified is true then
    perform public.notify(u.id, 'user_verified', '{}'::jsonb, '/dashboard/volunteer');
  end if;

  perform public.log_action(
    case
      when p_is_blocked is true then 'user_blocked'
      when p_is_blocked is false then 'user_unblocked'
      when p_is_verified is true then 'user_verified'
      else 'user_unverified'
    end,
    'user', u.id::text, v_reason,
    jsonb_build_object('email', u.email, 'role', u.role)
  );
end;
$$;

-- ---------------------------------------------------------------------
-- Публичные функции (главная страница)
-- ---------------------------------------------------------------------
create or replace function public.public_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'transfers', (select count(*) from public.reservations where status = 'completed'),
    'saved_kg', (
      select coalesce(round(sum(
        case
          when p.unit in ('kg', 'l') then r.quantity
          when p.weight_kg is not null then p.weight_kg * r.quantity / p.quantity
          else 0
        end
      )), 0)
      from public.reservations r
      join public.products p on p.id = r.product_id
      where r.status = 'completed'
    ),
    'active_offers', (
      select count(*) from public.products p
      join public.organizations o on o.id = p.organization_id
      where p.status = 'published' and o.status = 'verified'
        and p.expiry_date >= public.today_uz() and p.pickup_until > now()
    ),
    'donors', (select count(*) from public.organizations where kind = 'donor' and status = 'verified'),
    'recipients', (select count(*) from public.organizations where kind = 'recipient' and status = 'verified'),
    'volunteers', (select count(*) from public.profiles where role = 'volunteer' and is_verified and not is_blocked),
    'has_demo', exists (select 1 from public.organizations where is_demo)
  );
$$;

create or replace function public.category_offer_counts()
returns table (category_id int, offers int)
language sql
stable
security definer
set search_path = ''
as $$
  select p.category_id, count(*)::int
  from public.products p
  join public.organizations o on o.id = p.organization_id
  where p.status = 'published' and o.status = 'verified'
    and p.expiry_date >= public.today_uz() and p.pickup_until > now()
  group by p.category_id;
$$;

-- Истории передач: только завершённые передачи, где получатель
-- сам написал отзыв и дал согласие на публикацию.
create or replace function public.success_stories(p_limit int default 6)
returns table (
  id uuid,
  product_title text,
  category_slug text,
  quantity numeric,
  unit public.product_unit,
  donor_name text,
  donor_type public.org_type,
  recipient_name text,
  city text,
  completed_at timestamptz,
  note text,
  photo text,
  is_demo boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, p.title, c.slug, r.quantity, p.unit, d.name, d.org_type, rc.name, p.city,
         r.completed_at, r.receipt_note, p.photos[1], r.is_demo
  from public.reservations r
  join public.products p on p.id = r.product_id
  join public.categories c on c.id = p.category_id
  join public.organizations d on d.id = r.donor_org_id
  join public.organizations rc on rc.id = r.recipient_org_id
  where r.status = 'completed' and r.share_story and r.receipt_note is not null
    and p.status <> 'blocked'
  order by r.completed_at desc
  limit least(greatest(coalesce(p_limit, 6), 1), 24);
$$;

-- ---------------------------------------------------------------------
-- Обслуживание: истечение сроков (запускается pg_cron каждые 15 минут)
-- ---------------------------------------------------------------------
create or replace function public.expire_overdue()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := public.today_uz();
  v_res int := 0;
  v_prod int := 0;
  rec record;
begin
  perform public._trusted();

  for rec in
    update public.reservations r
      set status = 'expired', cancelled_at = now()
      from public.products p
      where p.id = r.product_id
        and (
          (r.status = 'pending' and (p.expiry_date < v_today or p.pickup_until < now()))
          or (r.status = 'confirmed' and p.expiry_date < v_today)
        )
      returning r.id, r.donor_org_id, r.recipient_org_id, p.title
  loop
    v_res := v_res + 1;
    perform public._cancel_delivery(rec.id, 'expired');
    perform public.notify_org(rec.recipient_org_id, 'reservation_expired',
      jsonb_build_object('title', rec.title), '/dashboard/recipient/reservations');
    perform public.notify_org(rec.donor_org_id, 'reservation_expired',
      jsonb_build_object('title', rec.title), '/dashboard/store/reservations');
  end loop;

  with expired as (
    update public.products
      set status = 'expired'
      where (status in ('published', 'pending_review', 'reserved') and expiry_date < v_today)
         or (status in ('published', 'pending_review') and pickup_until < now())
         or (status = 'reserved' and pickup_until < now() and public._active_reservation_count(id) = 0)
      returning 1
  )
  select count(*) into v_prod from expired;

  return jsonb_build_object('reservations', v_res, 'products', v_prod);
end;
$$;

-- ---------------------------------------------------------------------
-- Права на выполнение RPC
-- ---------------------------------------------------------------------
revoke execute on function public.reserve_product(uuid, numeric, timestamptz, boolean, text, boolean) from public, anon;
revoke execute on function public.reservation_action(uuid, text, text, int, boolean) from public, anon;
revoke execute on function public.donor_withdraw_product(uuid, text) from public, anon;
revoke execute on function public.claim_delivery(uuid) from public, anon;
revoke execute on function public.delivery_action(uuid, text, text) from public, anon;
revoke execute on function public.mark_notifications_read(uuid) from public, anon;
revoke execute on function public.admin_set_org_status(uuid, public.org_status, text, int) from public, anon;
revoke execute on function public.admin_moderate_product(uuid, text, text) from public, anon;
revoke execute on function public.admin_handle_complaint(uuid, public.complaint_status, text, boolean) from public, anon;
revoke execute on function public.admin_set_user(uuid, boolean, boolean, text) from public, anon;
revoke execute on function public.expire_overdue() from public, anon, authenticated;

grant execute on function public.reserve_product(uuid, numeric, timestamptz, boolean, text, boolean) to authenticated;
grant execute on function public.reservation_action(uuid, text, text, int, boolean) to authenticated;
grant execute on function public.donor_withdraw_product(uuid, text) to authenticated;
grant execute on function public.claim_delivery(uuid) to authenticated;
grant execute on function public.delivery_action(uuid, text, text) to authenticated;
grant execute on function public.mark_notifications_read(uuid) to authenticated;
grant execute on function public.admin_set_org_status(uuid, public.org_status, text, int) to authenticated;
grant execute on function public.admin_moderate_product(uuid, text, text) to authenticated;
grant execute on function public.admin_handle_complaint(uuid, public.complaint_status, text, boolean) to authenticated;
grant execute on function public.admin_set_user(uuid, boolean, boolean, text) to authenticated;

grant execute on function public.public_stats() to anon, authenticated;
grant execute on function public.category_offer_counts() to anon, authenticated;
grant execute on function public.success_stories(int) to anon, authenticated;
