import React, { useEffect, useId, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Defs, LinearGradient, RadialGradient, Rect, Stop, Svg } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { formatManilaTime, MALL } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';
import { Icon, LogoMark, ThemeToggle } from '@/components/ui';
import { GlassView, TabSlideView } from '@/components/Glass';

export const MAX_CONTENT_WIDTH = 720;

/** Clean silk-emerald SVG backdrop for floating rounded Hero cards (no top canopy slab). */
export const HeroBackdrop = React.memo(function HeroBackdrop() {
  const { theme } = useApp();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const isDark = theme === 'dark';

  return (
    <View
      pointerEvents="none"
      renderToHardwareTextureAndroid={Platform.OS === 'android'}
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        overflow: 'hidden',
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <Defs>
          <LinearGradient id={`heroBase-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={isDark ? '#0A3531' : '#005A53'} />
            <Stop offset="55%" stopColor={isDark ? '#0D433D' : '#00685F'} />
            <Stop offset="100%" stopColor={isDark ? '#082926' : '#004A44'} />
          </LinearGradient>
          <RadialGradient id={`heroGlow-${uid}`} cx="88%" cy="14%" r="60%">
            <Stop offset="0%" stopColor="#ACF847" stopOpacity={isDark ? 0.16 : 0.18} />
            <Stop offset="60%" stopColor="#34D399" stopOpacity={isDark ? 0.05 : 0.07} />
            <Stop offset="100%" stopColor="#005A53" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`heroGlow2-${uid}`} cx="10%" cy="95%" r="55%">
            <Stop offset="0%" stopColor="#2DD4BF" stopOpacity={isDark ? 0.14 : 0.12} />
            <Stop offset="100%" stopColor="#005A53" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={100} fill={`url(#heroBase-${uid})`} />
        <Rect x={0} y={0} width={100} height={100} fill={`url(#heroGlow-${uid})`} />
        <Rect x={0} y={0} width={100} height={100} fill={`url(#heroGlow2-${uid})`} />
      </Svg>
    </View>
  );
});

export const CanopyBackdrop = HeroBackdrop;

/** Sleek self-contained floating rounded emerald Hero card. */
export function HeroSurface({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useApp();
  const isDark = theme === 'dark';
  return (
    <View
      style={[
        {
          borderRadius: 24,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.24)',
          ...Platform.select({
            ios: {
              shadowColor: '#00322D',
              shadowOpacity: isDark ? 0.34 : 0.16,
              shadowRadius: 22,
              shadowOffset: { width: 0, height: 10 },
            },
            android: {
              boxShadow: isDark
                ? '0 14px 34px rgba(0, 0, 0, 0.38)'
                : '0 14px 32px rgba(0, 52, 46, 0.16)',
            } as any,
            web: {
              boxShadow: isDark
                ? '0 14px 34px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.16)'
                : '0 14px 32px rgba(0, 52, 46, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
            } as any,
          }),
        },
        style,
      ]}
    >
      <HeroBackdrop />
      <View style={{ padding: space.lg + 2 }}>{children}</View>
    </View>
  );
}

/**
 * Centered Floating Apple Frosted Bar Capsule Header:
 * - Title sits inside a floating pill capsule dead-centered relative to the app width
 * - Optional side frosted orbs sit cleanly on the left/right edges without throwing off symmetry
 * - Mirrors the floating bottom navigation capsule for cohesive top/bottom balance
 */
export function FloatingCapsuleHeader({
  title,
  subtitle,
  showBrand = false,
  left,
  right,
  hidePreviewPill = false,
  sideClearance,
}: {
  title: string;
  subtitle?: string;
  showBrand?: boolean;
  left?: React.ReactNode;
  right?: React.ReactNode;
  hidePreviewPill?: boolean;
  sideClearance?: number;
}) {
  const { colors, isOpen, previewHour, setPreviewHour } = useApp();
  const insets = useSafeAreaInsets();
  const [clock, setClock] = useState(() => formatManilaTime());

  useEffect(() => {
    if (!showBrand) return;
    const id = setInterval(() => setClock(formatManilaTime()), 20_000);
    return () => clearInterval(id);
  }, [showBrand]);

  const previewLabel =
    previewHour != null
      ? `${previewHour % 12 || 12} ${previewHour >= 12 ? 'PM' : 'AM'}`
      : null;

  const autoLeft =
    !left && !hidePreviewPill && previewLabel ? (
      <GlassView variant="dock" borderRadius={radius.full}>
        <Pressable
          onPress={() => setPreviewHour(null)}
          accessibilityRole="button"
          accessibilityLabel={`Reset preview time from ${previewLabel} back to now`}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            height: 38,
            paddingHorizontal: 10,
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.tertiary }}>
            {previewLabel} ×
          </Text>
        </Pressable>
      </GlassView>
    ) : null;

  const resolvedLeft = left ?? autoLeft;

  const resolvedSubtitle =
    subtitle ??
    (showBrand
      ? previewLabel
        ? `Previewing ${previewLabel}`
        : `${isOpen ? 'Open' : 'Closed'} · ${clock}`
      : undefined);

  const statusDotColor =
    previewHour != null ? colors.tertiary : isOpen ? colors.accentLime : colors.outline;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: Math.max(insets.top, 8) + 6,
        left: space.md,
        right: space.md,
        zIndex: 40,
        alignItems: 'center',
      }}
    >
      {/* Centered Floating Apple Cluster: [Optional Left Orb] + [Title Capsule] + [Companion & Theme Orbs right by its side] */}
      <View
        pointerEvents="box-none"
        style={{
          maxWidth: MAX_CONTENT_WIDTH,
          width: '100%',
          minHeight: 46,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        {resolvedLeft ? (
          <View style={{ flexShrink: 0 }}>{resolvedLeft}</View>
        ) : null}

        <GlassView
          variant="dock"
          borderRadius={radius.full}
          style={{ flexShrink: 1 }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              minHeight: 44,
              paddingLeft: showBrand ? 10 : 16,
              paddingRight: 16,
              paddingVertical: 5,
            }}
          >
            {showBrand ? <LogoMark size={24} /> : null}
            <View style={{ alignItems: showBrand ? 'flex-start' : 'center', flexShrink: 1 }}>
              <Text
                style={{
                  fontFamily: font.displayBold,
                  fontSize: 14.5,
                  color: colors.onSurface,
                  letterSpacing: -0.35,
                  lineHeight: 18,
                }}
                numberOfLines={1}
              >
                {title}
              </Text>
              {resolvedSubtitle ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 }}>
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: statusDotColor,
                    }}
                  />
                  <Text
                    style={{
                      fontFamily: font.bodyMedium,
                      fontSize: 10.5,
                      color: colors.onSurfaceVariant,
                      fontVariant: ['tabular-nums'],
                      lineHeight: 13,
                    }}
                    numberOfLines={1}
                  >
                    {resolvedSubtitle}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </GlassView>

        <View
          pointerEvents="box-none"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}
        >
          {right}
          <ThemeToggle />
        </View>
      </View>
    </View>
  );
}

