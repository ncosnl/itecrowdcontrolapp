import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { Area, CURRENT_HOUR_INDEX, HOURS, quietestOf } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';
import { Icon } from '@/components/ui';

export interface PredictionSource {
  name: string;
  capacity: number;
  hourlyToday: number[];
  hourlyWeekend: number[];
  quietWindow?: string;
}

export function PredictionCard({
  source,
  timeframe,
  showAreas = false,
  onOpenArea,
}: {
  source: PredictionSource;
  timeframe: 'today' | 'weekend';
  showAreas?: boolean;
  onOpenArea?: (area: Area) => void;
}) {
  const { colors, theme, areas } = useApp();
  const series = timeframe === 'today' ? source.hourlyToday : source.hourlyWeekend;
  const start = Math.min(CURRENT_HOUR_INDEX, series.length - 3);
  const baseline = series[start];
  const forecast = [0, 1, 2].map((offset) => ({
    hour: HOURS[start + offset],
    pct: series[start + offset],
    delta: series[start + offset] - baseline,
  }));
  const calm = quietestOf(areas);
  const rising = forecast[2].delta > 3;
  const easing = forecast[2].delta < -3;
  const suggestion =
    source.capacity >= 75
      ? `Crowds are high at ${source.name}. ${calm.name} is calmest right now at ${calm.capacity}%.`
      : rising
        ? `${source.name} is expected to build up over the next few hours. Go before ${forecast[2].hour}, or try ${calm.name} (${calm.capacity}%).`
        : `${source.name} looks steady or easing. ${calm.name} is the quietest alternative at ${calm.capacity}%.`;

  return (
    <View
      style={{
        padding: space.lg,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
        backgroundColor: theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest,
        gap: space.md,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Icon name="auto-awesome" size={19} color={colors.secondary} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.display, fontSize: 16, fontWeight: '600', color: colors.onSurface }}>
            Predictions & suggestions
          </Text>
          <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
            Based on the hourly crowd profile
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {forecast.map((point) => {
          const arrow = point.delta > 3 ? '↑' : point.delta < -3 ? '↓' : '→';
          const tone = point.pct >= 75 ? colors.error : colors.primary;
          return (
            <View
              key={point.hour}
              style={{
                flex: 1,
                minWidth: 90,
                padding: space.md,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.outlineVariant,
                backgroundColor: colors.surfaceContainerLow,
                gap: 2,
              }}
            >
              <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>
                {point.hour}
              </Text>
              <Text style={{ fontFamily: font.display, fontSize: 20, fontWeight: '600', color: tone }}>
                {point.pct}%
              </Text>
              <Text style={{ fontFamily: font.bodyBold, fontSize: 11, color: colors.onSurfaceVariant }}>
                {arrow} {Math.abs(point.delta)} pts
              </Text>
            </View>
          );
        })}
      </View>

      <View
        style={{
          padding: space.md,
          borderRadius: radius.md,
          backgroundColor: theme === 'dark' ? colors.surfaceContainerHigh : colors.secondaryContainer,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        }}
      >
        <Text style={{ fontFamily: font.body, fontSize: 14, lineHeight: 20, color: theme === 'dark' ? colors.onSurface : colors.onSecondaryContainer }}>
          {suggestion}
        </Text>
        {source.quietWindow ? (
          <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: theme === 'dark' ? colors.primary : colors.onSecondaryContainer, marginTop: 4 }}>
            Best window: {source.quietWindow}
          </Text>
        ) : null}
      </View>

      {showAreas ? (
        <View style={{ gap: space.sm }}>
          <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurfaceVariant }}>
            Suggested areas right now
          </Text>
          {[...areas].sort((a, b) => a.capacity - b.capacity).slice(0, 2).map((area) => (
            <Pressable
              key={area.id}
              onPress={() => onOpenArea?.(area)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${area.name}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: space.md,
                paddingVertical: space.sm,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.outlineVariant,
                backgroundColor: colors.surfaceContainerLow,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.bodyBold, fontSize: 13, color: colors.onSurface }}>{area.name}</Text>
                <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }}>{area.category} • {area.location}</Text>
              </View>
              <Text style={{ fontFamily: font.mono, fontSize: 13, color: colors.primary }}>{area.capacity}%</Text>
            </Pressable>
          ))}
          {easing ? (
            <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
              Crowd levels are easing later in the window — a good time to walk around.
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
