// app/_layout.tsx — root layout: DB init, fonts, theme, splash, notifications,
// and the global block-alarm watcher that can fire from any screen.
import React, { useEffect, useState } from 'react';
import { Stack, router, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { AppState } from 'react-native';
import {
  useFonts,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
} from '@expo-google-fonts/bricolage-grotesque';
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from '@expo-google-fonts/instrument-sans';
import { SplineSansMono_500Medium } from '@expo-google-fonts/spline-sans-mono';

import { ThemeProvider } from '../src/theme/ThemeContext';
import { getDb } from '../src/db/database';
import { ensurePermissions } from '../src/services/notifications';
import { getDueBlock } from '../src/hooks/useDayPlan';
import { sessionRepo } from '../src/db/repositories/sessionRepo';
import { settingsRepo } from '../src/db/repositories/settingsRepo';
import { LoadingView, ErrorView } from '../src/components/Primitives';

SplashScreen.preventAutoHideAsync().catch(() => {});

function useDatabase(): { ready: boolean; error: string | null } {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    try {
      getDb(); // opens, migrates, seeds
      setReady(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Database failed to initialize');
    }
  }, []);
  return { ready, error };
}

/** Watches the virtual/real clock; when a block's alarm time arrives and
 *  nothing is running, routes to the full-screen alarm. */
function useAlarmWatcher() {
  const pathname = usePathname();
  useEffect(() => {
    const check = () => {
      const onWatchableScreen = ['/', '/agenda', '/progress'].includes(pathname);
      if (!onWatchableScreen) return;
      if (sessionRepo.get() || settingsRepo.getBlockRun()) return; // something running
      const due = getDueBlock();
      if (due) router.push({ pathname: '/session/alarm', params: { id: due.id } });
    };
    const interval = setInterval(check, 5000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    check();
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [pathname]);
}

export default function RootLayout() {
  const { ready, error } = useDatabase();
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    SplineSansMono_500Medium,
  });

  useEffect(() => {
    ensurePermissions();
  }, []);

  useEffect(() => {
    if (ready && fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsLoaded]);

  useAlarmWatcher();

  if (error) {
    // DB init is fatal — surface it explicitly rather than spinning forever.
    return (
      <SafeAreaProvider>
        <ThemeProvider>
          <ErrorView message={error} />
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  if (!ready || !fontsLoaded) {
    return (
      <SafeAreaProvider>
        <ThemeProvider>
          <LoadingView />
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="agenda" options={{ animation: 'fade' }} />
          <Stack.Screen name="builder" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="session/active" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="session/block" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="session/alarm" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="session/complete" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="session/day-complete" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
