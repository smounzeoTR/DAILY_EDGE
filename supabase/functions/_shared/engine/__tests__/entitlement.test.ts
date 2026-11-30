// Lot 11: a Standard account never gets premium content, whatever its profile and history.
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildPlan, entitledCatalog } from '../buildPlan.ts';
import type { Catalog } from '../types.ts';
import { exercise, makeInput, smallCatalog } from './fixtures.ts';
import { loadRealCatalog } from './realCatalog.ts';

const SEED = 20261130;

describe('premium content and the Standard plan', () => {
  it('a premium step exercise is replaced for Standard, kept for Premium', () => {
    const catalog = smallCatalog();
    catalog.exercises = catalog.exercises.map((e) =>
      e.id === 'E01' ? { ...e, tier: 'premium' as const } : e,
    );
    const standard = buildPlan(makeInput({ entitlement: 'standard', catalog }));
    const premium = buildPlan(makeInput({ entitlement: 'premium', catalog }));
    expect(standard.items.map((i) => i.exerciseId)).not.toContain('E01');
    expect(premium.items.map((i) => i.exerciseId)).toContain('E01');
  });

  it('a premium program is not followed by a Standard account (catalogue mode)', () => {
    const catalog = smallCatalog();
    catalog.programs = catalog.programs.map((p) => ({ ...p, tier: 'premium' as const }));
    catalog.exercises.push(exercise('C01', { durationMin: 5 }));
    const decision = buildPlan(makeInput({ entitlement: 'standard', catalog }));
    expect(decision.programDay).toBeNull();
    expect(decision.items.every((i) => !['E01', 'M01'].includes(i.exerciseId))).toBe(true);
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
            const premium = new Set(exercises.filter((e) => e.tier === 'premium').map((e) => e.id));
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
