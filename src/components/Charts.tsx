import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Circle, G, Line, Polygon, Polyline, Rect, Svg, Text as SvgText } from 'react-native-svg';
import { useApp } from '@/context/AppContext';
import { Area, CURRENT_HOUR_INDEX, HOURS, TREND_HOURS } from '@/data/areas';
import { font } from '@/theme/colors';

export interface CrowdSource {
  capacity: number;
  people: string;
}

const CHART_HEIGHT = 175;
const PAD_LEFT = 28;
const PAD_RIGHT = 8;
const PAD_TOP = 16;
const PAD_BOTTOM = 22;

export function HourlyBarChart({
  area,
  series,
  isToday,
}: {
  area: CrowdSource;
  series: number[];
  isToday: boolean;
}) {
  const { colors } = useApp();
  const [width, setWidth] = useState(320);
  const [readout, setReadout] = useState<string | null>(null);

  const chartW = width - PAD_LEFT - PAD_RIGHT;
  const chartH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const step = chartW / series.length;
  const barW = Math.min(16, step * 0.6);
  const basePeople = parseInt(area.people.replace(/,/g, ''), 10);

  return (
    <View onLayout={(event) => setWidth(Math.max(240, event.nativeEvent.layout.width))}>
      <Svg width={width} height={CHART_HEIGHT} viewBox={`0 0 ${width} ${CHART_HEIGHT}`}>
        {[50, 75, 100].map((value) => {
          const y = PAD_TOP + chartH - (value / 100) * chartH;
          const isThreshold = value === 75;
          return (
            <G key={value}>
              <Line
                x1={PAD_LEFT}
                y1={y}
                x2={width - PAD_RIGHT}
                y2={y}
                stroke={isThreshold ? colors.error : colors.outlineVariant}
                strokeOpacity={isThreshold ? 0.6 : 0.5}
                strokeWidth={1}
                strokeDasharray={isThreshold ? '4 4' : undefined}
              />
              <SvgText x={PAD_LEFT - 4} y={y + 3} textAnchor="end" fill={colors.outline} fontFamily={font.mono} fontSize={10}>
                {value}%
              </SvgText>
            </G>
          );
        })}

        {series.map((value, index) => {
          const x = PAD_LEFT + index * step + (step - barW) / 2;
          const barH = Math.max(4, (value / 100) * chartH);
          const y = PAD_TOP + chartH - barH;
          const crowded = value >= 75;
          const isNow = index === CURRENT_HOUR_INDEX && isToday;
          return (
            <G key={index}>
              <Rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={4}
                fill={crowded ? colors.error : colors.primary}
                fillOpacity={isNow ? 1 : 0.75}
              />
              {isNow ? <Circle cx={x + barW / 2} cy={y - 6} r={3} fill={colors.secondary} /> : null}
              {index % 2 === 0 ? (
                <SvgText x={x + barW / 2} y={CHART_HEIGHT - 4} textAnchor="middle" fill={colors.onSurfaceVariant} fontFamily={font.mono} fontSize={10}>
                  {HOURS[index]}
                </SvgText>
              ) : null}
            </G>
          );
        })}
      </Svg>

      <View style={{ position: 'absolute', left: PAD_LEFT, right: PAD_RIGHT, top: PAD_TOP - 10, bottom: PAD_BOTTOM, flexDirection: 'row' }}>
        {series.map((value, index) => {
          const estimate =
            area.capacity > 0 ? Math.round((value / area.capacity) * basePeople) : 0;
          return (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={`${HOURS[index]}: ${value} percent, about ${estimate} people`}
              onPress={() => setReadout(`${HOURS[index]}: ${value}% (~${estimate.toLocaleString()} people)`)}
              style={{ flex: 1 }}
            />
          );
        })}
      </View>

      <Text style={{ marginTop: 4, fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>
        {readout ?? 'Tap any bar to inspect hourly count'}
      </Text>
    </View>
  );
}

export function TrendAreaChart({ area }: { area: Area }) {
  const { colors } = useApp();
  const [width, setWidth] = useState(280);
  const height = 120;
  const padL = 26;
  const padR = 10;
  const padT = 12;
  const padB = 20;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const stepX = chartW / (area.hourly6h.length - 1);
  const stroke = area.capacity >= 75 ? colors.error : colors.primary;

  const points = area.hourly6h.map((value, index) => ({
    x: padL + index * stepX,
    y: padT + chartH - (value / 100) * chartH,
  }));
  const linePoints = points.map((point) => `${point.x},${point.y}`).join(' ');
  const areaPoints = `${padL},${padT + chartH} ${linePoints} ${padL + chartW},${padT + chartH}`;
  const thresholdY = padT + chartH * 0.25;

  return (
    <View onLayout={(event) => setWidth(Math.max(220, event.nativeEvent.layout.width))}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line x1={padL} y1={thresholdY} x2={width - padR} y2={thresholdY} stroke={colors.error} strokeOpacity={0.4} strokeDasharray="4 4" strokeWidth={1} />
        <SvgText x={padL - 4} y={thresholdY + 3} textAnchor="end" fill={colors.outline} fontFamily={font.mono} fontSize={10}>75%</SvgText>
        <Polygon points={areaPoints} fill={stroke} fillOpacity={0.15} />
        <Polyline points={linePoints} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <G key={index}>
            <Circle cx={point.x} cy={point.y} r={3.5} fill={stroke} />
            <SvgText x={point.x} y={height - 4} textAnchor="middle" fill={colors.onSurfaceVariant} fontFamily={font.mono} fontSize={10}>
              {TREND_HOURS[index]}
            </SvgText>
          </G>
        ))}
      </Svg>
    </View>
  );
}
