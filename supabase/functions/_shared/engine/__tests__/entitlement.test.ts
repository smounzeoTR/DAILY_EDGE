// Lot 11: a Standard account never gets premium content, whatever its profile and history.
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildPlan, entitledCatalog } from '../buildPlan.ts';
import type { Catalog } from '../types.ts';
import { exercise, makeInput, smallCatalog } from './fixtures.ts';
import { loadRealCatalog } from './realCatalog.ts';

const SEED = 20261130;

describe('premium content and the Standard plan', () => {
  it('a premium exercise outside the program is never proposed to Standard', () => {
    const catalog = smallCatalog();
    catalog.exercises.push(exercise('X01', { durationMin: 5, tier: 'premium' }));
    const restricted = entitledCatalog(catalog, 'standard', 'PR1');
    expect(restricted.exercises.map((e) => e.id)).not.toContain('X01');
    expect(entitledCatalog(catalog, 'premium', 'PR1').exercises.map((e) => e.id)).toContain('X01');
  });

  it('move to Standard: the program in progress continues to its last day, premium steps included', () => {
    const catalog = smallCatalog();
    catalog.programs = catalog.programs.map((p) => ({ ...p, tier: 'premium' as const }));
    catalog.exercises = catalog.exercises.map((e) => ({ ...e, tier: 'premium' as const }));
    catalog.exercises.push(exercise('C01', { durationMin: 5 }));
    const decision = buildPlan(makeInput({ entitlement: 'standard', catalog }));
    expect(decision.programDay).toBe(1);
    expect(decision.items.map((i) => i.exerciseId)).toContain('E01');
  });

  it('another premium program is never offered to Standard', () => {
    const catalog = smallCatalog();
    catalog.programs.push({ id: 'PR9', durationDays: 3, tier: 'premium' });
    catalog.programSteps.push({
      ...catalog.programSteps[0]!,
      programId: 'PR9',
      mainExerciseId: 'X9',
    });
    catalog.exercises.push(exercise('X9', { tier: 'premium' }));
    const restricted = entitledCatalog(catalog, 'standard', 'PR1');
    expect(restricted.programs.map((p) => p.id)).toEqual(['PR1']);
    expect(restricted.exercises.map((e) => e.id)).not.toContain('X9');
  });

  it('after the last day of the program: catalogue mode, standard content only', () => {
    const catalog = smallCatalog();
    // Only premium contents outside the program: none may be proposed after its last day
    catalog.exercises = catalog.exercises.map((e) =>
      e.id.startsWith('C') ? { ...e, tier: 'premium' as const } : e,
    );
    catalog.exercises.push(exercise('Z01', { durationMin: 5 }));
    const decision = buildPlan(
      makeInput({
        entitlement: 'standard',
        catalog,
        profile: { ...makeInput().profile, programDay: 4 },
      }),
    );
    expect(decision.programDay).toBeNull();
    expect(decision.items.every((i) => !i.exerciseId.startsWith('C'))).toBe(true);
  });

  it('entitledCatalog keeps everything for Premium', () => {
    const catalog = smallCatalog();
    expect(entitledCatalog(catalog, 'premium')).toBe(catalog);
  });

  describe('real catalogue, random premium contents', () => {
    let real: Catalog;
    beforeAll(async () => {
      real = await loadRealCatalog();
    });

    it('never a premium exercise in a Standard plan', () => {
      fc.assert(
        fc.property(
          fc.array(fc.boolean(), { minLength: 300, maxLength: 300 }),
          fc.constantFrom('PR1', 'PR2', 'PR3', 'PR4', null),
          fc.integer({ min: 1, max: 40 }),
          fc.constantFrom(5, 15, 30, 45),
          (flags, programId, programDay, minutes) => {
            const exercises = real.exercises.map((e, i) => ({
              ...e,
              tier: flags[i % flags.length] ? ('premium' as const) : ('standard' as const),
            }));
            // The program in progress keeps its own step exercises (move from Premium)
            const kept = new Set(
              real.programSteps
                .filter((st) => st.programId === programId)
                .flatMap((st) => [st.mainExerciseId, st.minimalExerciseId]),
            );
            const premium = new Set(
              exercises.filter((e) => e.tier === 'premium' && !kept.has(e.id)).map((e) => e.id),
            );
            const decision = buildPlan(
              makeInput({
                entitlement: 'standard',
                catalog: { ...real, exercises },
                profile: { ...makeInput().profile, programId, programDay, dailyMinutes: minutes },
              }),
            );
            expect(decision.items.filter((i) => premium.has(i.exerciseId))).toEqual([]);
            expect(decision.candidates.filter((c) => premium.has(c.exerciseId))).toEqual([]);
          },
        ),
        { seed: SEED, numRuns: 200 },
      );
    });
  });
});
