import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { AppProvider, useApp } from '@/context/AppContext';
import { AREAS } from '@/data/areas';
import { IntroScreen } from '@/components/Intro';

function isAllowedNotificationRoute(route: unknown): route is string {
  return (
    typeof route === 'string' &&
    (route === '/(tabs)/planner' || AREAS.some((a) => route === `/area/${a.id}`))
  );
}

function AppTree() {
  const { theme, colors, hydrated, promptPushOnFirstInstall } = useApp();
  const router = useRouter();
  const [introDone, setIntroDone] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const handledNotifIdRef = useRef<string | null>(null);

  const handleIntroFinish = useCallback(() => setIntroDone(true), []);

  // Prompt to enable native push notifications once when first installed on a phone
  useEffect(() => {
    if (hydrated && introDone) {
      promptPushOnFirstInstall();
    }
  }, [hydrated, introDone, promptPushOnFirstInstall]);

  // Keep browser document background synced to theme surface so zero white canvas ever bleeds through
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = colors.surface;
      document.body.style.backgroundColor = colors.surface;
    }
  }, [colors.surface]);

  // Deep-link to area detail or planner when user taps a push notification on a phone
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    const handleResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handledNotifIdRef.current === id) return;
      const route = response.notification.request.content.data?.route;
      if (isAllowedNotificationRoute(route)) {
        handledNotifIdRef.current = id;
        setIntroDone(true);
        setPendingRoute(route);
      }
    };
    Notifications.getLastNotificationResponseAsync()
      .then((res) => {
        if (mounted) handleResponse(res);
      })
      .catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (!hydrated || !introDone || !pendingRoute) return;
    const timer = setTimeout(() => {
      router.push(pendingRoute as any);
      setPendingRoute(null);
    }, 120);
    return () => clearTimeout(timer);
  }, [hydrated, introDone, pendingRoute, router]);

  if (!hydrated) return null;

  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      {introDone ? (
        <Stack
          id="root-stack"
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.surface },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="area/[id]"
            options={{ animation: 'slide_from_right', gestureEnabled: true }}
          />
        </Stack>
      ) : (
        <IntroScreen colors={colors} onFinish={handleIntroFinish} />
      )}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Sora_600SemiBold: require('@expo-google-fonts/sora/600SemiBold/Sora_600SemiBold.ttf'),
    Sora_700Bold: require('@expo-google-fonts/sora/700Bold/Sora_700Bold.ttf'),
    InstrumentSans_400Regular: require('@expo-google-fonts/instrument-sans/400Regular/InstrumentSans_400Regular.ttf'),
    InstrumentSans_500Medium: require('@expo-google-fonts/instrument-sans/500Medium/InstrumentSans_500Medium.ttf'),
    InstrumentSans_600SemiBold: require('@expo-google-fonts/instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf'),
    RedHatMono_500Medium: require('@expo-google-fonts/red-hat-mono/500Medium/RedHatMono_500Medium.ttf'),
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <AppProvider>
      <AppTree />
    </AppProvider>
  );
}