/**
 * Primary scrolling screen shell with the centered Floating Bar Capsule Header
 * and optional self-contained rounded `HeroSurface` below it (no top canopy slab).
 */
export function CanopyScreen({
  title,
  eyebrow,
  showBrand = false,
  canopyLeft,
  canopyRight,
  canopyContent,
  collapsedBadge,
  sideClearance,
  slide = true,
  bottomPadding = 120,
  children,
  contentContainerStyle,
}: {
  title: string;
  eyebrow?: string;
  showBrand?: boolean;
  canopyLeft?: React.ReactNode;
  canopyRight?: React.ReactNode;
  canopyContent?: React.ReactNode;
  stickyLeft?: React.ReactNode;
  collapsedBadge?: string;
  sideClearance?: number;
  overlap?: boolean;
  slide?: boolean;
  bottomPadding?: number;
  children: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const topClearance = Math.max(insets.top, 8) + 64;

  const body = (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: topClearance,
          paddingBottom: bottomPadding,
        }}
        style={{ backgroundColor: 'transparent' }}
      >
        <View
          style={[
            {
              paddingHorizontal: space.lg,
              gap: space.lg,
              maxWidth: MAX_CONTENT_WIDTH,
              width: '100%',
              alignSelf: 'center',
            },
            contentContainerStyle,
          ]}
        >
          {canopyContent ? <HeroSurface>{canopyContent}</HeroSurface> : null}
          {children}
        </View>
      </ScrollView>

      <FloatingCapsuleHeader
        title={title}
        subtitle={collapsedBadge ?? eyebrow}
        showBrand={showBrand}
        left={canopyLeft}
        right={canopyRight}
        sideClearance={sideClearance}
      />
    </View>
  );

  return slide ? <TabSlideView>{body}</TabSlideView> : body;
}

export const CapsuleScreen = CanopyScreen;

/** Compact floating capsule header helper for non-scrolling screens. */
export function TopHeader({
  title,
  subtitle,
  right,
  showBrand = false,
}: {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  showBrand?: boolean;
  compact?: boolean;
}) {
  return (
    <FloatingCapsuleHeader
      title={title ?? MALL.name}
      subtitle={subtitle}
      showBrand={showBrand}
      right={right}
    />
  );
}

export function HeaderScreen({
  children,
  contentContainerStyle,
  title,
  subtitle,
  right,
  showBrand = false,
  slide = true,
}: {
  children: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  showBrand?: boolean;
  slide?: boolean;
}) {
  return (
    <CanopyScreen
      title={title ?? MALL.name}
      eyebrow={subtitle}
      showBrand={showBrand}
      canopyRight={right}
      slide={slide}
      contentContainerStyle={contentContainerStyle}
    >
      {children}
    </CanopyScreen>
  );
}

export function DetailHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const { colors } = useApp();
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <FloatingCapsuleHeader
      title={title}
      subtitle={subtitle}
      left={
        <GlassView variant="dock" borderRadius={radius.full}>
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => ({
              width: 38,
              height: 38,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Icon name="arrow-back" size={19} color={colors.onSurface} />
          </Pressable>
        </GlassView>
      }
    />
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
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: space.sm, paddingRight: space.xl }}
    >
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => ({
              minHeight: 38,
              justifyContent: 'center',
              paddingHorizontal: space.md,
              paddingVertical: 8,
              borderRadius: radius.full,
              backgroundColor: active ? colors.primary : colors.surfaceContainerLow,
              borderWidth: 1,
              borderColor: active ? colors.primary : colors.outlineVariant,
              opacity: pressed ? 0.8 : 1,
            })}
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
