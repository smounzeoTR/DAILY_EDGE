-- Lot 11b: store purchases through RevenueCat. The webhook and the sync function never trust an
-- event's content: they read the customer state from the RevenueCat REST API, then apply it
-- here (apply_store_state). Events are recorded once (idempotence by event id).

-- ---------------------------------------------------------------------------
-- Webhook events (never readable by users)
-- ---------------------------------------------------------------------------
create table public.revenuecat_events (
  id text primary key check (char_length(id) between 1 and 200),
  type text not null check (char_length(type) <= 60),
  app_user_id text check (char_length(app_user_id) <= 200),
  environment text check (environment in ('SANDBOX', 'PRODUCTION')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text check (char_length(error) <= 500)
);
create index revenuecat_events_received_idx on public.revenuecat_events (received_at desc);
alter table public.revenuecat_events enable row level security;
revoke all on public.revenuecat_events from anon, authenticated;
grant all on public.revenuecat_events to service_role;

-- Records an event once; false when it was already received (a retry of RevenueCat)
create function public.record_revenuecat_event(
  p_id text, p_type text, p_app_user_id text, p_environment text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows integer;
begin
  insert into public.revenuecat_events (id, type, app_user_id, environment)
  values (p_id, p_type, p_app_user_id,
          case when p_environment in ('SANDBOX', 'PRODUCTION') then p_environment end)
  on conflict (id) do nothing;
  get diagnostics v_rows = row_count;
  -- Keep 180 days
  delete from public.revenuecat_events where received_at < now() - interval '180 days';
  return v_rows = 1;
end;
$$;
revoke all on function public.record_revenuecat_event(text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_revenuecat_event(text, text, text, text) to service_role;

create function public.finish_revenuecat_event(p_id text, p_error text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.revenuecat_events
  set processed_at = now(), error = left(p_error, 500)
  where id = p_id;
$$;
revoke all on function public.finish_revenuecat_event(text, text) from public, anon, authenticated;
grant execute on function public.finish_revenuecat_event(text, text) to service_role;

-- New alert kinds: founders places exceeded (a race is honoured), store sync failures
alter table public.ops_alerts drop constraint ops_alerts_kind_check;
alter table public.ops_alerts add constraint ops_alerts_kind_check
  check (kind in ('batch_missing', 'batch_failed', 'ai_cost', 'make_webhook_failed',
                  'founders_oversold', 'store_sync_failed'));

-- ---------------------------------------------------------------------------
-- entitlement(): Founders (lifetime) > active subscription > beta tester > trial > none.
-- Billing grace: access kept while RevenueCat reports it (status grace).
-- ---------------------------------------------------------------------------
create or replace function public.entitlement(p_user_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sub public.subscriptions;
  v_beta boolean;
begin
  if p_user_id is null then
    return 'none';
  end if;
  if not ((select auth.uid()) is null or (select auth.uid()) = p_user_id or public.is_admin()) then
    return 'none';
  end if;
  select * into v_sub from public.subscriptions where user_id = p_user_id;
  -- Paid or granted right first (lifetime: active without end)
  if v_sub.user_id is not null and (
       (v_sub.status in ('active', 'canceled')
        and (v_sub.current_period_end is null or v_sub.current_period_end > now()))
       or v_sub.status = 'grace') then
    return v_sub.plan::text;
  end if;
  select beta_tester into v_beta from public.profiles where user_id = p_user_id;
  if coalesce(v_beta, false)
     and now() <= (public.app_setting_text('beta_premium_until'))::timestamptz then
    return 'premium';
  end if;
  if v_sub.status = 'trialing' and v_sub.trial_ends_at > now() then
    return v_sub.plan::text;
  end if;
  return 'none';
end;
$$;

-- ---------------------------------------------------------------------------
-- Store state read from RevenueCat, applied to subscriptions (service role only).
-- p_state: {"active": bool, "plan": "standard"|"premium", "status": "active"|"canceled"|"grace",
--           "product_id": "de_...", "period_end": ISO|null, "lifetime": bool}
-- An inactive state only ends a store right: a trial or an admin grant is never touched.
-- ---------------------------------------------------------------------------
create function public.apply_store_state(p_user_id uuid, p_state jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub public.subscriptions;
  v_sold integer;
  v_places integer := coalesce((public.app_setting_text('founders_places'))::integer, 500);
begin
  select * into v_sub from public.subscriptions where user_id = p_user_id for update;
  if v_sub.user_id is null then
    raise exception using errcode = 'P0002', message = 'user_not_found';
  end if;
  if coalesce((p_state ->> 'active')::boolean, false) then
    if (p_state ->> 'plan') not in ('standard', 'premium')
       or coalesce(p_state ->> 'status', '') not in ('active', 'canceled', 'grace') then
      raise exception using errcode = '22023', message = 'invalid_store_state';
    end if;
    update public.subscriptions
    set plan = (p_state ->> 'plan')::public.subscription_plan,
        status = p_state ->> 'status',
        provider = 'revenuecat',
        store_product_id = left(p_state ->> 'product_id', 100),
        current_period_end = case when coalesce((p_state ->> 'lifetime')::boolean, false) then null
                                  else (p_state ->> 'period_end')::timestamptz end,
        updated_at = now()
    where user_id = p_user_id;
  elsif v_sub.provider = 'revenuecat' then
    update public.subscriptions
    set status = 'expired', updated_at = now()
    where user_id = p_user_id;
  end if;
  perform public.enforce_plan_limits(p_user_id);
  -- Founders: the stores cannot limit quantities; a race beyond the places is honoured, ops alerted
  if coalesce((p_state ->> 'lifetime')::boolean, false) then
    select count(*) into v_sold from public.subscriptions
    where store_product_id = 'de_premium_lifetime' and status = 'active';
    if v_sold > v_places then
      insert into public.ops_alerts (kind, day, detail)
      values ('founders_oversold', (now() at time zone 'Europe/Paris')::date,
              jsonb_build_object('sold', v_sold, 'places', v_places))
      on conflict (kind, day) do update set detail = excluded.detail, notified_at = null;
    end if;
  end if;
  return jsonb_build_object('entitlement', public.entitlement(p_user_id));
end;
$$;
revoke all on function public.apply_store_state(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.apply_store_state(uuid, jsonb) to service_role;

-- Last time the app asked a sync (the app syncs at start when its cache is older than a day)
alter table public.subscriptions add column store_synced_at timestamptz;

create function public.mark_store_synced(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.subscriptions set store_synced_at = now() where user_id = p_user_id;
$$;
revoke all on function public.mark_store_synced(uuid) from public, anon, authenticated;
grant execute on function public.mark_store_synced(uuid) to service_role;
