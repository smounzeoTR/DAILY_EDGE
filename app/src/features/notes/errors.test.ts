import { describe, expect, it } from 'vitest';

import { noteErrorKey } from './errors';

describe('note save errors', () => {
  it('a precise message instead of the generic one', () => {
    expect(noteErrorKey(new Error('x'), false)).toBe('notes.errors.offline');
    expect(noteErrorKey({ message: 'note_entity_not_found' }, true)).toBe('notes.errors.notFound');
    expect(noteErrorKey({ message: 'premium_required' }, true)).toBe('notes.errors.premium');
    expect(noteErrorKey({ message: 'subscription_required' }, true)).toBe(
      'notes.errors.subscription',
    );
    expect(noteErrorKey({ message: 'boom' }, true)).toBe('common.errorGeneric');
  });
});
