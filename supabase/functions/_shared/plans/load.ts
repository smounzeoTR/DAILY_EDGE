// Loads everything the engine needs for one user and date (server-side client).
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../database.types.ts';
import { addDays } from '../engine/dates.ts';
import type {
  Catalog,
  EngineInput,
  Entitlement,
  ISODate,
  Language,
  PastPlan,
} from '../engine/index.ts';

type Client = SupabaseClient<Database>;

const HISTORY_DAYS = 60;
const RECENT_DAYS = 7;
const CATALOG_TTL_MS = 5 * 60 * 1000;

export type Profile = Database['public']['Tables']['profiles']['Row'];

function must<T>(result: { data: T | null; error: unknown }, what: string): T {
  if (result.error || result.data === null) {
    throw new Error(`${what}: ${JSON.stringify(result.error)}`);
  }
  return result.data;
}

// Local date of an instant in a time zone (YYYY-MM-DD)
export function localDate(instant: Date, timeZone: string): ISODate {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

// The catalogue changes rarely: cached per warm instance
let catalogCache: { at: number; catalog: Catalog } | null = null;

export async function loadCatalog(db: Client): Promise<Catalog> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) return catalogCache.catalog;
  const [exercises, principles, prerequisites, programs, steps] = await Promise.all([
    db
      .from('exercises')
      .select(
        'id, status, tier, domain, duration_min, difficulty, energy, personas, blockers, repeat_after_days',
      ),
    db.from('exercise_principles').select('exercise_id, principle_id, position').order('position'),
    db.from('exercise_prerequisites').select('exercise_id, prerequisite_id'),
    db.from('programs').select('id, duration_days, status, tier'),
    db
      .from('program_steps')
      .select(
        'program_id, day_index, principle_id, main_exercise_id, minimal_exercise_id, introduced_habit_id, theme_fr, theme_en',
      ),
  ]);
  const principleRows = must(principles, 'exercise_principles');
  const prerequisiteRows = must(prerequisites, 'exercise_prerequisites');
  const catalog: Catalog = {
    exercises: must(exercises, 'exercises').map((e) => ({
      id: e.id,
      status: e.status,
      domain: e.domain,
      principleIds: principleRows.filter((p) => p.exercise_id === e.id).map((p) => p.principle_id),
      durationMin: e.duration_min,
      difficulty: e.difficulty,
      energy: e.energy,
      personas: e.personas,
      blockers: e.blockers,
      prerequisiteIds: prerequisiteRows
        .filter((p) => p.exercise_id === e.id)
        .map((p) => p.prerequisite_id),
      repeatAfterDays: e.repeat_after_days,
      tier: e.tier,
    })),
    programs: must(programs, 'programs')
      .filter((p) => p.status === 'published')
      .map((p) => ({ id: p.id, durationDays: p.duration_days, tier: p.tier })),
    programSteps: must(steps, 'program_steps').map((s) => ({
      programId: s.program_id,
      dayIndex: s.day_index,
      principleId: s.principle_id,
      mainExerciseId: s.main_exercise_id,
      minimalExerciseId: s.minimal_exercise_id,
      introducedHabitId: s.introduced_habit_id,
      themeFr: s.theme_fr,
      themeEn: s.theme_en,
    })),
  };
  catalogCache = { at: Date.now(), catalog };
  return catalog;
}

export async function loadEngineInput(
  db: Client,
  profile: Profile,
  date: ISODate,
  entitlement: Entitlement,
): Promise<EngineInput> {
  const userId = profile.user_id;
  const from60 = addDays(date, -HISTORY_DAYS);
  const from7 = addDays(date, -RECENT_DAYS);
  const [catalog, checkins, plans, history, habitLogs, habits, goals, added] = await Promise.all([
    loadCatalog(db),
    db
      .from('checkins')
      .select('date, energy, mood, minutes_tomorrow')
      .eq('user_id', userId)
      .gte('date', from7)
      .lt('date', date),
    db
      .from('daily_plans')
      .select(
        'date, mode, program_day, program_id, plan_items(exercise_id, status, rating, position, origin)',
      )
      .eq('user_id', userId)
      .gte('date', from60)
      .lt('date', date)
      .order('date'),
    db.rpc('engine_exercise_history', { p_user_id: userId }),
    db
      .from('habit_logs')
      .select('date')
      .eq('user_id', userId)
      .eq('done', true)
      .gte('date', from7)
      .lt('date', date),
    db.from('user_habits').select('template_id').eq('user_id', userId),
    db
      .from('goals')
      .select('target_value, current_value, current_value_updated_at, created_at, deadline')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1),
    // Library additions already in the plan of `date`
    db
      .from('plan_items')
      .select('exercise_id, daily_plans!inner(date)')
      .eq('user_id', userId)
      // Additions, and adopted step exercises (the user's choice too: may be adopted again)
      .or('origin.eq.user,adopted.eq.true')
      .eq('daily_plans.date', date),
  ]);

  const timezone = profile.timezone;
  const goal = must(goals, 'goals')[0];
  const pastPlans: PastPlan[] = must(plans, 'daily_plans').map((p) => ({
    date: p.date,
    mode: p.mode,
    programDay: p.program_day,
    programId: p.program_id,
    items: [...p.plan_items]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({
        exerciseId: i.exercise_id,
        status: i.status,
        rating: i.rating,
        origin: i.origin,
      })),
  }));

  return {
    today: date,
    entitlement,
    language: (profile.locale === 'en' ? 'en' : 'fr') satisfies Language,
    profile: {
      level: profile.level,
      dailyMinutes: profile.daily_minutes,
      persona: profile.persona ?? 'entrepreneur',
      programId: profile.program_id,
      programDay: profile.program_day,
      priorityDomains: profile.priority_domains,
      blockers: profile.blockers,
      onboardedOn: localDate(new Date(profile.onboarded_at ?? Date.now()), timezone),
    },
    checkins: must(checkins, 'checkins').map((c) => ({
      date: c.date,
      energy: c.energy,
      mood: c.mood,
      minutesTomorrow: c.minutes_tomorrow,
    })),
    plans: pastPlans,
    exerciseHistory: must(history, 'engine_exercise_history').map((h) => ({
      exerciseId: h.exercise_id,
      lastDoneOn: h.last_done_on,
      skips: h.skips,
      lastRating1On: h.last_rating1_on,
    })),
    habitLogDates: [...new Set(must(habitLogs, 'habit_logs').map((l) => l.date))],
    userAddedExerciseIds: must(added, 'plan_items').map((i) => i.exercise_id),
    ownedHabitTemplateIds: must(habits, 'user_habits')
      .map((h) => h.template_id)
      .filter((id): id is string => id !== null),
    goal: goal
      ? {
          targetValue: goal.target_value,
          currentValue: goal.current_value,
          currentValueUpdatedOn: goal.current_value_updated_at
            ? localDate(new Date(goal.current_value_updated_at), timezone)
            : null,
          createdOn: localDate(new Date(goal.created_at), timezone),
          deadline: goal.deadline,
        }
      : null,
    catalog,
  };
}

// Right of the user, from the database (the single entitlement() check)
export async function loadEntitlement(db: Client, userId: string): Promise<Entitlement | 'none'> {
  const { data, error } = await db.rpc('entitlement', { p_user_id: userId });
  if (error) throw error;
  return data === 'premium' || data === 'standard' ? data : 'none';
}
