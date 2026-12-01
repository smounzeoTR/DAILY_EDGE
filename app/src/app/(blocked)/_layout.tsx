// Trial over without a subscription: the subscription screen, with what stays accessible
// (notebook reading, export, deletion, consents, sign-out, restore). Nothing is deleted.
import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

export default function BlockedLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
