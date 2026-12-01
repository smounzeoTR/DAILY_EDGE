// Note save errors (pure).
// Server error -> message (anything else: the generic one)
export function noteErrorKey(error: unknown, online: boolean) {
  const message = (error as { message?: string } | null)?.message ?? '';
  if (!online) return 'notes.errors.offline' as const;
  if (message === 'note_entity_not_found') return 'notes.errors.notFound' as const;
  if (message === 'premium_required') return 'notes.errors.premium' as const;
  if (message === 'subscription_required') return 'notes.errors.subscription' as const;
  return 'common.errorGeneric' as const;
}
