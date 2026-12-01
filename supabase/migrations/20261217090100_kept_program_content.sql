-- Lot 11: after a move from Premium to Standard nothing disappears. The premium contents of the
-- program in progress and of the user's own plans stay readable (the program continues to its
-- last day); any other premium content needs Premium.
create function public.is_my_content(p_kind text, p_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case p_kind
    when 'exercise' then
      exists (select 1 from public.plan_items pi
              where pi.user_id = (select auth.uid()) and pi.exercise_id = p_id)
      or exists (select 1 from public.program_steps ps
                 join public.profiles p on p.program_id = ps.program_id
                 where p.user_id = (select auth.uid())
                   and p_id in (ps.main_exercise_id, ps.minimal_exercise_id))
    when 'principle' then
      exists (select 1 from public.daily_plans dp
              where dp.user_id = (select auth.uid()) and dp.principle_id = p_id)
      or exists (select 1 from public.program_steps ps
                 join public.profiles p on p.program_id = ps.program_id
                 where p.user_id = (select auth.uid()) and ps.principle_id = p_id)
    when 'program' then
      exists (select 1 from public.profiles p
              where p.user_id = (select auth.uid()) and p.program_id = p_id)
    when 'habit' then
      exists (select 1 from public.user_habits h
              where h.user_id = (select auth.uid()) and h.template_id = p_id)
    else false
  end;
$$;
revoke all on function public.is_my_content(text, text) from public, anon;
grant execute on function public.is_my_content(text, text) to authenticated;

drop policy principles_read_entitled on public.principles;
drop policy exercises_read_entitled on public.exercises;
drop policy habit_templates_read_entitled on public.habit_templates;
drop policy programs_read_entitled on public.programs;
create policy principles_read_entitled on public.principles for select to authenticated
  using (status = 'published'
    and (tier = 'standard' or (select public.entitlement((select auth.uid()))) = 'premium'
         or public.is_my_content('principle', id)));
create policy exercises_read_entitled on public.exercises for select to authenticated
  using (status = 'published'
    and (tier = 'standard' or (select public.entitlement((select auth.uid()))) = 'premium'
         or public.is_my_content('exercise', id)));
create policy habit_templates_read_entitled on public.habit_templates for select to authenticated
  using (status = 'published'
    and (tier = 'standard' or (select public.entitlement((select auth.uid()))) = 'premium'
         or public.is_my_content('habit', id)));
create policy programs_read_entitled on public.programs for select to authenticated
  using (status = 'published'
    and (tier = 'standard' or (select public.entitlement((select auth.uid()))) = 'premium'
         or public.is_my_content('program', id)));
