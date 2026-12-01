// Trial over without a subscription: the subscription screen, with what stays accessible
// (notebook reading, export, deletion, consents, sign-out, restore). Nothing is deleted.
import { useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';

import { useStoreSession } from '@/features/subscription/store';
import { useTrialNotifications } from '@/features/subscription/trialNotifications';
import { useUserId } from '@/lib/auth/AuthProvider';
import { useSubscription } from '@/lib/queries';
import { useTheme } from '@/theme';

export default function BlockedLayout() {
  const { colors } = useTheme();
  const userId = useUserId();
  useStoreSession(userId, useQueryClient());
  // End-of-trial reminders, cancelled by any purchase (lot 11c)
  useTrialNotifications(useSubscription(userId).data);
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
