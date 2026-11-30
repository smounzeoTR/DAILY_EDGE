-- One write for "save my note": insert or update the note of an element, whatever the app cache
-- says (a second save before the list reloads no longer hits the unique key).
create function public.save_note(p_entity_type public.note_entity, p_entity_id text, p_body text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.notes (entity_type, entity_id, body)
  values (p_entity_type, p_entity_id, trim(p_body))
  on conflict (user_id, entity_type, entity_id) do update set body = excluded.body
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.save_note(public.note_entity, text, text) from public, anon;
grant execute on function public.save_note(public.note_entity, text, text) to authenticated;
