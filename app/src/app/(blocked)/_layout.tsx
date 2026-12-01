// Trial over without a subscription: the subscription screen, with what stays accessible
// (notebook reading, export, deletion, consents, sign-out, restore). Nothing is deleted.
import { useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';

import { useStoreSession } from '@/features/subscription/store';
import { useUserId } from '@/lib/auth/AuthProvider';
import { useTheme } from '@/theme';

export default function BlockedLayout() {
  const { colors } = useTheme();
  useStoreSession(useUserId(), useQueryClient());
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
