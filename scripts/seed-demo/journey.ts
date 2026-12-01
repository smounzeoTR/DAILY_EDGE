// Realistic journey shared by seed:demo (local) and review:seed (reviewers' account, remote):
// Entrepreneur, PR1, day 10 today, 11 days of history (2 skips, one low-energy day followed by a
// short version), habits, check-ins, a goal and last week's review.
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../../supabase/functions/_shared/database.types.ts';
import { addDays } from '../../supabase/functions/_shared/habits/schedule.ts';
import { mondayOf } from '../../supabase/functions/_shared/review/buildWeeklyReview.ts';
import {
  generateReviewForUser,
  localClock,
} from '../../supabase/functions/_shared/review/generateReview.ts';

export const TIMEZONE = 'Europe/Paris';

export function must<T>(result: { data: T; error: unknown }, what: string): NonNullable<T> {
  if (result.error || result.data === null || result.data === undefined) {
    throw new Error(`${what}: ${JSON.stringify(result.error)}`);
  }
  return result.data as NonNullable<T>;
}

// Instant of a local Paris date at a given hour (good enough for demo timestamps)
const at = (date: string, hour: number) =>
  new Date(`${date}T${String(hour).padStart(2, '0')}:00:00+01:00`).toISOString();

// 11 days of history: program day, mode, result (2 skips, low energy on J-7 -> short version J-6)
const HISTORY: {
  offset: number;
  day: number;
  mode: 'normal' | 'minimal';
  status: 'done' | 'skipped' | 'too_hard';
  rating: number | null;
}[] = [
  { offset: -11, day: 1, mode: 'normal', status: 'done', rating: 4 },
  { offset: -10, day: 2, mode: 'normal', status: 'done', rating: 5 },
  { offset: -9, day: 3, mode: 'normal', status: 'skipped', rating: null },
  { offset: -8, day: 3, mode: 'normal', status: 'done', rating: 4 },
  { offset: -7, day: 4, mode: 'normal', status: 'done', rating: 3 },
  { offset: -6, day: 5, mode: 'minimal', status: 'done', rating: 4 },
  { offset: -5, day: 6, mode: 'normal', status: 'done', rating: 5 },
  { offset: -4, day: 7, mode: 'normal', status: 'too_hard', rating: null },
  { offset: -3, day: 7, mode: 'normal', status: 'done', rating: 3 },
  { offset: -2, day: 8, mode: 'normal', status: 'done', rating: 4 },
  { offset: -1, day: 9, mode: 'normal', status: 'done', rating: 5 },
];

const REFLECTIONS = [
  "J'ai écrit mon objectif noir sur blanc.",
  'Deux appels de prospection passés.',
  'Journée chargée, rien de spécial.',
  'Bloc de travail profond le matin : efficace.',
  'Fatigué, mais j’ai gardé le rythme.',
  'Version courte faite, ça suffit.',
  'Rendez-vous client calé pour la semaine prochaine.',
  'Exercice trop long aujourd’hui.',
  'Repris l’exercice d’hier, fait.',
  'Une proposition envoyée.',
  'Bonne journée, objectif plus clair.',
];

export type JourneyReview = { weekStart: string; status: string; types: string[] };

export const HISTORY_DAYS = HISTORY.length;

