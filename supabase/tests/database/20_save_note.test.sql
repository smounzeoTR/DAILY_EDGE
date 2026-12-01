-- save_note: one write whatever the app cache says; one note per element and per user.
begin;
create extension if not exists pgtap with schema extensions;

select plan(5);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000020a1', 'n1@example.test', '{"timezone":"Europe/Paris"}'),
  ('00000000-0000-0000-0000-0000000020a2', 'n2@example.test', '{"timezone":"Europe/Paris"}');

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000020a1","role":"authenticated"}', true);
set local role authenticated;
select lives_ok($$ select public.save_note('principle', 'P001', '  Première  ') $$, 'first save');
-- A second save before the list reloads: updated, not refused
select lives_ok($$ select public.save_note('principle', 'P001', 'Seconde') $$, 'second save updates');
select is((select body from public.notes where entity_id = 'P001'), 'Seconde', 'one note, last text');
select throws_ok($$ select public.save_note('habit', gen_random_uuid()::text, 'x') $$,
  '23503', 'note_entity_not_found', 'unknown habit refused');
reset role;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000020a2","role":"authenticated"}', true);
set local role authenticated;
select public.save_note('principle', 'P001', 'Autre');
reset role;
select is((select count(*)::int from public.notes where entity_id = 'P001'), 2,
  'each user has their own note');

select * from finish();
rollback;
