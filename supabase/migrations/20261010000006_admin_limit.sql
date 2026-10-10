-- Изменение лимита активных броней организации-получателя (только администратор)
create or replace function public.admin_set_reservation_limit(p_org_id uuid, p_limit int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  if p_limit is null or p_limit < 0 or p_limit > 100 then
    raise exception 'LIMIT_INVALID';
  end if;
  perform public._trusted();
  update public.organizations set reservation_limit = p_limit where id = p_org_id;
  if not found then
    raise exception 'ORG_NOT_FOUND';
  end if;
  perform public.log_action('org_limit_changed', 'organization', p_org_id::text, null, jsonb_build_object('reservation_limit', p_limit));
end;
$$;

revoke execute on function public.admin_set_reservation_limit(uuid, int) from public, anon;
grant execute on function public.admin_set_reservation_limit(uuid, int) to authenticated;
