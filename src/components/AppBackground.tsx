import React, { useId } from 'react';
import { Platform, View } from 'react-native';
import { Circle, Defs, RadialGradient, Stop, Svg } from 'react-native-svg';
import { useApp } from '@/context/AppContext';
import { BUSY_THRESHOLD, MODERATE_THRESHOLD } from '@/data/areas';

const FILL_STYLE = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  overflow: 'hidden' as const,
};

const MemoBackgroundMesh = React.memo(function MemoBackgroundMesh({
  surface,
  isDark,
  a,
  b,
  c,
  d,
}: {
  surface: string;
  isDark: boolean;
  a: string;
  b: string;
  c: string;
  d: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <View
      pointerEvents="none"
      collapsable={false}
      renderToHardwareTextureAndroid={Platform.OS === 'android'}
      style={[FILL_STYLE, { backgroundColor: surface }]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <Defs>
          <RadialGradient id={`auraA-${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={a} stopOpacity={isDark ? 0.48 : 0.42} />
            <Stop offset="55%" stopColor={a} stopOpacity={isDark ? 0.18 : 0.16} />
            <Stop offset="100%" stopColor={a} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`auraB-${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={b} stopOpacity={isDark ? 0.42 : 0.36} />
            <Stop offset="55%" stopColor={b} stopOpacity={isDark ? 0.15 : 0.13} />
            <Stop offset="100%" stopColor={b} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`auraC-${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={c} stopOpacity={isDark ? 0.46 : 0.38} />
            <Stop offset="58%" stopColor={c} stopOpacity={isDark ? 0.16 : 0.14} />
            <Stop offset="100%" stopColor={c} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`auraD-${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={d} stopOpacity={isDark ? 0.34 : 0.30} />
            <Stop offset="58%" stopColor={d} stopOpacity={isDark ? 0.12 : 0.10} />
            <Stop offset="100%" stopColor={d} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Circle cx={84} cy={10} r={58} fill={`url(#auraA-${uid})`} />
        <Circle cx={10} cy={36} r={56} fill={`url(#auraB-${uid})`} />
        <Circle cx={90} cy={66} r={50} fill={`url(#auraD-${uid})`} />
        <Circle cx={45} cy={96} r={60} fill={`url(#auraC-${uid})`} />
      </Svg>
    </View>
  );
});

/**
 * Full-bleed stationary Apple-style "Crowd Aura" ambient mesh backdrop.
 * Memoized and rasterized as a hardware GPU texture on Android so scrolling
 * or unrelated state updates never re-evaluate the 4 radial gradient shaders.
 */
export function AppBackground() {
  const { colors, theme, pulse } = useApp();
  const isDark = theme === 'dark';
  const cap = pulse.capacity;
  const mood =
    cap <= 0
      ? {
          a: isDark ? '#0F6F75' : '#4EC7BF',
          b: isDark ? '#1D447F' : '#7BAEE8',
          c: isDark ? '#0B6356' : '#57CEAE',
          d: isDark ? '#14586A' : '#7FD4CF',
        }
      : cap >= BUSY_THRESHOLD
        ? {
            a: isDark ? '#8C2F35' : '#F28B80',
            b: isDark ? '#80471B' : '#F4B475',
            c: isDark ? '#0C665A' : '#52C4B0',
            d: isDark ? '#662844' : '#E89AB4',
          }
        : cap >= MODERATE_THRESHOLD
          ? {
              a: isDark ? '#855A18' : '#F3C06E',
              b: isDark ? '#0E6B5E' : '#54C8B4',
              c: isDark ? '#126478' : '#73C3E0',
              d: isDark ? '#784122' : '#F0A77D',
            }
          : {
              a: isDark ? '#0D7563' : '#4BCBB0',
              b: isDark ? '#18637D' : '#6EC2E4',
              c: isDark ? '#0B5E4E' : '#6ED6A6',
              d: isDark ? '#146A63' : '#8ADAC8',
            };

  return (
    <MemoBackgroundMesh
      surface={colors.surface}
      isDark={isDark}
      a={mood.a}
      b={mood.b}
      c={mood.c}
      d={mood.d}
    />
  );
}
