import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { CanopyScreen } from '@/components/Header';
import { GlassView } from '@/components/Glass';
import { CATEGORY_ICONS } from '@/components/AreaCard';
import { Icon, StatusBadge } from '@/components/ui';
import { CrowdGauge } from '@/components/CrowdVisuals';
import {
  Area,
  BUSY_THRESHOLD,
  busiestOf,
  MALL,
  MODERATE_THRESHOLD,
  quietestOf,
  statusLabel,
  statusTone,
} from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

function friendlyVerdict(capacity: number): { title: string; subtitle: string } {
  if (capacity <= 0) {
    return {
      title: 'Opens at 10 AM',
      subtitle: 'Mall hours: 10 AM – 9 PM',
    };
  }
  if (capacity < MODERATE_THRESHOLD) {
    return {
      title: 'Good time to go',
      subtitle: 'Light crowds and minimal wait',
    };
  }
  if (capacity < BUSY_THRESHOLD) {
    return {
      title: 'Steady flow',
      subtitle: 'Comfortable with short lines',
    };
  }
  return {
    title: 'Expect queues',
    subtitle: 'Peak traffic across main areas',
  };
}

export default function LiveScreen() {
  const {
    colors,
    theme,
    areas,
    pulse,
    previewHour,
    setPreviewHour,
    isOpen,
    routePlan,
  } = useApp();
  const router = useRouter();

  const quietest = quietestOf(areas);
  const busiest = busiestOf(areas);
  const popularAreas = [...areas].sort((a, b) => b.capacity - a.capacity).slice(0, 3);
  const verdict = friendlyVerdict(pulse.capacity);

  const openArea = (area: Area) => {
    router.push({ pathname: '/area/[id]', params: { id: area.id } });
  };

  return (
    <CanopyScreen
      title={MALL.name}
      showBrand
      collapsedBadge={pulse.capacity === 0 ? 'Closed · Opens 10 AM' : `${pulse.capacity}% · ${statusLabel(pulse.capacity)}`}
      overlap
      canopyContent={
        <View style={{ gap: space.md }}>
          {/* Radial Gauge + Plain-English Verdict integrated directly into full-bleed canopy */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <CrowdGauge capacity={pulse.capacity} size={136} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text
                style={{
                  fontFamily: font.displayBold,
                  fontSize: 22,
                  lineHeight: 27,
                  color: '#FFFFFF',
                  letterSpacing: -0.4,
                }}
              >
                {verdict.title}
              </Text>
              <Text
                style={{
                  fontFamily: font.body,
                  fontSize: 13,
                  lineHeight: 18,
                  color: 'rgba(255,255,255,0.82)',
                }}
              >
                {pulse.capacity > 0
                  ? `~${pulse.people} people · ${verdict.subtitle}`
                  : verdict.subtitle}
              </Text>

              {!isOpen && previewHour == null ? (
                <View style={{ alignSelf: 'flex-start', marginTop: 6 }}>
                  <GlassView variant="hero" borderRadius={radius.full}>
                    <Pressable
                      onPress={() => setPreviewHour(14)}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        minHeight: 34,
                        paddingHorizontal: 12,
                        opacity: pressed ? 0.78 : 1,
                      })}
                    >
                      <Icon name="wb-sunny" size={14} color="#ACF847" />
                      <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: '#FFFFFF' }}>
                        Preview daytime
                      </Text>
                    </Pressable>
                  </GlassView>
                </View>
              ) : null}
            </View>
          </View>

          {/* Single Frosted Peak / Best Summary Bar */}
          <GlassView variant="hero" borderRadius={radius.md}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: space.md,
                paddingVertical: 10,
                gap: space.sm,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.body, fontSize: 11, color: 'rgba(255,255,255,0.72)' }}>
                  Best time
                </Text>
                <Text
                  style={{ fontFamily: font.bodyBold, fontSize: 13.5, color: '#ACF847' }}
                  numberOfLines={1}
                >
                  {isOpen ? pulse.nextQuietWindow : pulse.quietWindow}
                </Text>
              </View>
              <View style={{ width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.18)' }} />
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: font.body, fontSize: 11, color: 'rgba(255,255,255,0.72)' }}>
                  Busiest hours
                </Text>
                <Text
                  style={{ fontFamily: font.bodyBold, fontSize: 13.5, color: '#FFFFFF' }}
                  numberOfLines={1}
                >
                  {pulse.peakWindow}
                </Text>
              </View>
            </View>
          </GlassView>

          {/* Primary Action CTA */}
          <Pressable
            onPress={() => router.navigate('/(tabs)/floor-map')}
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.sm,
              minHeight: 46,
              paddingHorizontal: space.lg,
              borderRadius: radius.full,
              backgroundColor: theme === 'dark' ? '#ACF847' : '#FFFFFF',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Icon name="map" size={18} color="#004A44" />
            <Text style={{ fontFamily: font.bodyBold, fontSize: 14, color: '#004A44' }}>
              Open Floor Map
            </Text>
            <Icon name="arrow-forward" size={17} color="#004A44" />
          </Pressable>
        </View>
      }
    >
      {/* Frosted Visit Plan Shortcut floating cleanly out from canopy edge */}
      {routePlan.stops.length > 0 ? (
        <GlassView variant="surface" borderRadius={radius.xl}>
          <Pressable
            onPress={() => router.navigate('/(tabs)/planner')}
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: space.md,
              paddingVertical: 14,
              gap: space.sm,
              opacity: pressed ? 0.78 : 1,
            })}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: colors.primaryContainer,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="alt-route" size={19} color={colors.onPrimaryContainer} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.bodyBold, fontSize: 14.5, color: colors.onSurface }}>
                  Your Visit Plan
                </Text>
                <Text
                  style={{
                    fontFamily: font.body,
                    fontSize: 12.5,
                    color: colors.onSurfaceVariant,
                    fontVariant: ['tabular-nums'],
                  }}
                  numberOfLines={1}
                >
                  {routePlan.stops.length} stops · ~{routePlan.totalWaitMins}m total wait
                </Text>
              </View>
            </View>
            <Icon name="chevron-right" size={20} color={colors.onSurfaceVariant} />
          </Pressable>
        </GlassView>
      ) : null}

      {/* Section 1: At a Glance */}
      <View style={{ gap: space.sm }}>
        <Text style={{ fontFamily: font.display, fontSize: 18, color: colors.onSurface }}>
          At a glance
        </Text>

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <GlassView variant="surface" borderRadius={radius.lg} style={{ flex: 1, minWidth: 145 }}>
            <Pressable
              onPress={() => openArea(quietest)}
              accessibilityRole="button"
              accessibilityLabel={`Quietest now: ${quietest.name}`}
              style={({ pressed }) => ({
                padding: space.md,
                gap: 5,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurfaceVariant }}>
                  Quietest now
                </Text>
                <Icon name="check-circle" size={15} color={colors.secondary} />
              </View>
              <Text
                style={{ fontFamily: font.display, fontSize: 15, color: colors.onSurface, lineHeight: 20 }}
                numberOfLines={2}
              >
                {quietest.name}
              </Text>
              <Text
                style={{
                  fontFamily: font.mono,
                  fontSize: 12.5,
                  color: colors.primary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {quietest.capacity === 0 ? 'Opens 10 AM' : `~${quietest.waitMins ?? 1}m wait · ${quietest.capacity}%`}
              </Text>
            </Pressable>
          </GlassView>

          <GlassView variant="surface" borderRadius={radius.lg} style={{ flex: 1, minWidth: 145 }}>
            <Pressable
              onPress={() => openArea(busiest)}
              accessibilityRole="button"
              accessibilityLabel={`Busiest now: ${busiest.name}`}
              style={({ pressed }) => ({
                padding: space.md,
                gap: 5,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurfaceVariant }}>
                  Busiest now
                </Text>
                <Icon name="warning" size={15} color={colors.error} />
              </View>
              <Text
                style={{ fontFamily: font.display, fontSize: 15, color: colors.onSurface, lineHeight: 20 }}
                numberOfLines={2}
              >
                {busiest.name}
              </Text>
              <Text
                style={{
                  fontFamily: font.mono,
                  fontSize: 12.5,
                  color: colors.error,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {busiest.capacity === 0 ? 'Opens 10 AM' : `~${busiest.waitMins ?? 1}m wait · ${busiest.capacity}%`}
              </Text>
            </Pressable>
          </GlassView>
        </View>
      </View>

      {/* Section 2: Popular Spots (Top 3 unified frosted list) */}
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
          <Text style={{ fontFamily: font.display, fontSize: 18, color: colors.onSurface }}>
            Popular spots
          </Text>
          <Pressable
            onPress={() => router.navigate('/(tabs)/planner')}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 3,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text style={{ fontFamily: font.bodyBold, fontSize: 12.5, color: colors.primary }}>
              Plan visit
            </Text>
            <Icon name="arrow-forward" size={14} color={colors.primary} />
          </Pressable>
        </View>

        <GlassView variant="surface" borderRadius={radius.xl}>
          {popularAreas.map((area, idx) => {
            const tone = statusTone(area.capacity);
            const icon = CATEGORY_ICONS[area.category] ?? 'apartment';
            return (
              <Pressable
                key={area.id}
                onPress={() => openArea(area)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${area.name}, ${statusLabel(area.capacity)}`}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: space.md,
                  paddingVertical: 14,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor:
                    theme === 'dark' ? 'rgba(163, 250, 239, 0.12)' : 'rgba(0, 92, 85, 0.09)',
                  gap: space.sm,
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 11,
                      backgroundColor: colors.primaryContainer,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name={icon} size={18} color={colors.onPrimaryContainer} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{ fontFamily: font.bodyBold, fontSize: 14.5, color: colors.onSurface }}
                      numberOfLines={1}
                    >
                      {area.name}
                    </Text>
                    <Text
                      style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}
                      numberOfLines={1}
                    >
                      {area.capacity === 0
                        ? 'Opens at 10 AM'
                        : `~${area.waitMins ?? 1} min wait · ${(area.floor ?? 'gf') === 'gf' ? 'G/F' : '2/F'}`}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <StatusBadge tone={tone} label={statusLabel(area.capacity)} small />
                  <Icon name="chevron-right" size={18} color={colors.onSurfaceVariant} />
                </View>
              </Pressable>
            );
          })}
        </GlassView>
      </View>
    </CanopyScreen>
  );
}
