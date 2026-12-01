import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import { useEffect } from 'react';

import { useStoreSession } from '@/features/subscription/store';
import { useTrialNotifications } from '@/features/subscription/trialNotifications';
import { useUserId } from '@/lib/auth/AuthProvider';
import { useSubscription } from '@/lib/queries';
import { useTheme } from '@/theme';

// Tapping a reminder opens its screen (evening reminder -> check-in)
function useReminderNavigation() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) router.push(url as '/checkin');
  }, [response]);
}

export default function AppLayout() {
  const { colors } = useTheme();
  useReminderNavigation();
  // Store user = Supabase user; daily server sync (lot 11b)
  const userId = useUserId();
  useStoreSession(userId, useQueryClient());
  // End-of-trial reminders, cancelled by any purchase (lot 11c)
  useTrialNotifications(useSubscription(userId).data);
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="exercise/[id]" />
      <Stack.Screen name="principle/[id]" />
      <Stack.Screen name="habit/[id]" />
      <Stack.Screen name="review/[id]" />
      <Stack.Screen name="settings/goal" />
      <Stack.Screen name="settings/habits" />
      <Stack.Screen name="settings/program" />
      <Stack.Screen name="settings/how-it-works" />
      <Stack.Screen name="settings/feedback" />
      <Stack.Screen name="plans" />
      <Stack.Screen name="premium" />
      <Stack.Screen name="habit-choice" />
      <Stack.Screen name="admin" />
      <Stack.Screen name="coach/[id]" />
      <Stack.Screen name="checkin" options={{ presentation: 'modal' }} />
      <Stack.Screen name="reminders" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
