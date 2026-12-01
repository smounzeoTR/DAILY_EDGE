import { Redirect } from 'expo-router';

import { useAuth } from '@/lib/auth/AuthProvider';
import { useProfile, useSubscription } from '@/lib/queries';

// Entry point and navigator anchor: sends to the right group for the current state
export default function Index() {
  const { session } = useAuth();
  const profile = useProfile(session?.user.id);
  const onboarded = Boolean(profile.data?.onboarded_at);
  const subscription = useSubscription(session?.user.id ?? '', session !== null && onboarded);
  if (!session) return <Redirect href="/welcome" />;
  if (profile.data?.deletion_requested_at) return <Redirect href="/deletion-pending" />;
  if (!profile.data?.onboarded_at) return <Redirect href="/onboarding" />;
  if (subscription.data?.entitlement === 'none') return <Redirect href="/choose-plan" />;
  return <Redirect href="/today" />;
}
