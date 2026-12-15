import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { CanopyScreen } from '@/components/Header';
import { GlassView } from '@/components/Glass';
import { CATEGORY_ICONS } from '@/components/AreaCard';
import { Icon, StatusBadge } from '@/components/ui';
import { formatHourNumber, HOURS, statusLabel, Tone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

function formatTotalDuration(totalMins: number): string {
  if (totalMins < 60) return `${totalMins}m`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const PLAN_PRESETS = [
  {
    id: 'lunch-groceries',
    label: 'Lunch & Groceries',
    stops: ['parking', 'food-court', 'supermarket'],
    hour: 12,
  },
  {
    id: 'movie-night',
    label: 'Movie Night',
    stops: ['parking', 'restaurant-row', 'cinema'],
    hour: 17,
  },
  {
    id: 'quick-errand',
    label: 'Quick Errand',
    stops: ['north-wing', 'coffee-snacks', 'sm-store'],
    hour: 14,
  },
];

export default function PlannerScreen() {
  const router = useRouter();
  const {
    colors,
    theme,
    areas,
    timeframe,
    setTimeframe,
    plannedIds,
    togglePlanStop,
    setPlannedStops,
    clearPlan,
    planStartHour,
    setPlanStartHour,
    optimizePlan,
    setOptimizePlan,
    routePlan,
    setPreviewHour,
  } = useApp();

  const totalTripMins = routePlan.totalDwellMins + routePlan.totalWaitMins;

  const toneColor = (tone: Tone) =>
    tone === 'closed'
      ? colors.outline
      : tone === 'error'
        ? colors.error
        : tone === 'tertiary'
          ? colors.tertiary
          : colors.secondary;

  const applyPreset = (stops: string[], hour: number) => {
    setPlannedStops(stops);
    setPlanStartHour(hour);
  };

  const handleOpenOnMap = () => {
    setPreviewHour(planStartHour);
    const first = routePlan.stops[0]?.area;
    router.navigate({
      pathname: '/(tabs)/floor-map',
      params: first
        ? { floor: first.floor ?? 'gf', zone: first.zoneId ?? 'northwest-entry', focusAt: String(Date.now()) }
        : undefined,
    });
  };

  return (
    <CanopyScreen
      title="Visit Planner"
      eyebrow={
        routePlan.stops.length > 0
          ? `${routePlan.stops.length} stops · Starts ${formatHourNumber(planStartHour)}`
          : 'Smart Queue Optimizer'
      }
      collapsedBadge={
        routePlan.stops.length > 0
          ? `${routePlan.stops.length} stop${routePlan.stops.length === 1 ? '' : 's'} · ~${routePlan.totalWaitMins}m wait`
          : 'Smart Queue Optimizer'
      }
      overlap
      canopyContent={
        <View style={{ gap: space.md }}>
          {/* Today/Wknd Switcher + Savings Pill */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm }}>
            <GlassView variant="hero" borderRadius={radius.full} style={{ flexShrink: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 6 }}>
                <Icon
                  name={optimizePlan ? 'auto-awesome' : 'format-list-numbered'}
                  size={14}
                  color={optimizePlan && routePlan.savedWaitMins > 0 ? '#ACF847' : '#FFFFFF'}
                />
                <Text
                  style={{
                    fontFamily: font.bodyBold,
                    fontSize: 12,
                    color: optimizePlan && routePlan.savedWaitMins > 0 ? '#ACF847' : '#FFFFFF',
                    fontVariant: ['tabular-nums'],
                  }}
                  numberOfLines={1}
                >
                  {routePlan.stops.length < 2
                    ? 'Pick 2+ stops to optimize'
                    : optimizePlan
                      ? routePlan.savedWaitMins > 0
                        ? `Saves ~${routePlan.savedWaitMins} min`
                        : 'Lowest-wait order active'
                      : 'Manual order active'}
                </Text>
              </View>
            </GlassView>

            <GlassView variant="heroPill" borderRadius={radius.full}>
              <View style={{ flexDirection: 'row', padding: 3 }}>
                {(['today', 'weekend'] as const).map((tf) => {
                  const active = timeframe === tf;
                  return (
                    <Pressable
                      key={tf}
                      onPress={() => setTimeframe(tf)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => ({
                        paddingHorizontal: 11,
                        paddingVertical: 5,
                        borderRadius: radius.full,
                        backgroundColor: active ? '#FFFFFF' : 'transparent',
                        opacity: pressed ? 0.78 : 1,
                      })}
                    >
                      <Text
                        style={{
                          fontFamily: font.bodyBold,
                          fontSize: 11.5,
                          color: active ? '#004A44' : 'rgba(255,255,255,0.84)',
                        }}
                      >
                        {tf === 'today' ? 'Today' : 'Wknd'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </GlassView>
          </View>

          {/* Frosted Telemetry Strip */}
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <GlassView variant="hero" borderRadius={radius.md} style={{ flex: 1, padding: space.md }}>
              <Text style={{ fontFamily: font.body, fontSize: 11, color: 'rgba(255,255,255,0.76)' }}>
                Est. queue wait
              </Text>
              <Text
                style={{
                  fontFamily: font.displayBold,
                  fontSize: 28,
                  color: '#ACF847',
                  letterSpacing: -0.8,
                  fontVariant: ['tabular-nums'],
                  marginTop: 2,
                }}
              >
                ~{routePlan.totalWaitMins}m
              </Text>
            </GlassView>

            <GlassView variant="hero" borderRadius={radius.md} style={{ flex: 1, padding: space.md }}>
              <Text style={{ fontFamily: font.body, fontSize: 11, color: 'rgba(255,255,255,0.76)' }}>
                Total trip time
              </Text>
              <Text
                style={{
                  fontFamily: font.displayBold,
                  fontSize: 26,
                  color: '#FFFFFF',
                  letterSpacing: -0.6,
                  fontVariant: ['tabular-nums'],
                  marginTop: 2,
                }}
              >
                {formatTotalDuration(totalTripMins)}
              </Text>
            </GlassView>
          </View>

          {/* Controls: Smart Order vs My Order + View Route on Map */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
            <GlassView variant="heroPill" borderRadius={radius.full}>
              <View style={{ flexDirection: 'row', padding: 3 }}>
                {[
                  { val: true, label: 'Smart Order' },
                  { val: false, label: 'My Order' },
                ].map((opt) => {
                  const active = optimizePlan === opt.val;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setOptimizePlan(opt.val)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => ({
                        minHeight: 36,
                        paddingHorizontal: 12,
                        borderRadius: radius.full,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: active ? '#FFFFFF' : 'transparent',
                        opacity: pressed ? 0.78 : 1,
                      })}
                    >
                      <Text
                        style={{
                          fontFamily: font.bodyBold,
                          fontSize: 12,
                          color: active ? '#004A44' : 'rgba(255,255,255,0.85)',
                        }}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </GlassView>

            {routePlan.stops.length > 0 ? (
              <Pressable
                onPress={handleOpenOnMap}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 140,
                  minHeight: 42,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingHorizontal: 14,
                  borderRadius: radius.full,
                  backgroundColor: theme === 'dark' ? '#ACF847' : '#FFFFFF',
                  opacity: pressed ? 0.82 : 1,
                })}
              >
                <Icon name="map" size={16} color="#004A44" />
                <Text style={{ fontFamily: font.bodyBold, fontSize: 13, color: '#004A44' }}>
                  View Route on Map
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      }
      contentContainerStyle={{ gap: space.md }}
    >
      {/* Departure Hour Selector inside overlapping frosted glass container */}
      <GlassView variant="surface" borderRadius={radius.xl} style={{ padding: space.md, gap: space.xs }}>
        <Text
          style={{
            fontFamily: font.bodyBold,
            fontSize: 11.5,
            color: colors.onSurfaceVariant,
            textTransform: 'uppercase',
            letterSpacing: 0.6,
          }}
        >
          Departure Hour
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, paddingRight: space.md }}
        >
          {HOURS.slice(0, 11).map((label, idx) => {
            const hour = 10 + idx;
            const active = planStartHour === hour;
            return (
              <Pressable
                key={label}
                onPress={() => setPlanStartHour(hour)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => ({
                  minHeight: 36,
                  paddingHorizontal: 13,
                  borderRadius: radius.full,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? colors.primary : colors.surfaceContainerLow,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.outlineVariant,
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <Text
                  style={{
                    fontFamily: font.mono,
                    fontSize: 12,
                    color: active ? colors.onPrimary : colors.onSurface,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </GlassView>

      {/* Transit-Style Vertical Itinerary Timeline */}
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text
            style={{
              fontFamily: font.bodyBold,
              fontSize: 12,
              color: colors.onSurfaceVariant,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            Planned Itinerary
          </Text>
          {routePlan.stops.length > 0 ? (
            <Pressable onPress={clearPlan} hitSlop={8}>
              <Text style={{ fontFamily: font.bodyBold, fontSize: 12.5, color: colors.primary }}>
                Clear all
              </Text>
            </Pressable>
          ) : null}
        </View>

        {routePlan.stops.length === 0 ? (
          <GlassView
            variant="surface"
            borderRadius={radius.lg}
            style={{
              padding: space.lg,
              alignItems: 'center',
              gap: space.sm,
            }}
          >
            <Icon name="add-location-alt" size={26} color={colors.primary} />
            <Text style={{ fontFamily: font.displayBold, fontSize: 16, color: colors.onSurface }}>
              No stops selected yet
            </Text>
            <Text style={{ fontFamily: font.body, fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center' }}>
              Pick up to 5 mall areas below or start from a quick itinerary preset.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'center', marginTop: 4 }}>
              {PLAN_PRESETS.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => applyPreset(p.stops, p.hour)}
                  style={({ pressed }) => ({
                    minHeight: 38,
                    paddingHorizontal: 13,
                    borderRadius: radius.full,
                    backgroundColor: colors.primaryContainer,
                    justifyContent: 'center',
                    opacity: pressed ? 0.75 : 1,
                  })}
                >
                  <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onPrimaryContainer }}>
                    {p.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </GlassView>
        ) : (
          <View style={{ gap: 0 }}>
            {routePlan.stops.map((stop, idx) => {
              const isLast = idx === routePlan.stops.length - 1;
              const col = toneColor(stop.projectedTone);
              return (
                <View key={stop.area.id} style={{ flexDirection: 'row', gap: space.md }}>
                  {/* Vertical Transit Rail */}
                  <View style={{ alignItems: 'center', width: 28 }}>
                    <View
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 13,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: 14,
                      }}
                    >
                      <Text style={{ fontFamily: font.mono, fontSize: 12, color: colors.onPrimary }}>
                        {idx + 1}
                      </Text>
                    </View>
                    {!isLast ? (
                      <View
                        style={{
                          width: 2,
                          flex: 1,
                          minHeight: 24,
                          backgroundColor: colors.outlineVariant,
                          marginVertical: 4,
                        }}
                      />
                    ) : null}
                  </View>

                  {/* Stop Card (Frosted Glass + sibling Pressables — zero nested <button> in web DOM) */}
                  <GlassView
                    variant="surface"
                    borderRadius={radius.lg}
                    style={{
                      flex: 1,
                      padding: space.md,
                      marginBottom: isLast ? 0 : space.sm,
                      gap: 8,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
                      <Pressable
                        onPress={() => router.push({ pathname: '/area/[id]', params: { id: stop.area.id } })}
                        accessibilityRole="button"
                        style={({ pressed }) => ({
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          opacity: pressed ? 0.72 : 1,
                        })}
                      >
                        <Text
                          style={{
                            fontFamily: font.mono,
                            fontSize: 12,
                            color: colors.primary,
                            fontVariant: ['tabular-nums'],
                          }}
                        >
                          {stop.arrivalLabel}
                        </Text>
                        <View
                          style={{
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderRadius: radius.full,
                            backgroundColor: colors.surfaceContainerLow,
                          }}
                        >
                          <Text style={{ fontFamily: font.mono, fontSize: 10, color: colors.onSurfaceVariant }}>
                            {(stop.area.floor ?? 'gf') === 'gf' ? 'G/F' : '2/F'}
                          </Text>
                        </View>
                      </Pressable>

                      <Pressable
                        onPress={() => togglePlanStop(stop.area.id)}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${stop.area.name} from plan`}
                        style={({ pressed }) => ({
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: colors.surfaceContainerLow,
                          alignItems: 'center',
                          justifyContent: 'center',
                          opacity: pressed ? 0.65 : 1,
                        })}
                      >
                        <Icon name="close" size={15} color={colors.onSurfaceVariant} />
                      </Pressable>
                    </View>

                    <Pressable
                      onPress={() => router.push({ pathname: '/area/[id]', params: { id: stop.area.id } })}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: space.sm,
                        opacity: pressed ? 0.75 : 1,
                      })}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: font.displayBold, fontSize: 15.5, color: colors.onSurface }}>
                          {stop.area.name}
                        </Text>
                        <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
                          {stop.projectedTone === 'closed'
                            ? 'Mall closes 9:00 PM'
                            : `~${stop.area.dwellMins ?? 25}m stay · ${stop.projectedPct}% projected`}
                        </Text>
                      </View>

                      <View style={{ alignItems: 'flex-end', gap: 3 }}>
                        <Text
                          style={{
                            fontFamily: font.mono,
                            fontSize: 13.5,
                            color: col,
                            fontVariant: ['tabular-nums'],
                          }}
                        >
                          {stop.projectedTone === 'closed' ? 'After closing' : `~${stop.projectedWaitMins}m wait`}
                        </Text>
                        <StatusBadge
                          tone={stop.projectedTone}
                          label={statusLabel(stop.projectedPct)}
                          small
                        />
                      </View>
                    </Pressable>
                  </GlassView>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Choose Stops Selector */}
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text
            style={{
              fontFamily: font.bodyBold,
              fontSize: 12,
              color: colors.onSurfaceVariant,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            Choose Stops ({plannedIds.length}/5)
          </Text>
          <Text style={{ fontFamily: font.body, fontSize: 11.5, color: colors.onSurfaceVariant }}>
            Tap to add or remove
          </Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {areas.map((area) => {
            const selected = plannedIds.includes(area.id);
            const icon = CATEGORY_ICONS[area.category] ?? 'place';
            return (
              <GlassView
                key={area.id}
                variant="pill"
                borderRadius={radius.full}
                style={selected ? { backgroundColor: colors.primary, borderColor: colors.primary } : undefined}
              >
                <Pressable
                  onPress={() => togglePlanStop(area.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    minHeight: 40,
                    paddingHorizontal: 12,
                    backgroundColor: selected ? colors.primary : 'transparent',
                    opacity: pressed ? 0.76 : 1,
                  })}
                >
                  <Icon
                    name={selected ? 'check' : icon}
                    size={15}
                    color={selected ? colors.onPrimary : colors.onSurfaceVariant}
                  />
                  <Text
                    style={{
                      fontFamily: font.bodyBold,
                      fontSize: 12.5,
                      color: selected ? colors.onPrimary : colors.onSurface,
                    }}
                  >
                    {area.short ?? area.name}
                  </Text>
                </Pressable>
              </GlassView>
            );
          })}
        </View>
      </View>
    </CanopyScreen>
  );
}
