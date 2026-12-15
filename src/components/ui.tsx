import React, { useEffect, useState } from 'react';
import {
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
import { Circle, Path, Svg } from 'react-native-svg';
import { useApp } from '@/context/AppContext';
import { font, radius, space } from '@/theme/colors';
import { formatManilaTime, Tone } from '@/data/areas';
import { GlassView, type BlurTargetRef } from '@/components/Glass';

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

export function LogoMark({ size = 30 }: { size?: number }) {
  const { colors, theme } = useApp();
  const bg = theme === 'dark' ? '#0C3D38' : colors.primary;
  return (
    <View
      style={[
        styles.logo,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.32),
          backgroundColor: bg,
        },
      ]}
    >
      <Svg width={size * 0.68} height={size * 0.68} viewBox="0 0 24 24" fill="none">
        <Path
          d="M5.5 16.5C7.3 14.3 9.5 13.2 12 13.2C14.5 13.2 16.7 14.3 18.5 16.5"
          stroke="#ACF847"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <Path
          d="M8.5 12.2C9.5 11.1 10.7 10.6 12 10.6C13.3 10.6 14.5 11.1 15.5 12.2"
          stroke="#FFFFFF"
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeOpacity={0.9}
        />
        <Circle cx={12} cy={7.2} r={2.2} fill="#FFFFFF" />
      </Svg>
    </View>
  );
}

export function LiveTimeBadge() {
  const { colors, isOpen } = useApp();
  const [time, setTime] = useState(() => formatManilaTime());
  useEffect(() => {
    const id = setInterval(() => setTime(formatManilaTime()), 20_000);
    return () => clearInterval(id);
  }, []);
  return (
    <View
      accessibilityLabel={`Manila time ${time}, mall ${isOpen ? 'open' : 'closed'}`}
      style={[
        styles.timeBadge,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      <View
        style={[
          styles.liveDot,
          { backgroundColor: isOpen ? colors.accentLime : colors.outline },
        ]}
      />
      <Text style={[styles.timeText, { color: colors.onSurfaceVariant }]}>{time}</Text>
    </View>
  );
}

export function ThemeToggle({
  onPress,
  onDark = false,
  blurTarget,
}: {
  onPress?: () => void;
  onDark?: boolean;
  blurTarget?: BlurTargetRef | null;
}) {
  const { colors, theme, toggleTheme } = useApp();
  return (
    <GlassView variant={onDark ? 'hero' : 'dock'} borderRadius={radius.full} blurTarget={blurTarget}>
      <Pressable
        onPress={onPress ?? toggleTheme}
        accessibilityRole="button"
        accessibilityLabel={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        hitSlop={4}
        style={({ pressed }) => [
          styles.iconButton,
          {
            opacity: pressed ? 0.65 : 1,
          },
        ]}
      >
        <Icon
          name={theme === 'dark' ? 'light-mode' : 'dark-mode'}
          size={19}
          color={onDark ? '#FFFFFF' : colors.onSurface}
        />
      </Pressable>
    </GlassView>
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
  return (
    <GlassView
      variant="surface"
      borderRadius={radius.lg}
      style={[padded && styles.cardPadded, style]}
    >
      {children}
    </GlassView>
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
  const { colors } = useApp();
  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor:
            tone === 'high' ? colors.surfaceContainerHigh : colors.surfaceContainerLow,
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
  trendDelta,
  small = false,
}: {
  tone: Tone;
  capacity?: number;
  status?: string;
  label?: string;
  trendDelta?: number;
  small?: boolean;
}) {
  const { colors } = useApp();
  const palette =
    tone === 'closed'
      ? { bg: colors.surfaceContainerHigh, fg: colors.onSurfaceVariant }
      : tone === 'error'
        ? { bg: colors.errorContainer, fg: colors.onErrorContainer }
        : tone === 'tertiary'
          ? { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer }
          : { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer };

  const icon: IconName =
    tone === 'closed'
      ? 'schedule'
      : tone === 'error'
        ? 'warning'
        : tone === 'tertiary'
          ? trendDelta != null && trendDelta < -3
            ? 'trending-down'
            : trendDelta != null && trendDelta > 3
              ? 'trending-up'
              : 'groups'
          : 'check-circle';

  const text = label ?? (capacity != null ? `${status ?? ''} • ${capacity}%` : status ?? '');
  return (
    <View style={[styles.badge, small && styles.badgeSmall, { backgroundColor: palette.bg }]}>
      <Icon name={icon} size={small ? 13 : 15} color={palette.fg} />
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
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  timeText: { fontFamily: font.mono, fontSize: 12, fontVariant: ['tabular-nums'] },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  cardPadded: { padding: space.lg },
  tile: {
    padding: space.md,
    borderRadius: radius.md,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  badgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontFamily: font.bodyBold, fontVariant: ['tabular-nums'] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pillText: { fontFamily: font.bodyBold, fontSize: 12 },
  pillRight: { fontFamily: font.mono, fontSize: 12, opacity: 0.9 },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  segment: { paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.full },
  segmentText: { fontFamily: font.bodyBold, fontSize: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.sm },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, flex: 1 },
  sectionTitle: { fontFamily: font.display, fontSize: 22, lineHeight: 28 },
  sectionSubtitle: { fontFamily: font.body, fontSize: 14, lineHeight: 20, marginTop: 2 },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 44,
    paddingVertical: 11,
    paddingHorizontal: space.xl,
    borderRadius: radius.full,
  },
  primaryButtonText: { fontFamily: font.bodyBold, fontSize: 14 },
  metricBoxInner: { gap: 2 },
  metricLabel: { fontFamily: font.bodyBold, fontSize: 12 },
  metricValue: { fontFamily: font.display, fontSize: 16, lineHeight: 22, fontVariant: ['tabular-nums'] },
  metricValueLarge: { fontFamily: font.displayBold, fontSize: 32, lineHeight: 38, fontVariant: ['tabular-nums'] },
  metricNote: { fontFamily: font.body, fontSize: 12 },
  safeArea: { flex: 1 },
});
