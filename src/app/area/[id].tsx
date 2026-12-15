import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { CanopyScreen } from '@/components/Header';
import { GlassView } from '@/components/Glass';
import { AppBackground } from '@/components/AppBackground';
import { HourlyBarChart, TrendAreaChart } from '@/components/Charts';
import { CheckInBar, CrowdGauge } from '@/components/CrowdVisuals';
import { Card, Icon, PrimaryButton, Segmented } from '@/components/ui';
import { BUSY_THRESHOLD, MODERATE_THRESHOLD, statusLabel, statusTone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

export default function AreaDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const {
    colors,
    theme,
    alerts,
    toggleAlert,
    plannedIds,
    togglePlanStop,
    selectArea,
    timeframe,
    setTimeframe,
    areas,
    lastUpdated,
    sendChat,
  } = useApp();
  const area = areas.find((a) => a.id === String(params.id ?? 'food-court')) ?? areas[0];
  const isWatched = alerts.includes(area.id);
  const inPlan = plannedIds.includes(area.id);
  const tone = statusTone(area.capacity);
  const series = timeframe === 'today' ? area.hourlyToday : area.hourlyWeekend;

  useEffect(() => {
    selectArea(area.id);
  }, [area.id, selectArea]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const askAboutArea = () => {
    sendChat(`How crowded is ${area.name} right now and when is the best time to visit?`);
    router.navigate('/(tabs)/assistant');
  };

  const verdictIcon =
    tone === 'closed'
      ? 'schedule'
      : tone === 'error'
        ? 'warning'
        : tone === 'tertiary'
          ? 'groups'
          : 'check-circle';
  const verdictBg =
    tone === 'closed'
      ? colors.surfaceContainerHigh
      : tone === 'error'
        ? colors.errorContainer
        : tone === 'tertiary'
          ? colors.tertiaryContainer
          : colors.secondaryContainer;
  const verdictFg =
    tone === 'closed'
      ? colors.onSurfaceVariant
      : tone === 'error'
        ? colors.onErrorContainer
        : tone === 'tertiary'
          ? colors.onTertiaryContainer
          : colors.onSecondaryContainer;
  const verdictTitle =
    area.capacity === 0
      ? 'Mall currently closed'
      : area.capacity < MODERATE_THRESHOLD
        ? 'Great time to visit now'
        : area.capacity >= BUSY_THRESHOLD
          ? `Busy — consider ${area.nextQuietWindow ?? area.quietWindow}`
          : 'Comfortable flow right now';

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <AppBackground />
      <CanopyScreen
        title={area.name}
        eyebrow={`${area.category} · ${area.location}`}
        collapsedBadge={
          area.capacity === 0
            ? `${area.location} · Closed`
            : `${area.capacity}% · ${statusLabel(area.capacity)}`
        }
        sideClearance={88}
        slide={false}
        bottomPadding={44}
        canopyLeft={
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
        canopyRight={
          <GlassView variant="dock" borderRadius={radius.full}>
            <Pressable
              onPress={() => toggleAlert(area.id)}
              accessibilityRole="button"
              accessibilityLabel={isWatched ? `Stop watching ${area.name}` : `Watch ${area.name}`}
              style={({ pressed }) => ({
                width: 38,
                height: 38,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isWatched ? colors.primary : 'transparent',
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Icon
                name={isWatched ? 'bookmark' : 'bookmark-border'}
                size={18}
                color={isWatched ? colors.onPrimary : colors.onSurface}
              />
            </Pressable>
          </GlassView>
        }
        canopyContent={
          <View style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <CrowdGauge capacity={area.capacity} size={136} />
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={{ fontFamily: font.bodyMedium, fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
                  Estimated people
                </Text>
                <Text
                  style={{
                    fontFamily: font.displayBold,
                    fontSize: 28,
                    lineHeight: 32,
                    color: '#FFFFFF',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  ~{area.people}
                </Text>
                <Text style={{ fontFamily: font.mono, fontSize: 11.5, color: '#ACF847' }}>
                  {area.capacity === 0 ? 'Opens 10 AM' : `~${area.waitMins ?? 1} min wait · ${area.trend}`}
                </Text>
                <Text style={{ fontFamily: font.body, fontSize: 11, color: 'rgba(255,255,255,0.72)' }}>
                  Updated {lastUpdated}
                </Text>
              </View>
            </View>

            <Text style={{ fontFamily: font.body, fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.86)' }}>
              {area.description}
            </Text>

            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <GlassView variant="hero" borderRadius={radius.md} style={{ flex: 1, padding: space.md }}>
                <View style={{ gap: 2 }}>
                  <Text style={{ fontFamily: font.bodyMedium, fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>
                    Peak window
                  </Text>
                  <Text style={{ fontFamily: font.display, fontSize: 14, color: '#FFFFFF' }}>
                    {area.peakWindow}
                  </Text>
                </View>
              </GlassView>
              <GlassView variant="hero" borderRadius={radius.md} style={{ flex: 1, padding: space.md }}>
                <View style={{ gap: 2 }}>
                  <Text style={{ fontFamily: font.bodyMedium, fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>
                    Best next window
                  </Text>
                  <Text style={{ fontFamily: font.display, fontSize: 14, color: '#ACF847' }}>
                    {area.nextQuietWindow ?? area.quietWindow}
                  </Text>
                </View>
              </GlassView>
            </View>

            <Pressable
              onPress={() => togglePlanStop(area.id)}
              accessibilityRole="button"
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                minHeight: 44,
                borderRadius: radius.full,
                backgroundColor: inPlan ? '#ACF847' : theme === 'dark' ? '#ACF847' : '#FFFFFF',
                opacity: pressed ? 0.82 : 1,
              })}
            >
              <Icon name={inPlan ? 'check' : 'add-location-alt'} size={17} color="#004A44" />
              <Text style={{ fontFamily: font.bodyBold, fontSize: 13.5, color: '#004A44' }}>
                {inPlan ? 'In Your Visit Plan' : 'Add to Visit Plan'}
              </Text>
            </Pressable>
          </View>
        }
      >
        {/* 1-Tap Community Crowd Check-In */}
        <CheckInBar areaId={area.id} areaName={area.short ?? area.name} zoneId={area.zoneId} />

        {/* Contextual Visit Verdict Banner */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: space.sm,
            padding: space.md,
            borderRadius: radius.lg,
            backgroundColor: verdictBg,
          }}
        >
          <Icon name={verdictIcon} size={20} color={verdictFg} style={{ marginTop: 1 }} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: font.display, fontSize: 14.5, color: verdictFg }}>
              {verdictTitle}
            </Text>
            <Text style={{ fontFamily: font.body, fontSize: 13, lineHeight: 18, color: verdictFg, opacity: 0.9 }}>
              {area.note}
            </Text>
          </View>
        </View>

        {/* Hourly Density Chart Card */}
        <Card style={{ gap: space.md }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: space.sm,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
              <Icon name="bar-chart" size={18} color={colors.primary} />
              <Text style={{ fontFamily: font.display, fontSize: 16, color: colors.onSurface }}>
                Hourly density
              </Text>
            </View>
            <Segmented
              options={[
                { value: 'today', label: 'Today' },
                { value: 'weekend', label: 'Weekend' },
              ]}
              value={timeframe}
              onChange={setTimeframe}
            />
          </View>
          <HourlyBarChart area={area} series={series} isToday={timeframe === 'today'} />
        </Card>

        {/* 6-Hour Trend Card */}
        <Card style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: font.display, fontSize: 16, color: colors.onSurface }}>
              6-hour trajectory
            </Text>
            <Text
              style={{
                fontFamily: font.mono,
                fontSize: 12,
                color:
                  (area.trendDelta ?? 0) > 0 && area.capacity >= BUSY_THRESHOLD
                    ? colors.error
                    : colors.primary,
                fontVariant: ['tabular-nums'],
              }}
            >
              {area.trend}
            </Text>
          </View>
          <TrendAreaChart area={area} />
        </Card>

        {/* Quick Actions */}
        <View style={{ gap: space.sm }}>
          <PrimaryButton
            label={`Ask Crowd AI about ${area.name}`}
            iconLeft="auto-awesome"
            onPress={askAboutArea}
          />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <GlassView variant="pill" borderRadius={radius.full} style={{ flex: 1 }}>
              <Pressable
                onPress={() =>
                  router.navigate({
                    pathname: '/(tabs)/floor-map',
                    params: {
                      floor: area.floor ?? 'gf',
                      zone: area.zoneId ?? 'northwest-entry',
                      focusAt: String(Date.now()),
                    },
                  })
                }
                accessibilityRole="button"
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  minHeight: 44,
                  paddingVertical: 10,
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <Icon name="map" size={17} color={colors.primary} />
                <Text style={{ fontFamily: font.bodyBold, fontSize: 13, color: colors.onSurface }}>
                  Floor Map
                </Text>
              </Pressable>
            </GlassView>
            <GlassView variant="pill" borderRadius={radius.full} style={{ flex: 1 }}>
              <Pressable
                onPress={() => router.navigate('/(tabs)/planner')}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  minHeight: 44,
                  paddingVertical: 10,
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <Icon name="alt-route" size={17} color={colors.primary} />
                <Text style={{ fontFamily: font.bodyBold, fontSize: 13, color: colors.onSurface }}>
                  Visit Planner
                </Text>
              </Pressable>
            </GlassView>
          </View>
        </View>
      </CanopyScreen>
    </View>
  );
}
