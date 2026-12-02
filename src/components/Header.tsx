import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { MALL } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';
import { Icon, LiveTimeBadge, LogoMark, ThemeToggle } from '@/components/ui';

export function TopHeader() {
  const { colors, theme } = useApp();
  const headerBg = theme === 'dark' ? colors.surfaceContainerLow : colors.surfaceContainerLowest;

  return (
    <View style={{ backgroundColor: headerBg, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: headerBg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1 }}>
            <LogoMark size={38} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.displayBold, fontSize: 18, fontWeight: '700', color: colors.onSurface, letterSpacing: -0.4 }}>
                Crowd Control
              </Text>
              <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }} numberOfLines={1}>
                {MALL.name} • Live
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <LiveTimeBadge />
            <ThemeToggle />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

export function HeaderScreen({
  children,
  contentContainerStyle,
}: {
  children: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const { colors } = useApp();
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopHeader />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          { padding: space.lg, paddingBottom: 100, gap: space.lg },
          contentContainerStyle,
        ]}
        style={{ backgroundColor: colors.surface }}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function DetailHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const { colors, theme } = useApp();
  const router = useRouter();
  const headerBg = theme === 'dark' ? colors.surfaceContainerLow : colors.surfaceContainerLowest;

  return (
    <View style={{ backgroundColor: headerBg, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: headerBg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md }}>
          <Pressable onPress={() => router.back()} accessibilityLabel="Back to areas" hitSlop={8}>
            <Icon name="arrow-back" size={22} color={colors.onSurface} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.display, fontSize: 17, fontWeight: '600', color: colors.onSurface }} numberOfLines={1}>
              {title}
            </Text>
            <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
          <ThemeToggle />
        </View>
      </SafeAreaView>
    </View>
  );
}

export function CategoryStrip({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { colors } = useApp();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="button"
            style={{
              paddingHorizontal: space.md,
              paddingVertical: 7,
              borderRadius: radius.full,
              backgroundColor: active ? colors.primary : colors.surfaceContainerLow,
              borderWidth: 1,
              borderColor: active ? colors.primary : colors.outlineVariant,
            }}
          >
            <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: active ? colors.onPrimary : colors.onSurfaceVariant }}>
              {option}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
