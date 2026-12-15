import React, { useId, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Polygon,
  Polyline,
  Rect,
  Stop,
  Svg,
  Text as SvgText,
} from 'react-native-svg';
import { useApp } from '@/context/AppContext';
import { Area, BUSY_THRESHOLD, HOURS, MODERATE_THRESHOLD, quietestOf } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';
import { Icon } from '@/components/ui';
import { GlassView } from '@/components/Glass';

export interface PredictionSource {
  name: string;
  capacity: number;
  hourlyToday: number[];
  hourlyWeekend: number[];
  quietWindow?: string;
  nextQuietWindow?: string;
}

export const PredictionCard = React.memo(function PredictionCard({
  source,
  timeframe,
  onTimeframeChange,
  onOpenArea,
  embedded = false,
}: {
  source: PredictionSource;
  timeframe: 'today' | 'weekend';
  onTimeframeChange?: (value: 'today' | 'weekend') => void;
  showAreas?: boolean;
  onOpenArea?: (area: Area) => void;
  embedded?: boolean;
}) {
  const { theme, areas, currentHourIdx } = useApp();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [chartWidth, setChartWidth] = useState(310);

  const series = timeframe === 'today' ? source.hourlyToday : source.hourlyWeekend;
  const isClosedNow = timeframe === 'today' && currentHourIdx < 0;
  const start = isClosedNow
    ? 0
    : Math.min(Math.max(0, currentHourIdx), series.length - 3);
  const baseline = series[start];

  const forecast = [0, 1, 2].map((offset) => {
    const idx = start + offset;
    const isNowSlot = timeframe === 'today' && !isClosedNow && offset === 0;
    return {
      idx,
      hour: isNowSlot ? `Now · ${HOURS[idx]}` : HOURS[idx],
      rawHour: HOURS[idx],
      pct: series[idx],
      delta: series[idx] - baseline,
    };
  });

  const calm = quietestOf(areas);
  const rising = forecast[2].delta >= 3;
  const easing = forecast[2].delta <= -3;

  const statusTag = isClosedNow
    ? 'Opens 10 AM'
    : source.capacity >= BUSY_THRESHOLD
      ? 'High Traffic'
      : rising
        ? 'Building Up'
        : easing
          ? 'Crowds Easing'
          : 'Steady Flow';

  const statusColor = isClosedNow
    ? '#B8D4D0'
    : source.capacity >= BUSY_THRESHOLD
      ? '#FF8A80'
      : rising
        ? '#F6B46A'
        : '#ACF847';

  const summaryLine = isClosedNow
    ? `Tomorrow opens calm at ${forecast[0].rawHour} (${forecast[0].pct}%).`
    : rising
      ? `Rising +${forecast[2].delta} pts by ${forecast[2].rawHour} · ${calm.name} is calmest (${calm.capacity}%).`
      : easing
        ? `Easing ${forecast[2].delta} pts by ${forecast[2].rawHour} · ${calm.name} is quietest (${calm.capacity}%).`
        : `Holding steady over the next 2 hours · ${calm.name} is calmest (${calm.capacity}%).`;

  const bestLabel =
    timeframe === 'today'
      ? source.nextQuietWindow ?? source.quietWindow ?? '10 AM–12 PM'
      : source.quietWindow ?? '10 AM–12 PM';

  // Full-day smooth curve geometry inside the emerald hero
  const svgH = 112;
  const padL = 10;
  const padR = 10;
  const padT = 16;
  const padB = 22;
  const plotW = Math.max(200, chartWidth - padL - padR);
  const plotH = svgH - padT - padB;
  const stepX = plotW / Math.max(1, series.length - 1);

  const pts = series.map((val, i) => ({
    x: padL + i * stepX,
    y: padT + plotH - (Math.min(80, Math.max(5, val)) / 80) * plotH,
    val,
  }));
  const lineStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const fillStr = `${padL},${padT + plotH} ${lineStr} ${padL + plotW},${padT + plotH}`;
  const bandX1 = pts[start]?.x ?? padL;
  const bandX2 = pts[Math.min(series.length - 1, start + 2)]?.x ?? padL + plotW;
  const heroBg = theme === 'dark' ? '#0A3B37' : '#005C55';

  return (
    <View
      style={
        embedded
          ? { gap: space.md }
          : {
              borderRadius: radius.xl,
              padding: space.lg,
              backgroundColor: heroBg,
              overflow: 'hidden',
              gap: space.md,
              borderWidth: 1,
              borderColor:
                theme === 'dark' ? 'rgba(128, 213, 203, 0.22)' : 'rgba(0, 92, 85, 0.15)',
            }
      }
    >
      {/* Top row: Frosted Verdict pill + Today/Weekend toggle */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm }}>
        <GlassView variant="hero" borderRadius={radius.full}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: statusColor }} />
            <Text style={{ fontFamily: font.bodyBold, fontSize: 11.5, color: '#FFFFFF' }}>
              {statusTag}
            </Text>
          </View>
        </GlassView>

        {onTimeframeChange ? (
          <GlassView variant="heroPill" borderRadius={radius.full}>
            <View style={{ flexDirection: 'row', padding: 3 }}>
              {(['today', 'weekend'] as const).map((opt) => {
                const active = timeframe === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => onTimeframeChange(opt)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                      borderRadius: radius.full,
                      backgroundColor: active ? '#FFFFFF' : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: font.bodyBold,
                        fontSize: 12,
                        color: active ? '#004A44' : 'rgba(255,255,255,0.84)',
                      }}
                    >
                      {opt === 'today' ? 'Today' : 'Weekend'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </GlassView>
        ) : null}
      </View>

      {/* Main Best Window Headline */}
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: font.bodyMedium, fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
          {timeframe === 'today' ? 'Best next window' : 'Quietest weekend window'}
        </Text>
        <Text
          style={{
            fontFamily: font.displayBold,
            fontSize: 26,
            lineHeight: 31,
            color: '#ACF847',
            letterSpacing: -0.4,
          }}
        >
          {bestLabel}
        </Text>
        <Text style={{ fontFamily: font.body, fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.88)' }}>
          {summaryLine}
        </Text>
      </View>

      {/* Full-Day Forecast Curve with Highlighted 3-Hour Band */}
      <View
        onLayout={(e) => setChartWidth(Math.max(220, e.nativeEvent.layout.width))}
        style={{
          borderRadius: radius.md,
          backgroundColor: 'rgba(0,0,0,0.18)',
          paddingTop: 6,
          paddingBottom: 2,
          overflow: 'hidden',
        }}
      >
        <Svg width={chartWidth} height={svgH} viewBox={`0 0 ${chartWidth} ${svgH}`}>
          <Defs>
            <LinearGradient id={`fcArea-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ACF847" stopOpacity="0.34" />
              <Stop offset="1" stopColor="#ACF847" stopOpacity="0.02" />
            </LinearGradient>
          </Defs>

          {/* Highlighted 3-hour outlook band */}
          <Rect
            x={Math.max(padL, bandX1 - 6)}
            y={4}
            width={Math.max(24, bandX2 - bandX1 + 12)}
            height={svgH - padB - 4}
            rx={6}
            fill="rgba(172, 248, 71, 0.14)"
          />

          {/* Busy threshold hairline */}
          <Line
            x1={padL}
            y1={padT + plotH - (BUSY_THRESHOLD / 80) * plotH}
            x2={padL + plotW}
            y2={padT + plotH - (BUSY_THRESHOLD / 80) * plotH}
            stroke="rgba(255, 138, 128, 0.4)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />

          <Polygon points={fillStr} fill={`url(#fcArea-${uid})`} />
          <Polyline
            points={lineStr}
            fill="none"
            stroke="#ACF847"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {forecast.map((pt, idx) => {
            const coord = pts[pt.idx];
            if (!coord) return null;
            return (
              <React.Fragment key={pt.rawHour}>
                <Circle
                  cx={coord.x}
                  cy={coord.y}
                  r={idx === 0 ? 5.5 : 4}
                  fill={idx === 0 ? '#FFFFFF' : '#ACF847'}
                  stroke="#004A44"
                  strokeWidth={1.5}
                />
              </React.Fragment>
            );
          })}

          {pts.map((p, i) =>
            i % 2 === 0 || i === start ? (
              <SvgText
                key={HOURS[i]}
                x={p.x}
                y={svgH - 6}
                textAnchor="middle"
                fill={i >= start && i <= start + 2 ? '#FFFFFF' : 'rgba(255,255,255,0.58)'}
                fontFamily={font.mono}
                fontSize={9.5}
              >
                {HOURS[i]}
              </SvgText>
            ) : null,
          )}
        </Svg>
      </View>

      {/* Next 3 Hours Frosted Metric Pills */}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {forecast.map((point, idx) => {
          const arrow = point.delta >= 2 ? '↑' : point.delta <= -2 ? '↓' : '→';
          const numColor =
            point.pct >= BUSY_THRESHOLD
              ? '#FF8A80'
              : point.pct >= MODERATE_THRESHOLD
                ? '#F6B46A'
                : '#ACF847';
          return (
            <GlassView
              key={point.rawHour}
              variant="hero"
              borderRadius={radius.md}
              style={{
                flex: 1,
                paddingVertical: 10,
                paddingHorizontal: space.sm,
              }}
            >
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: font.mono, fontSize: 10.5, color: 'rgba(255,255,255,0.78)' }} numberOfLines={1}>
                  {point.hour}
                </Text>
                <Text
                  style={{
                    fontFamily: font.displayBold,
                    fontSize: 21,
                    color: numColor,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {point.pct}%
                </Text>
                <Text style={{ fontFamily: font.bodyBold, fontSize: 10.5, color: 'rgba(255,255,255,0.78)' }}>
                  {idx === 0 ? 'Baseline' : `${arrow} ${Math.abs(point.delta)} pts`}
                </Text>
              </View>
            </GlassView>
          );
        })}
      </View>

      {/* Quick jump to quietest area right from the hero */}
      {onOpenArea ? (
        <Pressable
          onPress={() => onOpenArea(calm)}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 10,
            paddingHorizontal: space.md,
            borderRadius: radius.full,
            backgroundColor: theme === 'dark' ? '#ACF847' : '#FFFFFF',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <Icon name="check-circle" size={16} color="#004A44" />
            <Text style={{ fontFamily: font.bodyBold, fontSize: 13, color: '#004A44' }} numberOfLines={1}>
              Calmest now: {calm.name} ({calm.capacity}%)
            </Text>
          </View>
          <Icon name="arrow-forward" size={16} color="#004A44" />
        </Pressable>
      ) : null}
    </View>
  );
});