// Fills the journey of an existing, freshly created user (profile, goal, habits, plans, reviews)
export async function seedJourney(
  db: SupabaseClient<Database>,
  userId: string,
  now: Date,
): Promise<JourneyReview[]> {
  const today = localClock(now, TIMEZONE).date;
  const start = addDays(today, -11);
  // Catalogue: PR1 steps and exercises
  const steps = must(
    await db
      .from('program_steps')
      .select('day_index, principle_id, main_exercise_id, minimal_exercise_id, theme_fr')
      .eq('program_id', 'PR1'),
    'program_steps',
  );
  const exercises = must(await db.from('exercises').select('id, proof_type'), 'exercises');
  const proofOf = (id: string) => exercises.find((e) => e.id === id)?.proof_type ?? 'checkbox';

  must(
    await db
      .from('profiles')
      .update({
        onboarded_at: at(start, 8),
        situation: 'entrepreneur',
        priority_domains: ['business_career', 'clarity_goals'],
        blockers: ['procrastination'],
        // Optimistic at onboarding: about 16 min a day in reality (weekly review proposal)
        daily_minutes: 45,
        chronotype: 'morning',
        motivation_style: 'challenge',
        level: 'beginner',
        persona: 'entrepreneur',
        program_id: 'PR1',
        program_start_date: start,
        program_day: 10,
        notify_morning: '07:30',
        notify_evening: '21:00',
        consent_checkin: true,
        consent_at: at(start, 8),
      })
      .eq('user_id', userId)
      .select('user_id'),
    'profile',
  );

  // Goal (current value entered today: trusted by the engine and the review)
  must(
    await db
      .from('goals')
      .insert({
        user_id: userId,
        title: 'Signer 5 nouveaux clients',
        why: 'Rendre mon activité rentable',
        target_value: 5,
        unit: 'clients',
        current_value: 1,
        deadline: addDays(today, 30),
        created_at: at(start, 8),
      })
      .select('id'),
    'goal',
  );

  // Habits: H19 kept up, H21 rarely done (weekly review proposal), H01 regular
  const templates = must(
    await db.from('habit_templates').select('id, frequency').in('id', ['H19', 'H21', 'H01']),
    'templates',
  );
  const habits = must(
    await db
      .from('user_habits')
      .insert(
        ['H19', 'H21', 'H01'].map((id) => ({
          user_id: userId,
          template_id: id,
          frequency: templates.find((t) => t.id === id)?.frequency ?? 'daily',
          created_at: at(start, 8),
        })),
      )
      .select('id, template_id'),
    'user_habits',
  );
  const habitId = (template: string) => habits.find((h) => h.template_id === template)?.id ?? '';

  for (const [index, entry] of HISTORY.entries()) {
    const date = addDays(today, entry.offset);
    const step = steps.find((s) => s.day_index === entry.day);
    if (!step) throw new Error(`missing PR1 step ${entry.day}`);
    const exerciseId = entry.mode === 'minimal' ? step.minimal_exercise_id : step.main_exercise_id;
    const proofType = proofOf(exerciseId);
    const plan = must(
      await db
        .from('daily_plans')
        .insert({
          user_id: userId,
          date,
          mode: entry.mode,
          program_day: entry.day,
          program_id: 'PR1',
          principle_id: step.principle_id,
          why_today:
            entry.mode === 'minimal'
              ? 'Ton énergie était basse hier : voici une version courte pour garder le rythme.'
              : `Semaine ${Math.floor((entry.day - 1) / 7) + 1} de ton programme : ${step.theme_fr.charAt(0).toLowerCase()}${step.theme_fr.slice(1)}.`,
          generated_at: at(date, 2),
          created_at: at(date, 2),
        })
        .select('id')
        .single(),
      'daily_plan',
    );
    must(
      await db
        .from('plan_items')
        .insert({
          plan_id: plan.id,
          user_id: userId,
          exercise_id: exerciseId,
          position: 1,
          status: entry.status,
          rating: entry.status === 'done' ? entry.rating : null,
          proof_value:
            entry.status !== 'done' || proofType === 'checkbox'
              ? null
              : proofType === 'numeric'
                ? '3'
                : REFLECTIONS[index],
          completed_at: entry.status === 'done' ? at(date, 9) : null,
        })
        .select('id'),
      'plan_item',
    );
    must(
      await db
        .from('engine_decisions')
        .insert({
          user_id: userId,
          plan_id: plan.id,
          rules_fired:
            entry.mode === 'minimal' ? ['minimal_low_energy', 'program_step'] : ['program_step'],
          why: { key: entry.mode === 'minimal' ? 'low_energy' : 'program_week', params: {} },
          created_at: at(date, 2),
        })
        .select('id'),
      'engine_decision',
    );

    // Habits: H19 most days, H21 twice, H01 regularly (some minimal versions)
    const logs = [
      ...(entry.offset !== -9 && entry.offset !== -4 ? [{ habit: 'H19', minimal: false }] : []),
      ...(entry.offset === -10 || entry.offset === -3 ? [{ habit: 'H21', minimal: false }] : []),
      ...(entry.offset % 2 === 0 ? [{ habit: 'H01', minimal: entry.offset === -6 }] : []),
    ];
    if (logs.length > 0) {
      must(
        await db
          .from('habit_logs')
          .insert(
            logs.map((l) => ({
              user_habit_id: habitId(l.habit),
              user_id: userId,
              date,
              done: true,
              minimal: l.minimal,
            })),
          )
          .select('date'),
        'habit_logs',
      );
    }

    // Evening check-in (none on the two skipped days); low energy on J-7
    if (entry.status !== 'skipped') {
      must(
        await db
          .from('checkins')
          .insert({
            user_id: userId,
            date,
            energy: entry.offset === -7 ? 2 : entry.offset % 3 === 0 ? 3 : 4,
            mood: entry.offset === -7 ? 3 : 4,
            minutes_tomorrow: entry.offset === -7 ? 15 : 30,
            reflection: REFLECTIONS[index],
          })
          .select('date'),
        'checkin',
      );
    }
  }

  // Weekly reviews (same shared code as the server). Every week the server may consider due
  // during a scenario is generated now, so that neither generate-review nor the hourly batch adds
  // a newer review mid-run: the previous week, plus the current one on Sundays (due from 18:00).
  const profile = must(
    await db.from('profiles').select('*').eq('user_id', userId).single(),
    'profile',
  );
  const clock = localClock(now, TIMEZONE);
  const weekStarts = [addDays(mondayOf(today), -7)];
  if (clock.isoDay === 7) weekStarts.push(mondayOf(today));
  const reviews: JourneyReview[] = [];
  for (const weekStart of weekStarts) {
    const review = await generateReviewForUser(db, profile, weekStart);
    const saved = review.reviewId
      ? must(
          await db.from('weekly_reviews').select('proposals').eq('id', review.reviewId).single(),
          'review',
        )
      : null;
    const types = ((saved?.proposals as { type: string }[] | undefined) ?? []).map((p) => p.type);
    reviews.push({ weekStart, status: review.status, types });
  }
  return reviews;
}
