import React, { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { Circle, G, Polyline, Svg, Text as SvgText } from 'react-native-svg';
import { useApp } from '@/context/AppContext';
import {
  AndroidBlurTarget,
  GlassView,
  TabSlideView,
  useAndroidBlurTarget,
} from '@/components/Glass';
import { AppBackground } from '@/components/AppBackground';
import { Icon, IconName, StatusBadge, ThemeToggle } from '@/components/ui';
import { CheckInBar, FloorHeatmapOverlay, TimeTravelScrubber } from '@/components/CrowdVisuals';
import {
  FloorId,
  FLOOR_IMAGES,
  FLOORS,
  FloorZone,
  liveZone,
  toneFor,
  ZoneTone,
} from '@/data/floorMap';
import { statusLabel, statusTone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

const ZOOM_STEPS = [1, 1.4, 1.85] as const;

const LEGEND: { label: string; key: ZoneTone; icon: IconName }[] = [
  { label: 'Quiet', key: 'quiet', icon: 'check-circle' },
  { label: 'Moderate', key: 'mod', icon: 'groups' },
  { label: 'Busy', key: 'busy', icon: 'warning' },
];

export default function FloorMapScreen() {
  const {
    colors,
    theme,
    areas,
    pulse,
    sendChat,
    previewHour,
    setPreviewHour,
    isOpen,
    plannedIds,
    togglePlanStop,
    routePlan,
    checkIns,
  } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const isFocused = pathname.replace(/\/+$/, '') === '/floor-map';
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ floor?: string; zone?: string; focusAt?: string }>();

  const [floor, setFloor] = useState<FloorId>('gf');
  const [selectedId, setSelectedId] = useState<string>('south-dining');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewport, setViewport] = useState({ width: 390, height: 800 });
  const [zoomIdx, setZoomIdx] = useState(0);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showTimeTravel, setShowTimeTravel] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const [pulseAnim] = useState(() => new Animated.Value(0));
  const { setBlurTarget: setMapBlurTarget, blurTargetRef: mapBlurTargetRef } = useAndroidBlurTarget();
  const zoom = ZOOM_STEPS[zoomIdx];

  // Sync deep-link params from Planner or Area Detail
  const deepLinkKey = `${params.floor ?? ''}|${params.zone ?? ''}|${params.focusAt ?? ''}`;
  const [appliedDeepLinkKey, setAppliedDeepLinkKey] = useState('');
  if (deepLinkKey !== '||' && deepLinkKey !== appliedDeepLinkKey) {
    setAppliedDeepLinkKey(deepLinkKey);
    const targetFloor: FloorId =
      params.floor === 'gf' || params.floor === '2f' ? params.floor : floor;
    if (params.floor === 'gf' || params.floor === '2f') {
      setFloor(params.floor);
    }
    if (
      typeof params.zone === 'string' &&
      FLOORS[targetFloor].zones.some((z) => z.id === params.zone)
    ) {
      setSelectedId(params.zone);
    }
  }

  const data = FLOORS[floor];
  const zones = useMemo(
    () => data.zones.map((zone) => liveZone(zone, pulse.capacity, checkIns, areas)),
    [data.zones, pulse.capacity, checkIns, areas],
  );

  const floorRouteStops = useMemo(() => {
    const out: { step: number; zoneId: string; x: number; y: number; name: string }[] = [];
    routePlan.stops.forEach((stop, idx) => {
      if ((stop.area.floor ?? 'gf') !== floor) return;
      const match = zones.find((z) => z.id === stop.area.zoneId || z.areaId === stop.area.id);
      if (!match || out.some((o) => o.zoneId === match.id)) return;
      out.push({
        step: idx + 1,
        zoneId: match.id,
        x: match.anchorLeft,
        y: match.anchorTop,
        name: stop.area.short ?? stop.area.name,
      });
    });
    return out;
  }, [routePlan.stops, floor, zones]);

  const stepByZoneId = useMemo(() => {
    const map = new Map<string, number>();
    floorRouteStops.forEach((s) => map.set(s.zoneId, s.step));
    return map;
  }, [floorRouteStops]);

  const filteredZones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return zones;
    return zones.filter(
      (zone) =>
        zone.name.toLowerCase().includes(q) ||
        zone.short.toLowerCase().includes(q) ||
        zone.wing.toLowerCase().includes(q),
    );
  }, [zones, searchQuery]);

  const selectedIdx = Math.max(0, zones.findIndex((z) => z.id === selectedId));
  const selected = zones[selectedIdx] ?? zones[0];

  const toneColor = (tone: ZoneTone) =>
    tone === 'closed'
      ? colors.outline
      : tone === 'busy'
        ? colors.error
        : tone === 'mod'
          ? colors.tertiary
          : colors.secondary;

  const toneIcon = (tone: ZoneTone): IconName =>
    tone === 'closed'
      ? 'schedule'
      : tone === 'busy'
        ? 'warning'
        : tone === 'mod'
          ? 'groups'
          : 'check-circle';

  const selectedTone = toneFor(selected.pct);
  const selectedColor = toneColor(selectedTone);
  const selectedAreaId = selected.areaId ?? 'ground-floor';
  const selectedInPlan = plannedIds.includes(selectedAreaId);

  useEffect(() => {
    if (!isFocused) {
      pulseAnim.setValue(0);
      return;
    }
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (cancelled || reduced) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 1100,
              useNativeDriver: Platform.OS !== 'web',
            }),
            Animated.timing(pulseAnim, {
              toValue: 0,
              duration: 1100,
              useNativeDriver: Platform.OS !== 'web',
            }),
          ]),
        );
        loop.start();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [isFocused, pulseAnim]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const lower = query.trim().toLowerCase();
    if (!lower) return;
    const match = zones.find(
      (zone) =>
        zone.name.toLowerCase().includes(lower) ||
        zone.short.toLowerCase().includes(lower) ||
        zone.wing.toLowerCase().includes(lower),
    );
    if (match) setSelectedId(match.id);
  };

  const stepZone = (delta: -1 | 1) => {
    const nextIdx = (selectedIdx + delta + zones.length) % zones.length;
    setSelectedId(zones[nextIdx].id);
  };

  const askAiFor = (zone: FloorZone) => {
    sendChat(`How busy is ${zone.name} on the ${data.label} and when is the calmest window to visit?`);
    router.navigate('/(tabs)/assistant');
  };

  // Full-bleed edge-to-edge spatial map dimensions framed cleanly between floating top bar & bottom sheet
  const topInset = Math.max(insets.top, 8);
  const bottomDockClearance = Math.max(insets.bottom, 12) + 76;
  const topChromeH = topInset + 106;
  const bottomSheetPeekH = bottomDockClearance + 160;
  const availableH = Math.max(320, viewport.height - topChromeH - bottomSheetPeekH);
  const baseW = Math.min(Math.max(320, viewport.width - 16), Math.max(360, Math.round(availableH * 1.02)), 620);
  const baseH = Math.round(baseW * 1.04);
  const zoomedW = Math.round(baseW * zoom);
  const zoomedH = Math.round(baseH * zoom);

  const pulseScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.32] });
  const pulseOpacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  const previewLabel =
    previewHour != null
      ? `${previewHour % 12 || 12} ${previewHour >= 12 ? 'PM' : 'AM'}`
      : null;

  const renderMapCanvas = () => (
    <View
      style={{
        width: zoomedW,
        height: zoomedH,
        borderRadius: radius.xl,
        overflow: 'hidden',
        position: 'relative',
        borderWidth: 1,
        borderColor: theme === 'dark' ? 'rgba(163, 250, 239, 0.16)' : 'rgba(0, 92, 85, 0.12)',
        backgroundColor: theme === 'dark' ? '#131D18' : '#EEF5EE',
      }}
    >
      <Image
        source={FLOOR_IMAGES[floor]}
        style={{ width: zoomedW, height: zoomedH, opacity: theme === 'dark' ? 0.85 : 0.98 }}
        resizeMode="cover"
      />

      {theme === 'dark' ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(10, 16, 13, 0.14)',
          }}
        />
      ) : null}

      {showHeatmap ? (
        <FloorHeatmapOverlay
          zones={zones}
          selectedId={selected.id}
          colors={{
            error: colors.error,
            tertiary: colors.tertiary,
            secondary: colors.secondary,
            outline: colors.outline,
          }}
        />
      ) : null}

      {/* Planned Route Dashed Polyline & Step Nodes */}
      {floorRouteStops.length > 0 ? (
        <Svg
          width={zoomedW}
          height={zoomedH}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        >
          {floorRouteStops.length >= 2 ? (
            <G>
              <Polyline
                points={floorRouteStops.map((s) => `${s.x},${s.y}`).join(' ')}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={0.9}
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Polyline
                points={floorRouteStops.map((s) => `${s.x},${s.y}`).join(' ')}
                fill="none"
                stroke={colors.primary}
                strokeWidth={0.95}
                strokeDasharray="2.4 1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </G>
          ) : null}

          {floorRouteStops.map((s) => (
            <G key={`route-node-${s.zoneId}`}>
              <Circle cx={s.x} cy={s.y} r={2.2} fill={colors.primary} stroke="#FFFFFF" strokeWidth={0.5} />
              <SvgText x={s.x} y={s.y + 0.7} textAnchor="middle" fill="#FFFFFF" fontSize={2} fontWeight="700">
                {s.step}
              </SvgText>
            </G>
          ))}
        </Svg>
      ) : null}

      {/* Selected Zone Highlight */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: `${selected.left}%`,
          top: `${selected.top}%`,
          width: `${selected.width}%`,
          height: `${selected.height}%`,
          borderRadius: radius.md,
          borderWidth: 2,
          borderColor: selectedColor,
          backgroundColor: selectedColor,
          opacity: 0.14,
        }}
      />

      {/* Interactive Zone Pins */}
      {zones.map((zone) => {
        const tone = toneFor(zone.pct);
        const active = zone.id === selected.id;
        const color = toneColor(tone);
        const stepNum = stepByZoneId.get(zone.id);
        const markerEstWidth = Math.min(108, zoomedW * 0.28);
        const shiftX =
          zone.anchorLeft < 18
            ? -4
            : zone.anchorLeft > 78
              ? -Math.round(markerEstWidth * 0.84)
              : -Math.round(markerEstWidth * 0.45);
        const shiftY = zone.anchorTop < 10 ? 0 : zone.anchorTop > 88 ? -24 : -14;
        const dimmed =
          searchQuery.trim().length > 0 && !filteredZones.some((f) => f.id === zone.id);

        return (
          <View
            key={zone.id}
            style={{
              position: 'absolute',
              left: `${zone.anchorLeft}%`,
              top: `${zone.anchorTop}%`,
              zIndex: active ? 15 : stepNum ? 11 : 4,
              transform: [{ translateX: shiftX }, { translateY: shiftY }] as const,
            }}
          >
            {active ? (
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  inset: -4,
                  borderRadius: radius.full,
                  borderWidth: 2,
                  borderColor: colors.primary,
                  opacity: pulseOpacity,
                  transform: [{ scale: pulseScale }],
                }}
              />
            ) : null}
            <Pressable
              onPress={() => setSelectedId(zone.id)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${zone.name}, ${zone.pct} percent, ~${zone.waitMins ?? 0} min wait`}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: active ? 9 : 7,
                paddingVertical: active ? 5 : 4,
                borderRadius: radius.full,
                backgroundColor: active
                  ? colors.primary
                  : theme === 'dark'
                    ? 'rgba(18, 25, 21, 0.84)'
                    : 'rgba(255, 255, 255, 0.88)',
                borderWidth: active ? 2 : 1.5,
                borderColor: active ? colors.onPrimary : stepNum ? colors.primary : color,
                opacity: dimmed ? 0.32 : pressed ? 0.8 : 1,
                ...(Platform.OS === 'web'
                  ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as any)
                  : {}),
              })}
            >
              {stepNum ? (
                <View
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: active
                      ? theme === 'dark'
                        ? '#003733'
                        : '#ACF847'
                      : colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: font.mono,
                      fontSize: 9.5,
                      color: active
                        ? theme === 'dark'
                          ? '#ACF847'
                          : '#004A44'
                        : colors.onPrimary,
                    }}
                  >
                    {stepNum}
                  </Text>
                </View>
              ) : (
                <Icon
                  name={toneIcon(tone)}
                  size={12}
                  color={active ? colors.onPrimary : color}
                />
              )}
              <Text
                style={{
                  fontFamily: font.bodyBold,
                  fontSize: 10.5,
                  color: active ? colors.onPrimary : colors.onSurface,
                }}
                numberOfLines={1}
              >
                {zone.short}
              </Text>
              <Text
                style={{
                  fontFamily: font.mono,
                  fontSize: 10,
                  color: active
                    ? theme === 'dark'
                      ? '#003733'
                      : '#ACF847'
                    : color,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {zone.pct === 0 ? 'Off' : `~${zone.waitMins ?? 0}m`}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );

  return (
    <TabSlideView>
      <View
        onLayout={(e) =>
          setViewport({
            width: Math.round(e.nativeEvent.layout.width),
            height: Math.round(e.nativeEvent.layout.height),
          })
        }
        style={{ flex: 1, position: 'relative', backgroundColor: 'transparent' }}
      >
        {/* Full-Screen Edge-to-Edge Interactive Floor Map Viewport (Android BlurTarget for live frosted chrome) */}
        <AndroidBlurTarget
          targetRef={setMapBlurTarget}
          style={{
            flex: 1,
            backgroundColor: Platform.OS === 'android' ? colors.surface : 'transparent',
          }}
        >
          {Platform.OS === 'android' ? <AppBackground /> : null}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: topChromeH + (showTimeTravel ? 114 : 6),
              paddingBottom: bottomSheetPeekH + (sheetExpanded ? 190 : 12),
              alignItems: 'center',
              minHeight: viewport.height,
            }}
          >
            {zoom > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                nestedScrollEnabled
                contentContainerStyle={{ paddingHorizontal: space.md }}
              >
                {renderMapCanvas()}
              </ScrollView>
            ) : (
              renderMapCanvas()
            )}
          </ScrollView>
        </AndroidBlurTarget>

        {/* FLOATING TOP FROSTED COMMAND CLUSTER (Apple Maps / Grab Style) */}
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: topInset + 6,
            left: space.md,
            right: space.md,
            zIndex: 30,
            alignItems: 'center',
          }}
        >
          <View style={{ width: '100%', maxWidth: 680, gap: 8 }}>
            {/* Row 1: Frosted Search Pill + Time Travel Orb + Theme Orb */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <GlassView variant="dock" borderRadius={radius.full} blurTarget={mapBlurTargetRef} style={{ flex: 1 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingLeft: 14,
                    paddingRight: 6,
                    height: 38,
                    gap: 8,
                  }}
                >
                  <Icon name="search" size={18} color={colors.primary} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={handleSearch}
                    placeholder={`Search ${data.label}...`}
                    placeholderTextColor={colors.onSurfacePlaceholder}
                    accessibilityLabel="Search floor zones"
                    returnKeyType="search"
                    style={{
                      flex: 1,
                      fontFamily: font.body,
                      fontSize: 14,
                      color: colors.onSurface,
                      paddingVertical: 6,
                    }}
                  />
                  {searchQuery ? (
                    <Pressable
                      onPress={() => setSearchQuery('')}
                      accessibilityRole="button"
                      accessibilityLabel="Clear search"
                      hitSlop={6}
                      style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Icon name="close" size={16} color={colors.onSurfaceVariant} />
                    </Pressable>
                  ) : null}
                </View>
              </GlassView>

              <GlassView variant="dock" borderRadius={radius.full} blurTarget={mapBlurTargetRef}>
                <Pressable
                  onPress={() => setShowTimeTravel((v) => !v)}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle time travel scrubber"
                  accessibilityState={{ selected: showTimeTravel || previewHour != null }}
                  style={({ pressed }) => ({
                    width: 36,
                    height: 36,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor:
                      showTimeTravel || previewHour != null ? colors.primary : 'transparent',
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Icon
                    name="schedule"
                    size={19}
                    color={showTimeTravel || previewHour != null ? colors.onPrimary : colors.onSurface}
                  />
                </Pressable>
              </GlassView>

              <ThemeToggle blurTarget={mapBlurTargetRef} />
            </View>

            {/* Row 2: Floating Frosted Floor Switcher, Route Badge, Heat & Zoom Controls */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                flexWrap: 'wrap',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <GlassView variant="dock" borderRadius={radius.full} blurTarget={mapBlurTargetRef}>
                  <View style={{ flexDirection: 'row', padding: 3 }}>
                    {(['gf', '2f'] as FloorId[]).map((id) => {
                      const active = floor === id;
                      return (
                        <Pressable
                          key={id}
                          onPress={() => {
                            setFloor(id);
                            if (FLOORS[id].zones[0]) {
                              setSelectedId(FLOORS[id].zones[0].id);
                            }
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={{
                            paddingHorizontal: 13,
                            height: 30,
                            borderRadius: radius.full,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: active ? colors.primary : 'transparent',
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: font.bodyBold,
                              fontSize: 12,
                              color: active ? colors.onPrimary : colors.onSurface,
                            }}
                          >
                            {id === 'gf' ? 'G/F' : '2/F'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </GlassView>

                <GlassView variant="dock" borderRadius={radius.full} blurTarget={mapBlurTargetRef}>
                  <Pressable
                    onPress={() => router.navigate('/(tabs)/planner')}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      height: 36,
                      paddingHorizontal: 11,
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Icon name="alt-route" size={14} color={colors.primary} />
                    <Text style={{ fontFamily: font.bodyBold, fontSize: 11.5, color: colors.onSurface }}>
                      {floorRouteStops.length > 0
                        ? `${floorRouteStops.length} stop${floorRouteStops.length === 1 ? '' : 's'}`
                        : 'Plan'}
                    </Text>
                  </Pressable>
                </GlassView>

                {previewLabel ? (
                  <GlassView variant="dock" borderRadius={radius.full} blurTarget={mapBlurTargetRef}>
                    <Pressable
                      onPress={() => setPreviewHour(null)}
                      accessibilityRole="button"
                      accessibilityLabel={`Reset ${previewLabel} preview`}
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        height: 36,
                        paddingHorizontal: 10,
                        opacity: pressed ? 0.72 : 1,
                      })}
                    >
                      <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.tertiary }}>
                        {previewLabel} ×
                      </Text>
                    </Pressable>
                  </GlassView>
                ) : !isOpen ? (
                  <GlassView variant="dock" borderRadius={radius.full} blurTarget={mapBlurTargetRef}>
                    <Pressable
                      onPress={() => setPreviewHour(14)}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        height: 36,
                        paddingHorizontal: 11,
                        backgroundColor: colors.primary,
                        opacity: pressed ? 0.8 : 1,
                      })}
                    >
                      <Icon name="wb-sunny" size={13} color={colors.onPrimary} />
                      <Text style={{ fontFamily: font.bodyBold, fontSize: 11.5, color: colors.onPrimary }}>
                        2 PM
                      </Text>
                    </Pressable>
                  </GlassView>
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <GlassView variant="dock" borderRadius={radius.full} blurTarget={mapBlurTargetRef}>
                  <Pressable
                    onPress={() => setShowHeatmap((v) => !v)}
                    accessibilityRole="button"
                    accessibilityLabel={showHeatmap ? 'Hide heatmap overlay' : 'Show heatmap overlay'}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      height: 36,
                      paddingHorizontal: 10,
                      backgroundColor: showHeatmap ? colors.primary : 'transparent',
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Icon
                      name="blur-on"
                      size={15}
                      color={showHeatmap ? colors.onPrimary : colors.onSurface}
                    />
                    <Text
                      style={{
                        fontFamily: font.bodyBold,
                        fontSize: 11,
                        color: showHeatmap ? colors.onPrimary : colors.onSurface,
                      }}
                    >
                      Heat
                    </Text>
                  </Pressable>
                </GlassView>

                <GlassView variant="dock" borderRadius={radius.full} blurTarget={mapBlurTargetRef}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', height: 36 }}>
                    <Pressable
                      onPress={() => setZoomIdx((i) => Math.max(0, i - 1))}
                      disabled={zoomIdx <= 0}
                      accessibilityRole="button"
                      accessibilityLabel="Zoom out floor map"
                      style={{
                        width: 30,
                        height: 36,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: zoomIdx <= 0 ? 0.35 : 1,
                      }}
                    >
                      <Icon name="remove" size={15} color={colors.onSurface} />
                    </Pressable>
                    <Pressable
                      onPress={() => setZoomIdx(0)}
                      accessibilityRole="button"
                      accessibilityLabel="Reset floor map zoom"
                      style={{ paddingHorizontal: 4, height: 36, justifyContent: 'center' }}
                    >
                      <Text style={{ fontFamily: font.mono, fontSize: 10.5, color: colors.primary }}>
                        {zoom.toFixed(1)}×
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setZoomIdx((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
                      disabled={zoomIdx >= ZOOM_STEPS.length - 1}
                      accessibilityRole="button"
                      accessibilityLabel="Zoom in floor map"
                      style={{
                        width: 30,
                        height: 36,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: zoomIdx >= ZOOM_STEPS.length - 1 ? 0.35 : 1,
                      }}
                    >
                      <Icon name="add" size={15} color={colors.onSurface} />
                    </Pressable>
                  </View>
                </GlassView>
              </View>
            </View>

            {/* Optional Expandable Time Travel Scrubber */}
            {showTimeTravel ? <TimeTravelScrubber compact /> : null}
          </View>
        </View>

        {/* FLOATING FROSTED BOTTOM PULL-UP ZONE SHEET (Apple Maps Style) */}
        {selected ? (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              bottom: bottomDockClearance,
              left: space.md,
              right: space.md,
              zIndex: 30,
              alignItems: 'center',
            }}
          >
            <GlassView
              variant="dock"
              borderRadius={26}
              blurTarget={mapBlurTargetRef}
              style={{ width: '100%', maxWidth: 680 }}
            >
              <View style={{ paddingHorizontal: space.md, paddingTop: 8, paddingBottom: space.md, gap: 10 }}>
                {/* Drag-Handle + Toggleable Peek Header */}
                <Pressable
                  onPress={() => setSheetExpanded((v) => !v)}
                  accessibilityRole="button"
                  accessibilityLabel={sheetExpanded ? 'Collapse zone details' : 'Expand zone details'}
                  style={{ gap: 8 }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: colors.outlineVariant,
                      alignSelf: 'center',
                    }}
                  />

                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <StatusBadge tone={statusTone(selected.pct)} label={statusLabel(selected.pct)} small />
                        {selected.hasCheckIn ? (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 3,
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                              borderRadius: radius.full,
                              backgroundColor: colors.primaryContainer,
                            }}
                          >
                            <Icon name="verified" size={11} color={colors.onPrimaryContainer} />
                            <Text style={{ fontFamily: font.bodyBold, fontSize: 10, color: colors.onPrimaryContainer }}>
                              Updated
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text
                        style={{ fontFamily: font.displayBold, fontSize: 16.5, color: colors.onSurface }}
                        numberOfLines={1}
                      >
                        {selected.name}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text
                          style={{
                            fontFamily: font.displayBold,
                            fontSize: 22,
                            color: selectedColor,
                            fontVariant: ['tabular-nums'],
                            lineHeight: 25,
                          }}
                        >
                          {selected.pct === 0 ? 'Closed' : `~${selected.waitMins ?? 0}m`}
                        </Text>
                        <Text style={{ fontFamily: font.mono, fontSize: 10.5, color: colors.onSurfaceVariant }}>
                          {selected.pct === 0 ? '10 AM' : `${selected.pct}% full`}
                        </Text>
                      </View>
                      <View
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 15,
                          backgroundColor: colors.surfaceContainerLow,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon
                          name={sheetExpanded ? 'expand-more' : 'expand-less'}
                          size={20}
                          color={colors.onSurface}
                        />
                      </View>
                    </View>
                  </View>
                </Pressable>

                {/* Quick Action Bar (always visible in peek & expanded modes) */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Pressable
                    onPress={() => togglePlanStop(selectedAreaId)}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      flex: 1,
                      minHeight: 38,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      paddingHorizontal: 12,
                      borderRadius: radius.full,
                      backgroundColor: selectedInPlan ? colors.secondaryContainer : colors.primary,
                      opacity: pressed ? 0.78 : 1,
                    })}
                  >
                    <Icon
                      name={selectedInPlan ? 'check' : 'add-location-alt'}
                      size={16}
                      color={selectedInPlan ? colors.onSecondaryContainer : colors.onPrimary}
                    />
                    <Text
                      style={{
                        fontFamily: font.bodyBold,
                        fontSize: 12.5,
                        color: selectedInPlan ? colors.onSecondaryContainer : colors.onPrimary,
                      }}
                    >
                      {selectedInPlan ? 'In Plan' : 'Add to Plan'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => router.push({ pathname: '/area/[id]', params: { id: selectedAreaId } })}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      minHeight: 38,
                      paddingHorizontal: 12,
                      borderRadius: radius.full,
                      backgroundColor: colors.surfaceContainerLow,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Icon name="insights" size={15} color={colors.onSurface} />
                    <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface }}>
                      Info
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => askAiFor(selected)}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      minHeight: 38,
                      paddingHorizontal: 11,
                      borderRadius: radius.full,
                      backgroundColor: colors.surfaceContainerLow,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Icon name="auto-awesome" size={15} color={colors.primary} />
                    <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface }}>
                      AI
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => stepZone(-1)}
                    accessibilityRole="button"
                    accessibilityLabel="Previous zone"
                    style={({ pressed }) => ({
                      width: 34,
                      height: 38,
                      borderRadius: radius.full,
                      backgroundColor: colors.surfaceContainerLow,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    <Icon name="chevron-left" size={18} color={colors.onSurface} />
                  </Pressable>

                  <Pressable
                    onPress={() => stepZone(1)}
                    accessibilityRole="button"
                    accessibilityLabel="Next zone"
                    style={({ pressed }) => ({
                      width: 34,
                      height: 38,
                      borderRadius: radius.full,
                      backgroundColor: colors.surfaceContainerLow,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    <Icon name="chevron-right" size={18} color={colors.onSurface} />
                  </Pressable>
                </View>

                {/* Expanded Drawer Details: Metrics, Guidance Tip, 1-Tap Check-In & Legend */}
                {sheetExpanded ? (
                  <View style={{ gap: 10, paddingTop: 4 }}>
                    <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
                      {selected.wing}
                    </Text>

                    <View style={{ flexDirection: 'row', gap: space.xs }}>
                      {[
                        { label: 'Est. People', value: selected.pct === 0 ? '0' : `~${selected.people}` },
                        { label: 'Flow', value: selected.flow },
                        { label: 'Avg Stay', value: selected.dwell },
                      ].map((m) => (
                        <View
                          key={m.label}
                          style={{
                            flex: 1,
                            backgroundColor: colors.surfaceContainerLow,
                            borderRadius: radius.md,
                            paddingVertical: 8,
                            paddingHorizontal: 10,
                            gap: 1,
                          }}
                        >
                          <Text style={{ fontFamily: font.body, fontSize: 10.5, color: colors.onSurfaceVariant }}>
                            {m.label}
                          </Text>
                          <Text style={{ fontFamily: font.mono, fontSize: 13, color: colors.onSurface }}>
                            {m.value}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <Text style={{ fontFamily: font.body, fontSize: 12.5, lineHeight: 18, color: colors.onSurfaceVariant }}>
                      {selected.tip}
                    </Text>

                    <CheckInBar areaId={selectedAreaId} areaName={selected.short} zoneId={selected.id} />

                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                        {LEGEND.map((item) => (
                          <View key={item.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                            <Icon name={item.icon} size={12} color={toneColor(item.key)} />
                            <Text style={{ fontFamily: font.bodyBold, fontSize: 10.5, color: colors.onSurfaceVariant }}>
                              {item.label}
                            </Text>
                          </View>
                        ))}
                      </View>
                      <Text style={{ fontFamily: font.mono, fontSize: 10, color: colors.outline }}>
                        {selectedIdx + 1}/{zones.length}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </View>
            </GlassView>
          </View>
        ) : null}
      </View>
    </TabSlideView>
  );
}
