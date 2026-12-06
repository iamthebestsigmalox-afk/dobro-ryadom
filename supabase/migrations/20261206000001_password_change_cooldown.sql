-- =====================================================================
-- Защищённый кулдаун смены пароля.
--
-- Время последней успешной смены пароля хранится не в user_metadata
-- (который пользователь может менять через публичный Auth API), а в
-- отдельной таблице. Таблица недоступна ролям anon/authenticated:
-- RLS включён, политик нет, прямые гранты отозваны.
--
-- Резервирование слота (claim) и фиксация результата (confirm/release)
-- выполняются атомарно на уровне БД, поэтому два параллельных запроса
-- не могут одновременно пройти проверку даже на разных инстансах Vercel.
-- =====================================================================

create table if not exists public.password_change_cooldowns (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Время последней успешной (подтверждённой) смены пароля.
  last_changed_at timestamptz not null,
  -- Токен активного резерва. Пока он не null, идёт смена пароля.
  claim_token uuid,
  claimed_at timestamptz,
  -- Значение last_changed_at до резерва: нужно, чтобы откатить неудачную попытку.
  previous_changed_at timestamptz
);

alter table public.password_change_cooldowns enable row level security;
revoke all on table public.password_change_cooldowns from public, anon, authenticated;

-- Старый ключ больше не является источником истины. Удаляем его, чтобы
-- не оставлять в Auth данных, которые выглядели как защищённое состояние.
update auth.users
   set raw_user_meta_data = raw_user_meta_data - 'password_changed_at'
 where raw_user_meta_data ? 'password_changed_at';

-- ---------------------------------------------------------------------
-- Атомарно резервирует слот смены пароля.
--
-- allowed = true  -> слот занят, вернувшемуся клиенту нужно выполнить смену
--                    пароля и вызвать confirm_password_change(claim_token).
-- allowed = false -> кулдаун ещё активен; retry_after_seconds — сколько ждать.
-- ---------------------------------------------------------------------
create or replace function public.claim_password_change(
  p_user_id uuid,
  p_cooldown interval default interval '5 minutes'
)
returns table (allowed boolean, retry_after_seconds integer, claim_token uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_token uuid := gen_random_uuid();
  v_claimed uuid;
  v_retry integer;
begin
  if p_user_id is null then
    raise exception 'p_user_id is required';
  end if;

  -- Один INSERT ... ON CONFLICT ... WHERE — атомарная проверка и захват.
  -- При конфликте PostgreSQL блокирует строку, затем перечитывает её и
  -- применяет WHERE уже к актуальному значению.
  insert into public.password_change_cooldowns as c
    (user_id, last_changed_at, claim_token, claimed_at, previous_changed_at)
  values (p_user_id, v_now, v_token, v_now, null)
  on conflict (user_id) do update
    set previous_changed_at = c.last_changed_at,
        last_changed_at = v_now,
        claim_token = v_token,
        claimed_at = v_now
    where c.last_changed_at <= v_now - p_cooldown
      and (c.claim_token is null or c.claimed_at <= v_now - p_cooldown)
  returning c.claim_token into v_claimed;

  if v_claimed is not null then
    return query select true, 0, v_claimed;
    return;
  end if;

  select greatest(
           0,
           ceil(extract(epoch from (c.last_changed_at + p_cooldown - v_now)))
         )::integer
    into v_retry
    from public.password_change_cooldowns c
   where c.user_id = p_user_id;

  return query select false, coalesce(v_retry, 0), null::uuid;
end;
$$;

-- ---------------------------------------------------------------------
-- Фиксирует успешную смену пароля. С этого момента действует кулдаун.
-- ---------------------------------------------------------------------
create or replace function public.confirm_password_change(
  p_user_id uuid,
  p_claim_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.password_change_cooldowns
     set claim_token = null,
         claimed_at = null,
         previous_changed_at = null
   where user_id = p_user_id
     and claim_token = p_claim_token;
  return found;
end;
$$;

-- ---------------------------------------------------------------------
-- Откатывает резерв, если пароль точно не был изменён (например, Auth
-- отклонил новый пароль с 4xx). Возвращает прежнее значение кулдауна.
-- ---------------------------------------------------------------------
create or replace function public.release_password_change(
  p_user_id uuid,
  p_claim_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prev timestamptz;
begin
  select previous_changed_at
    into v_prev
    from public.password_change_cooldowns
   where user_id = p_user_id
     and claim_token = p_claim_token;

  if not found then
    return false;
  end if;

  if v_prev is null then
    delete from public.password_change_cooldowns
     where user_id = p_user_id
       and claim_token = p_claim_token;
  else
    update public.password_change_cooldowns
       set last_changed_at = v_prev,
           claim_token = null,
           claimed_at = null,
           previous_changed_at = null
     where user_id = p_user_id
       and claim_token = p_claim_token;
  end if;

  return true;
end;
$$;

-- Только service_role (сервер приложения). Пользователь не может ни читать
-- таблицу, ни вызывать эти функции через публичный API.
revoke execute on function public.claim_password_change(uuid, interval) from public, anon, authenticated;
revoke execute on function public.confirm_password_change(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.release_password_change(uuid, uuid) from public, anon, authenticated;

grant execute on function public.claim_password_change(uuid, interval) to service_role;
grant execute on function public.confirm_password_change(uuid, uuid) to service_role;
grant execute on function public.release_password_change(uuid, uuid) to service_role;
