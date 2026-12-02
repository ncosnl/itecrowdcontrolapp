import React, { useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { AppProvider, useApp } from '@/context/AppContext';
import { IntroScreen } from '@/components/Intro';

function AppTree() {
  const { theme, colors, hydrated } = useApp();
  const [introDone, setIntroDone] = useState(false);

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
        <IntroScreen colors={colors} onFinish={() => setIntroDone(true)} />
      )}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Sora_600SemiBold: require('@expo-google-fonts/sora/600SemiBold/Sora_600SemiBold.ttf'),
    Sora_700Bold: require('@expo-google-fonts/sora/700Bold/Sora_700Bold.ttf'),
    InstrumentSans_400Regular: require('@expo-google-fonts/instrument-sans/400Regular/InstrumentSans_400Regular.ttf'),
    InstrumentSans_500Medium: require('@expo-google-fonts/instrument-sans/500Medium/InstrumentSans_500Medium.ttf'),
    InstrumentSans_600SemiBold: require('@expo-google-fonts/instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf'),
    RedHatMono_500Medium: require('@expo-google-fonts/red-hat-mono/500Medium/RedHatMono_500Medium.ttf'),
  });

  if (!fontsLoaded) return null;

  return (
    <AppProvider>
      <AppTree />
    </AppProvider>
  );
}
