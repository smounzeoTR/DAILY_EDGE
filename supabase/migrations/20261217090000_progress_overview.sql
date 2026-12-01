-- Lot 11: Progress by plan, decided by the server. Standard: streak (done days), last 7 days and
-- the goal value; Premium: 30 days, habit logs (rates), energy and reflections. The raw rows stay
-- readable by their owner (their data, also in the export); the progress views are gated here.
create function public.progress_overview(p_today date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_right text;
  v_days integer;
  v_consent boolean;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  v_right := public.entitlement(v_user_id);
  v_days := case when v_right = 'premium' then 30 else 7 end;
  select consent_checkin into v_consent from public.profiles where user_id = v_user_id;
  return jsonb_build_object(
    'entitlement', v_right,
    'window_days', v_days,
    'plans', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', dp.date,
        'plan_items', coalesce((
          select jsonb_agg(jsonb_build_object('status', pi.status, 'origin', pi.origin))
          from public.plan_items pi where pi.plan_id = dp.id), '[]'::jsonb))
        order by dp.date)
      from public.daily_plans dp
      where dp.user_id = v_user_id and dp.date between p_today - (v_days - 1) and p_today), '[]'::jsonb),
    -- Premium only: 30-day habit rates, energy (with the check-in consent)
    'habit_logs', case when v_right = 'premium' then coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_habit_id', h.user_habit_id, 'date', h.date, 'done', h.done, 'minimal', h.minimal))
      from public.habit_logs h
      where h.user_id = v_user_id and h.date between p_today - 61 and p_today), '[]'::jsonb) end,
    'energy', case when v_right = 'premium' and v_consent then coalesce((
      select jsonb_agg(jsonb_build_object('date', c.date, 'energy', c.energy) order by c.date)
      from public.checkins c
      where c.user_id = v_user_id and c.date between p_today - 13 and p_today), '[]'::jsonb) end);
end;
$$;
revoke all on function public.progress_overview(date) from public, anon;
grant execute on function public.progress_overview(date) to authenticated;

-- Evening reflections (Progress, Premium): paginated, 20 per page
create function public.my_reflections(p_page integer)
returns table (date date, reflection text, note text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.entitlement((select auth.uid())) <> 'premium' then
    raise exception using errcode = '42501', message = 'premium_required';
  end if;
  return query
  select c.date, c.reflection, c.note
  from public.checkins c
  where c.user_id = (select auth.uid()) and (c.reflection is not null or c.note is not null)
  order by c.date desc
  offset greatest(coalesce(p_page, 0), 0) * 20 limit 20;
end;
$$;
revoke all on function public.my_reflections(integer) from public, anon;
grant execute on function public.my_reflections(integer) to authenticated;
