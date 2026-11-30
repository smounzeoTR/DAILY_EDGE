// Default level when the « Niveau » column is absent: the launch catalogue (published on
// 30 November 2026, data/launch-catalogue.json) is standard, any other content premium.
import launch from '../../data/launch-catalogue.json' with { type: 'json' };

import type { ContentTier } from './types.ts';

export type TierKind = 'principles' | 'exercises' | 'habits' | 'programs';

const sets: Record<TierKind, Set<string>> = {
  principles: new Set(launch.principles),
  exercises: new Set(launch.exercises),
  habits: new Set(launch.habits),
  programs: new Set(launch.programs),
};

export function defaultTier(kind: TierKind, id: string): ContentTier {
  return sets[kind].has(id) ? 'standard' : 'premium';
}
