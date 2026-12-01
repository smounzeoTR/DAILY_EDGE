// Lot 11: « Niveau » column; absent -> standard for the launch catalogue, premium otherwise.
import { describe, expect, it } from 'vitest';

import { makeWorkbook, setCell } from './fixtures.ts';
import { importWorkbook } from './import.ts';
import { defaultTier } from './launch.ts';

const run = (wb = makeWorkbook()) => importWorkbook(wb, 'test.xlsx');

describe('content level (Niveau)', () => {
  it('without the column: launch catalogue standard, anything else premium', () => {
    expect(defaultTier('exercises', 'E001')).toBe('standard');
    expect(defaultTier('exercises', 'E288')).toBe('premium');
    expect(defaultTier('principles', 'P115')).toBe('standard');
    expect(defaultTier('principles', 'P116')).toBe('premium');
    expect(defaultTier('habits', 'H42')).toBe('standard');
    expect(defaultTier('programs', 'PR5')).toBe('premium');
    const { catalog } = run();
    expect(catalog.exercises.find((e) => e.id === 'E001')?.tier).toBe('standard');
  });

  it('the column wins, case-insensitive', () => {
    const wb = makeWorkbook();
    setCell(wb, 'Exercices', 0, 'Niveau', 'Premium');
    setCell(wb, 'Programmes', 0, 'Niveau', 'standard');
    const { catalog, issues } = run(wb);
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    expect(catalog.exercises[0]?.tier).toBe('premium');
    expect(catalog.programs[0]?.tier).toBe('standard');
  });

  it('an unknown level is an error', () => {
    const wb = makeWorkbook();
    setCell(wb, 'Exercices', 0, 'Niveau', 'Or');
    const { issues } = run(wb);
    expect(issues.some((i) => i.level === 'error' && i.message.includes('Niveau'))).toBe(true);
  });

  it('the level is written in the seed', () => {
    const wb = makeWorkbook();
    setCell(wb, 'Exercices', 0, 'Niveau', 'Premium');
    expect(run(wb).sql).toMatch(/'published', 'premium'\)/);
  });
});
