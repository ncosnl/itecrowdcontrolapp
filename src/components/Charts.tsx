import React, { useId, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  Circle,
  Defs,
  G,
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
import { Area, BUSY_THRESHOLD, HOURS, MODERATE_THRESHOLD } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

export interface CrowdSource {
  capacity: number;
  people: string;
}

const CHART_HEIGHT = 188;
const PAD_LEFT = 32;
const PAD_RIGHT = 8;
const PAD_TOP = 34;
const PAD_BOTTOM = 24;

export function HourlyBarChart({
  area,
  series,
  isToday,
}: {
  area: CrowdSource;
  series: number[];
  isToday: boolean;
}) {
  const { colors, currentHourIdx } = useApp();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [width, setWidth] = useState(320);
  const scopeKey = `${isToday ? 't' : 'w'}-${series.length}`;
  const [selection, setSelection] = useState<{ key: string; idx: number | null }>({
    key: scopeKey,
    idx: null,
  });
  const selectedIndex = selection.key === scopeKey ? selection.idx : null;

  if (!series.length) return null;

  const chartW = width - PAD_LEFT - PAD_RIGHT;
  const chartH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const step = chartW / series.length;
  const barW = Math.min(18, step * 0.64);
  const basePeople = parseInt(area.people.replace(/,/g, ''), 10);

  const activeIdx =
    selectedIndex ??
    (isToday && currentHourIdx >= 0 && currentHourIdx < series.length ? currentHourIdx : null);

  const formatEstimate = (value: number) =>
    area.capacity > 0 ? Math.round((value / area.capacity) * basePeople) : 0;

  const activeVal = activeIdx != null ? series[activeIdx] : null;
  const activeCenterX =
    activeIdx != null ? PAD_LEFT + activeIdx * step + step / 2 : width / 2;
  const tooltipW = 178;
  const tooltipLeft = Math.max(
    PAD_LEFT,
    Math.min(width - PAD_RIGHT - tooltipW, activeCenterX - tooltipW / 2),
  );
  const activeLabel =
    activeIdx != null && activeVal != null
      ? `${isToday && activeIdx === currentHourIdx ? `Now ${HOURS[activeIdx]}` : HOURS[activeIdx]} · ${activeVal}%${
          area.capacity > 0 ? ` · ~${formatEstimate(activeVal).toLocaleString()}` : ''
        }`
      : null;

  return (
    <View onLayout={(event) => setWidth(Math.max(240, event.nativeEvent.layout.width))}>
      {activeLabel ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: tooltipLeft,
            width: tooltipW,
            zIndex: 5,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: radius.full,
            backgroundColor: colors.inverseSurface,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontFamily: font.mono,
              fontSize: 10.5,
              color: colors.inverseOnSurface,
              fontVariant: ['tabular-nums'],
            }}
            numberOfLines={1}
          >
            {activeLabel}
          </Text>
        </View>
      ) : null}

      <Svg width={width} height={CHART_HEIGHT} viewBox={`0 0 ${width} ${CHART_HEIGHT}`}>
        <Defs>
          <LinearGradient id={`barQuiet-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0.45" />
          </LinearGradient>
          <LinearGradient id={`barMod-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.tertiary} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.tertiary} stopOpacity="0.45" />
          </LinearGradient>
          <LinearGradient id={`barBusy-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.error} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.error} stopOpacity="0.5" />
          </LinearGradient>
        </Defs>

        {[25, BUSY_THRESHOLD, 100].map((value) => {
          const y = PAD_TOP + chartH - (value / 100) * chartH;
          const isThreshold = value === BUSY_THRESHOLD;
          return (
            <G key={value}>
              <Line
                x1={PAD_LEFT}
                y1={y}
                x2={width - PAD_RIGHT}
                y2={y}
                stroke={isThreshold ? colors.error : colors.outlineVariant}
                strokeOpacity={isThreshold ? 0.6 : 0.4}
                strokeWidth={1}
                strokeDasharray={isThreshold ? '4 4' : undefined}
              />
              <SvgText
                x={PAD_LEFT - 5}
                y={y + 3}
                textAnchor="end"
                fill={isThreshold ? colors.error : colors.outline}
                fontFamily={font.mono}
                fontSize={10}
              >
                {value}%
              </SvgText>
            </G>
          );
        })}

        {series.map((value, index) => {
          const x = PAD_LEFT + index * step + (step - barW) / 2;
          const barH = Math.max(4, (value / 100) * chartH);
          const y = PAD_TOP + chartH - barH;
          const fillId =
            value >= BUSY_THRESHOLD
              ? `url(#barBusy-${uid})`
              : value >= MODERATE_THRESHOLD
                ? `url(#barMod-${uid})`
                : `url(#barQuiet-${uid})`;
          const isNow = isToday && index === currentHourIdx;
          const isSelected = activeIdx === index;
          return (
            <G key={index}>
              {isSelected ? (
                <Line
                  x1={x + barW / 2}
                  y1={PAD_TOP - 8}
                  x2={x + barW / 2}
                  y2={y - 4}
                  stroke={colors.outlineVariant}
                  strokeWidth={1}
                  strokeDasharray="2 2"
                />
              ) : null}
              <Rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={5}
                fill={fillId}
                fillOpacity={isSelected || isNow ? 1 : 0.58}
              />
              {isNow ? (
                <Circle cx={x + barW / 2} cy={y - 6} r={3.5} fill={colors.accentLime} />
              ) : null}
              {index % 2 === 0 || isNow ? (
                <SvgText
                  x={x + barW / 2}
                  y={CHART_HEIGHT - 5}
                  textAnchor="middle"
                  fill={isSelected || isNow ? colors.onSurface : colors.onSurfaceVariant}
                  fontFamily={font.mono}
                  fontSize={10}
                >
                  {HOURS[index]}
                </SvgText>
              ) : null}
            </G>
          );
        })}
      </Svg>

      <View
        style={{
          position: 'absolute',
          left: PAD_LEFT,
          right: PAD_RIGHT,
          top: PAD_TOP - 8,
          bottom: PAD_BOTTOM,
          flexDirection: 'row',
        }}
      >
        {series.map((value, index) => {
          const estimate = formatEstimate(value);
          return (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={
                area.capacity > 0
                  ? `${HOURS[index]}: ${value} percent, about ${estimate} people`
                  : `${HOURS[index]}: ${value} percent`
              }
              onPress={() => setSelection({ key: scopeKey, idx: index })}
              style={{ flex: 1 }}
            />
          );
        })}
      </View>

      {!activeLabel ? (
        <Text
          style={{
            marginTop: space.xs,
            fontFamily: font.body,
            fontSize: 11,
            color: colors.onSurfaceVariant,
            textAlign: 'center',
          }}
        >
          Tap any bar to inspect hourly estimate
        </Text>
      ) : null}
    </View>
  );
}

