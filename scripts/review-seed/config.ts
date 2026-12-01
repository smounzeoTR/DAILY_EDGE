// Values of the reviewers' account (App Store / Google Play), read from .env.<env> (pure).
export type ReviewEnv = Record<string, string | undefined>;

export const MIN_PASSWORD_LENGTH = 16;

export function checkReviewValues(env: ReviewEnv): string[] {
  const errors: string[] = [];
  const email = (env.REVIEW_ACCOUNT_EMAIL ?? '').trim();
  const password = env.REVIEW_ACCOUNT_PASSWORD ?? '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('REVIEW_ACCOUNT_EMAIL invalide');
  else if (email.toLowerCase().endsWith('@daily-edge.local'))
    errors.push('REVIEW_ACCOUNT_EMAIL ne peut pas être une adresse locale de démonstration');
  if (password.length < MIN_PASSWORD_LENGTH)
    errors.push(`REVIEW_ACCOUNT_PASSWORD : ${MIN_PASSWORD_LENGTH} caractères au moins`);
  return errors;
}

// Service key among the project's API keys (Management API), never printed
export function pickServiceKey(
  keys: { name?: string; type?: string | null; api_key?: string | null }[],
): string | null {
  const secret = keys.find((k) => k.type === 'secret' && k.api_key);
  const legacy = keys.find((k) => k.name === 'service_role' && k.api_key);
  return secret?.api_key ?? legacy?.api_key ?? null;
}
