import React from 'react';
import { Tabs } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '@/context/AppContext';
import { font } from '@/theme/colors';

const TABS = [
  { name: 'index', label: 'Live', icon: 'bar-chart' },
  { name: 'areas', label: 'Areas', icon: 'analytics' },
  { name: 'floor-map', label: 'Floor Map', icon: 'map' },
  { name: 'predictions', label: 'Predictions', icon: 'trending-up' },
  { name: 'assistant', label: 'Crowd AI', icon: 'auto-awesome' },
] as const;

export default function TabLayout() {
  const { colors, theme } = useApp();

  return (
    <Tabs
      id="main-tabs"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: theme === 'dark' ? colors.surfaceContainerLow : colors.surfaceContainerLowest,
          borderTopColor: colors.outlineVariant,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 4,
          paddingTop: 4,
          elevation: 0,
        },
        tabBarLabelStyle: { fontFamily: font.bodyBold, fontSize: 11, letterSpacing: 0.2 },
        tabBarItemStyle: { paddingVertical: 2 },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ color, focused }) => (
              <MaterialIcons
                name={tab.icon}
                size={21}
                color={String(color)}
                style={{ opacity: focused ? 1 : 0.85 }}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