export function TrendAreaChart({ area }: { area: Area }) {
  const { colors, trendHours } = useApp();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [width, setWidth] = useState(280);
  const height = 124;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 22;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const count = Math.max(2, area.hourly6h.length);
  const stepX = chartW / (count - 1);
  const stroke =
    area.capacity >= BUSY_THRESHOLD
      ? colors.error
      : area.capacity >= MODERATE_THRESHOLD
        ? colors.tertiary
        : colors.primary;

  const points = area.hourly6h.map((value, index) => ({
    x: padL + index * stepX,
    y: padT + chartH - (value / 100) * chartH,
  }));
  const linePoints = points.map((point) => `${point.x},${point.y}`).join(' ');
  const areaPoints = `${padL},${padT + chartH} ${linePoints} ${padL + chartW},${padT + chartH}`;
  const thresholdY = padT + chartH - (BUSY_THRESHOLD / 100) * chartH;

  return (
    <View onLayout={(event) => setWidth(Math.max(220, event.nativeEvent.layout.width))}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id={`trendGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={stroke} stopOpacity="0.28" />
            <Stop offset="1" stopColor={stroke} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        <Line
          x1={padL}
          y1={thresholdY}
          x2={width - padR}
          y2={thresholdY}
          stroke={colors.error}
          strokeOpacity={0.5}
          strokeDasharray="4 4"
          strokeWidth={1}
        />
        <SvgText x={padL - 5} y={thresholdY + 3} textAnchor="end" fill={colors.error} fontFamily={font.mono} fontSize={10}>
          {BUSY_THRESHOLD}%
        </SvgText>
        <Polygon points={areaPoints} fill={`url(#trendGrad-${uid})`} />
        <Polyline points={linePoints} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <G key={index}>
            <Circle cx={point.x} cy={point.y} r={3.5} fill={stroke} />
            <SvgText x={point.x} y={height - 5} textAnchor="middle" fill={colors.onSurfaceVariant} fontFamily={font.mono} fontSize={10}>
              {trendHours[index] ?? ''}
            </SvgText>
          </G>
        ))}
      </Svg>
    </View>
  );
}
