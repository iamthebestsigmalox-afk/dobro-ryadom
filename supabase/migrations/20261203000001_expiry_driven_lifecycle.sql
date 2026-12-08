-- =====================================================================
-- Жизненный цикл предложения определяется только сроком годности.
--
-- pickup_until остаётся окном выдачи: по нему работают бронирование,
-- доставка и проверки безопасности. Но он больше не скрывает объявление
-- из каталога и не переводит продукт в expired раньше expiry_date.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Публичный каталог: продукт виден до конца срока годности
-- ---------------------------------------------------------------------
drop policy if exists products_select_public on public.products;

create policy products_select_public on public.products
  for select to anon, authenticated
  using (
    status = 'published'
    and expiry_date >= (select public.today_uz())
    and exists (
      select 1 from public.organizations o
      where o.id = products.organization_id and o.status = 'verified'
    )
  );

-- ---------------------------------------------------------------------
-- Возврат количества после отмены брони: продукт снова публикуется,
-- если срок годности ещё не истёк (окно получения на это не влияет).
-- ---------------------------------------------------------------------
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
        when p.status = 'reserved' and p.expiry_date >= public.today_uz()
          then 'published'::public.product_status
        when p.status = 'reserved' then 'expired'::public.product_status
        else p.status
      end
  where p.id = p_product_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Публичная статистика и счётчики категорий: те же условия, что и RLS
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
        and p.expiry_date >= public.today_uz()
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
    and p.expiry_date >= public.today_uz()
  group by p.category_id;
$$;

-- ---------------------------------------------------------------------
-- Обслуживание: продукт истекает только по expiry_date.
-- Брони по-прежнему истекают по окну получения: это организация выдачи,
-- а не срок жизни объявления.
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
      where status in ('published', 'pending_review', 'reserved')
        and expiry_date < v_today
      returning 1
  )
  select count(*) into v_prod from expired;

  return jsonb_build_object('reservations', v_res, 'products', v_prod);
end;
$$;

revoke execute on function public._return_quantity(uuid, numeric) from public, anon, authenticated;
revoke execute on function public.expire_overdue() from public, anon, authenticated;
