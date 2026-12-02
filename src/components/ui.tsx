import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '@/context/AppContext';
import { font, radius, space } from '@/theme/colors';
import { formatManilaTime, Tone } from '@/data/areas';

export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export function Icon({
  name,
  size = 20,
  color,
  style,
}: {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useApp();
  return (
    <MaterialIcons
      name={name}
      size={size}
      color={color ?? colors.onSurface}
      style={style}
    />
  );
}

export function LogoMark({ size = 36 }: { size?: number }) {
  const { colors } = useApp();
  return (
    <View
      style={[
        styles.logo,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary },
      ]}
    >
      <Icon name="radar" size={size * 0.55} color={colors.onPrimary} />
    </View>
  );
}

export function LiveTimeBadge() {
  const { colors } = useApp();
  const [time, setTime] = useState(() => formatManilaTime());
  useEffect(() => {
    const id = setInterval(() => setTime(formatManilaTime()), 20_000);
    return () => clearInterval(id);
  }, []);
  return (
    <View
      style={[
        styles.timeBadge,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      <View style={[styles.liveDot, { backgroundColor: colors.secondary }]} />
      <Text style={[styles.timeText, { color: colors.onSurfaceVariant }]}>{time}</Text>
    </View>
  );
}

export function ThemeToggle({ onPress }: { onPress?: () => void }) {
  const { colors, theme, toggleTheme } = useApp();
  return (
    <Pressable
      onPress={onPress ?? toggleTheme}
      accessibilityLabel={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      style={({ pressed }) => [
        styles.iconButton,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <Icon
        name={theme === 'dark' ? 'light-mode' : 'dark-mode'}
        size={20}
        color={colors.primary}
      />
    </Pressable>
  );
}

export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const { colors, theme } = useApp();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor:
            theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest,
          borderColor: colors.outlineVariant,
          ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOpacity: theme === 'dark' ? 0 : 0.06,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
            },
            android: { elevation: theme === 'dark' ? 0 : 2 },
            web: {
              boxShadow: theme === 'dark' ? 'none' : '0 2px 8px rgba(0,0,0,0.05)',
            },
          }),
        },
        padded && styles.cardPadded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Tile({
  children,
  style,
  tone,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'low' | 'high';
}) {
  const { colors, theme } = useApp();
  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor:
            tone === 'high'
              ? colors.surfaceContainerHigh
              : theme === 'dark'
                ? colors.surfaceContainerLow
                : colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function StatusBadge({
  tone,
  capacity,
  status,
  label,
  small = false,
}: {
  tone: Tone;
  capacity?: number;
  status?: string;
  label?: string;
  small?: boolean;
}) {
  const { colors } = useApp();
  const palette =
    tone === 'error'
      ? { bg: colors.errorContainer, fg: colors.onErrorContainer }
      : tone === 'tertiary'
        ? { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer }
        : { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer };
  const icon: IconName = tone === 'error' ? 'warning' : tone === 'tertiary' ? 'trending-up' : 'check-circle';
  const text = label ?? (capacity != null ? `${status ?? ''} • ${capacity}%` : status ?? '');
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Icon name={icon} size={small ? 14 : 16} color={palette.fg} />
      <Text style={[styles.badgeText, { color: palette.fg, fontSize: small ? 11 : 12 }]}>
        {text}
      </Text>
    </View>
  );
}

export function Pill({
  label,
  active = false,
  onPress,
  right,
  accessibilityLabel,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  right?: string;
  accessibilityLabel?: string;
}) {
  const { colors } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: active ? colors.primary : colors.surfaceContainerLow,
          borderColor: active ? colors.primary : colors.outlineVariant,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text style={[styles.pillText, { color: active ? colors.onPrimary : colors.onSurfaceVariant }]}>
        {label}
      </Text>
      {right ? (
        <Text
          style={[
            styles.pillRight,
            { color: active ? colors.onPrimary : colors.onSurfaceVariant },
          ]}
        >
          {right}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useApp();
  return (
    <View
      style={[
        styles.segmented,
        { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant },
      ]}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            style={[
              styles.segment,
              { backgroundColor: active ? colors.primary : 'transparent' },
            ]}
          >
            <Text
              style={[styles.segmentText, { color: active ? colors.onPrimary : colors.onSurfaceVariant }]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionHeader({
  icon,
  title,
  subtitle,
  right,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const { colors } = useApp();
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderLeft}>
        {icon ? <Icon name={icon} size={22} color={colors.primary} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.sectionSubtitle, { color: colors.onSurfaceVariant }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right}
    </View>
  );
}

export function PrimaryButton({
  label,
  icon = 'arrow-forward',
  onPress,
  iconLeft,
}: {
  label: string;
  icon?: IconName | null;
  onPress?: () => void;
  iconLeft?: IconName;
}) {
  const { colors } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.primaryButton,
        { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      {iconLeft ? <Icon name={iconLeft} size={18} color={colors.onPrimary} /> : null}
      <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>{label}</Text>
      {icon ? <Icon name={icon} size={18} color={colors.onPrimary} /> : null}
    </Pressable>
  );
}

export function MetricBox({
  label,
  value,
  note,
  valueColor,
  large = false,
}: {
  label: string;
  value: string;
  note?: string;
  valueColor?: string;
  large?: boolean;
}) {
  const { colors } = useApp();
  return (
    <View style={styles.metricBoxInner}>
      <Text style={[styles.metricLabel, { color: colors.onSurfaceVariant }]}>{label}</Text>
      <Text
        style={[
          large ? styles.metricValueLarge : styles.metricValue,
          { color: valueColor ?? colors.onSurface },
        ]}
      >
        {value}
      </Text>
      {note ? (
        <Text style={[styles.metricNote, { color: colors.onSurfaceVariant }]}>{note}</Text>
      ) : null}
    </View>
  );
}

export function ScreenScroll({
  children,
  contentContainerStyle,
  edges = ['top'],
}: {
  children: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}) {
  const { colors } = useApp();
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.surface }]} edges={edges}>
      <ScrollView
        style={{ backgroundColor: colors.surface }}
        contentContainerStyle={[{ padding: space.lg, paddingBottom: 100 }, contentContainerStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useApp();
  return <View style={[{ height: 1, backgroundColor: colors.outlineVariant }, style]} />;
}

const styles = StyleSheet.create({
  logo: { alignItems: 'center', justifyContent: 'center' },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  timeText: { fontFamily: font.mono, fontSize: 11 },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  cardPadded: { padding: space.lg },
  tile: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  badgeText: { fontFamily: font.body, fontWeight: '600' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pillText: { fontFamily: font.body, fontSize: 12, fontWeight: '600' },
  pillRight: { fontFamily: font.mono, fontSize: 12, opacity: 0.9 },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  segment: { paddingHorizontal: space.md, paddingVertical: 5, borderRadius: radius.full },
  segmentText: { fontFamily: font.body, fontSize: 12, fontWeight: '600' },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.sm },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, flex: 1 },
  sectionTitle: { fontFamily: font.display, fontSize: 22, fontWeight: '600', lineHeight: 28 },
  sectionSubtitle: { fontFamily: font.body, fontSize: 14, lineHeight: 20, marginTop: 2 },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: 11,
    paddingHorizontal: space.xl,
    borderRadius: radius.full,
  },
  primaryButtonText: { fontFamily: font.body, fontSize: 14, fontWeight: '600' },
  metricBoxInner: { gap: 2 },
  metricLabel: { fontFamily: font.body, fontSize: 12, fontWeight: '600' },
  metricValue: { fontFamily: font.display, fontSize: 16, fontWeight: '600', lineHeight: 22 },
  metricValueLarge: { fontFamily: font.display, fontSize: 30, fontWeight: '700', lineHeight: 36 },
  metricNote: { fontFamily: font.body, fontSize: 12 },
  safeArea: { flex: 1 },
});
