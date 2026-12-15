import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { CanopyScreen } from '@/components/Header';
import { GlassView } from '@/components/Glass';
import { PredictionCard } from '@/components/PredictionCard';
import { Card, Icon } from '@/components/ui';
import { Area, statusLabel, statusTone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

export default function PredictionsScreen() {
  const { colors, timeframe, setTimeframe, areas, pulse } = useApp();
  const router = useRouter();
  const series = timeframe === 'today' ? pulse.hourlyToday : pulse.hourlyWeekend;

  // 3-Block Day Planner: Morning (10A-12P), Midday (1P-4P), Evening (5P-9P)
  const dayBlocks = useMemo(() => {
    const avg = (slice: number[]) =>
      Math.round(slice.reduce((sum, v) => sum + v, 0) / Math.max(1, slice.length));
    const blocks = [
      { id: 'morning', label: 'Morning', range: '10A–12P', icon: 'wb-sunny' as const, pct: avg(series.slice(0, 3)) },
      { id: 'midday', label: 'Midday', range: '1P–4P', icon: 'light-mode' as const, pct: avg(series.slice(3, 7)) },
      { id: 'evening', label: 'Evening', range: '5P–9P', icon: 'nights-stay' as const, pct: avg(series.slice(7, 12)) },
    ];
    const minPct = Math.min(...blocks.map((b) => b.pct));
    return blocks.map((b) => ({ ...b, isBest: b.pct === minPct }));
  }, [series]);

  // Smart "Swap Busy -> Calm" pairings within or across categories
  const swaps = useMemo(() => {
    const sortedBusy = [...areas].sort((a, b) => b.capacity - a.capacity);
    const sortedCalm = [...areas].sort((a, b) => a.capacity - b.capacity);
    const pairs: { busy: Area; calm: Area; diff: number }[] = [];
    const usedCalm = new Set<string>();

    for (const busy of sortedBusy.slice(0, 3)) {
      const sameCatCalm = sortedCalm.find(
        (c) => c.category === busy.category && c.id !== busy.id && !usedCalm.has(c.id),
      );
      const pick = sameCatCalm ?? sortedCalm.find((c) => c.id !== busy.id && !usedCalm.has(c.id));
      if (pick && busy.capacity > pick.capacity) {
        usedCalm.add(pick.id);
        pairs.push({ busy, calm: pick, diff: busy.capacity - pick.capacity });
      }
      if (pairs.length >= 2) break;
    }
    return pairs;
  }, [areas]);

  // Best visiting windows timetable (sorted by quietest right now)
  const scheduleAreas = useMemo(
    () => [...areas].sort((a, b) => a.capacity - b.capacity).slice(0, 6),
    [areas],
  );

  const openArea = (area: Area) =>
    router.push({ pathname: '/area/[id]', params: { id: area.id } });

  return (
    <CanopyScreen
      title="Forecast"
      eyebrow="SM City Batangas outlook"
      collapsedBadge={`Best ${pulse.quietWindow}`}
      overlap={false}
      canopyContent={
        <PredictionCard
          source={pulse}
          timeframe={timeframe}
          onTimeframeChange={setTimeframe}
          onOpenArea={openArea}
          embedded
        />
      }
      contentContainerStyle={{ gap: space.lg }}
    >
      {/* 3-Block Day Planner */}
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: font.display, fontSize: 18, color: colors.onSurface }}>
            When to visit
          </Text>
          <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
            {timeframe === 'today' ? 'Weekday average' : 'Weekend average'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {dayBlocks.map((block) => {
            const tone = statusTone(block.pct);
            const col =
              tone === 'error'
                ? colors.error
                : tone === 'tertiary'
                  ? colors.tertiary
                  : colors.secondary;
            return (
              <GlassView
                key={block.id}
                variant="surface"
                borderRadius={radius.lg}
                style={{
                  flex: 1,
                  padding: space.md,
                  borderWidth: block.isBest ? 1.5 : 1,
                  borderColor: block.isBest ? colors.primary : undefined,
                  gap: 6,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Icon name={block.icon} size={16} color={block.isBest ? colors.primary : colors.onSurfaceVariant} />
                  {block.isBest ? (
                    <View
                      style={{
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: radius.full,
                        backgroundColor: colors.primaryContainer,
                      }}
                    >
                      <Text style={{ fontFamily: font.bodyBold, fontSize: 9.5, color: colors.onPrimaryContainer }}>
                        Best
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View>
                  <Text style={{ fontFamily: font.display, fontSize: 14, color: colors.onSurface }}>
                    {block.label}
                  </Text>
                  <Text style={{ fontFamily: font.mono, fontSize: 10.5, color: colors.onSurfaceVariant }}>
                    {block.range}
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: font.displayBold,
                    fontSize: 22,
                    color: col,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {block.pct}%
                </Text>
                <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden' }}>
                  <View style={{ width: `${block.pct}%`, height: '100%', borderRadius: 2, backgroundColor: col }} />
                </View>
              </GlassView>
            );
          })}
        </View>
      </View>

      {/* Smart Swap Cards: Busy -> Calmer Alternative */}
      {swaps.length > 0 ? (
        <View style={{ gap: space.sm }}>
          <View>
            <Text style={{ fontFamily: font.display, fontSize: 18, color: colors.onSurface }}>
              Smart swaps right now
            </Text>
            <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant, marginTop: 1 }}>
              Skip busy hotspots for a calmer spot nearby.
            </Text>
          </View>
          {swaps.map(({ busy, calm, diff }) => (
            <GlassView key={`${busy.id}-${calm.id}`} variant="surface" borderRadius={radius.lg}>
              <Pressable
                onPress={() => openArea(calm)}
                accessibilityRole="button"
                accessibilityLabel={`Swap ${busy.name} at ${busy.capacity}% for ${calm.name} at ${calm.capacity}%`}
                style={({ pressed }) => ({
                  padding: space.md,
                  gap: space.sm,
                  opacity: pressed ? 0.78 : 1,
                })}
              >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <View style={{ flex: 1, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.surfaceContainerLow }}>
                  <Text style={{ fontFamily: font.body, fontSize: 10.5, color: colors.onSurfaceVariant }}>
                    Skip busy
                  </Text>
                  <Text style={{ fontFamily: font.display, fontSize: 13.5, color: colors.onSurface }} numberOfLines={1}>
                    {busy.name}
                  </Text>
                  <Text style={{ fontFamily: font.mono, fontSize: 13, color: colors.error, fontVariant: ['tabular-nums'] }}>
                    {busy.capacity}%
                  </Text>
                </View>

                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.primaryContainer,
                  }}
                >
                  <Icon name="arrow-forward" size={16} color={colors.onPrimaryContainer} />
                </View>

                <View style={{ flex: 1, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.primaryContainer }}>
                  <Text style={{ fontFamily: font.bodyBold, fontSize: 10.5, color: colors.onPrimaryContainer }}>
                    Try instead
                  </Text>
                  <Text style={{ fontFamily: font.display, fontSize: 13.5, color: colors.onPrimaryContainer }} numberOfLines={1}>
                    {calm.name}
                  </Text>
                  <Text style={{ fontFamily: font.mono, fontSize: 13, color: colors.primary, fontVariant: ['tabular-nums'] }}>
                    {calm.capacity}% (-{diff}%)
                  </Text>
                </View>
              </View>
              </Pressable>
            </GlassView>
          ))}
        </View>
      ) : null}

      {/* Compact Best Windows Timetable */}
      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ fontFamily: font.display, fontSize: 17, color: colors.onSurface }}>
              Best windows by area
            </Text>
            <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant, marginTop: 1 }}>
              Tap any area for full hourly profile
            </Text>
          </View>
          <Icon name="schedule" size={18} color={colors.primary} />
        </View>

        <View style={{ gap: 2 }}>
          {scheduleAreas.map((area, idx) => {
            const tone = statusTone(area.capacity);
            const dotColor =
              tone === 'error'
                ? colors.error
                : tone === 'tertiary'
                  ? colors.tertiary
                  : colors.secondary;
            return (
              <Pressable
                key={area.id}
                onPress={() => openArea(area)}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: space.sm,
                  paddingVertical: 11,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: colors.outlineVariant,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: font.bodyBold, fontSize: 14, color: colors.onSurface }} numberOfLines={1}>
                      {area.name}
                    </Text>
                    <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>
                      Now {area.capacity}% · {statusLabel(area.capacity)}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View
                    style={{
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: radius.full,
                      backgroundColor: colors.surfaceContainerLow,
                    }}
                  >
                    <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.primary }}>
                      {area.nextQuietWindow ?? area.quietWindow}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={17} color={colors.outline} />
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>
    </CanopyScreen>
  );
}
