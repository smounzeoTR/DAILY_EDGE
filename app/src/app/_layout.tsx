import '@/i18n';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SplashView } from '@/components/SplashView';
import { PERSIST_MAX_AGE, queryPersister, shouldPersistQuery } from '@/features/offline/persist';
import { setAnalyticsConsent } from '@/lib/analytics';
import { AuthProvider, useAuth } from '@/lib/auth/AuthProvider';
import { initMonitoring } from '@/lib/monitoring';
import { queryClient, useProfile, useSubscription } from '@/lib/queries';
import { fontAssets, ThemeProvider, useTheme } from '@/theme';

initMonitoring();
void SplashScreen.preventAutoHideAsync();

// Guarded screens fall back to the index route, which redirects
export const unstable_settings = { anchor: 'index' };

// Routing: signed out -> (public); deletion requested -> (deletion);
// signed in, not onboarded -> (onboarding); trial over without a subscription -> (blocked);
// else -> (app)
function RootNavigator() {
  const { scheme, colors } = useTheme();
  const { session, initializing } = useAuth();
  const profile = useProfile(session?.user.id);
  const onboardedNow = Boolean(profile.data?.onboarded_at) && !profile.data?.deletion_requested_at;
  // Offline or unknown: never blocked (the server refuses writes anyway)
  const subscription = useSubscription(session?.user.id ?? '', session !== null && onboardedNow);
  // Audience measurement follows the profile consent (off when signed out)
  const analyticsOn = session !== null && profile.data?.consent_analytics === true;
  useEffect(() => setAnalyticsConsent(analyticsOn), [analyticsOn]);

  const loading =
    initializing ||
    (session !== null && profile.isPending) ||
    (session !== null && onboardedNow && subscription.isPending && !subscription.isError);
  if (loading) return <SplashView />;
  if (session && profile.isError) return <SplashView onRetry={() => void profile.refetch()} />;

  const signedIn = session !== null;
  const deleting = Boolean(profile.data?.deletion_requested_at);
  const onboarded = Boolean(profile.data?.onboarded_at);
  const blocked = onboarded && subscription.data?.entitlement === 'none';

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(public)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && deleting}>
          <Stack.Screen name="(deletion)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !deleting && !onboarded}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !deleting && blocked}>
          <Stack.Screen name="(blocked)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !deleting && onboarded && !blocked}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    // Today's data kept (encrypted) between launches: usable offline
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: PERSIST_MAX_AGE,
        dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
      }}
    >
      <ThemeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </PersistQueryClientProvider>
  );
}
