import React, { useEffect, useId, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  Polyline,
  RadialGradient,
  Stop,
  Svg,
} from 'react-native-svg';
import { CHECKIN_COOLDOWN_MS, useApp } from '@/context/AppContext';
import {
  Area,
  BUSY_THRESHOLD,
  HOURS,
  MODERATE_THRESHOLD,
  SCRUBBER_CURVE,
  statusLabel,
  statusTone,
  TRIP_INTENTS,
} from '@/data/areas';
import { FloorZone, toneFor } from '@/data/floorMap';
import { font, radius, space } from '@/theme/colors';
import { Icon } from '@/components/ui';
import { GlassView } from '@/components/Glass';

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

/** Signature semicircular SVG radial gauge designed for the deep emerald hero surface. */
export const CrowdGauge = React.memo(function CrowdGauge({
  capacity,
  size = 152,
}: {
  capacity: number;
  size?: number;
}) {
  const stroke = 11;
  const cx = size / 2;
  const cy = size * 0.56;
  const r = size * 0.42;
  const startAngle = -115;
  const endAngle = 115;
  const totalSweep = endAngle - startAngle;
  const clamped = Math.max(0, Math.min(100, capacity));
  const progressAngle = startAngle + (totalSweep * Math.max(clamped, 2)) / 100;

  const arcColor =
    clamped <= 0
      ? '#94A8A4'
      : clamped >= BUSY_THRESHOLD
        ? '#FF8A80'
        : clamped >= MODERATE_THRESHOLD
          ? '#F6B46A'
          : '#ACF847';

  const trackPath = describeArc(cx, cy, r, startAngle, endAngle);
  const valuePath = describeArc(cx, cy, r, startAngle, progressAngle);
  const endPoint = polarToCartesian(cx, cy, r, progressAngle);
  const height = Math.round(size * 0.74);

  return (
    <View style={{ width: size, height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={height} viewBox={`0 0 ${size} ${height}`}>
        <Path
          d={trackPath}
          stroke="rgba(255,255,255,0.18)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
        />
        {clamped > 0 ? (
          <>
            <Path
              d={valuePath}
              stroke={arcColor}
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={endPoint.x} cy={endPoint.y} r={7.5} fill={arcColor} fillOpacity={0.28} />
            <Circle cx={endPoint.x} cy={endPoint.y} r={4} fill="#FFFFFF" />
          </>
        ) : null}
      </Svg>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 4,
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            fontFamily: font.displayBold,
            fontSize: 36,
            lineHeight: 40,
            color: '#FFFFFF',
            fontVariant: ['tabular-nums'],
          }}
        >
          {capacity}%
        </Text>
        <Text
          style={{
            fontFamily: font.bodyBold,
            fontSize: 11,
            color: arcColor,
            letterSpacing: 0.4,
            textTransform: 'uppercase',
            marginTop: 1,
          }}
        >
          {statusLabel(capacity)}
        </Text>
      </View>
    </View>
  );
});

/** Compact inline 6-hour sparkline for AreaCards, Bento tiles, and comparison cards. */
export const MiniSparkline = React.memo(function MiniSparkline({
  series,
  color,
  width = 64,
  height = 24,
  idSuffix = 'spark',
}: {
  series: number[];
  color: string;
  width?: number;
  height?: number;
  idSuffix?: string;
}) {
  if (!series || series.length < 2) return null;
  const padX = 3;
  const padY = 4;
  const w = width - padX * 2;
  const h = height - padY * 2;
  const min = Math.min(...series, 10);
  const max = Math.max(...series, 65);
  const span = Math.max(10, max - min);
  const stepX = w / (series.length - 1);

  const pts = series.map((val, idx) => ({
    x: padX + idx * stepX,
    y: padY + h - ((val - min) / span) * h,
  }));
  const line = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const fill = `${padX},${height - padY} ${line} ${padX + w},${height - padY}`;
  const last = pts[pts.length - 1];
  const gradId = `sp-${idSuffix.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.28" />
          <Stop offset="1" stopColor={color} stopOpacity="0.02" />
        </LinearGradient>
      </Defs>
      <Polygon points={fill} fill={`url(#${gradId})`} />
      <Polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={last.x} cy={last.y} r={2.4} fill={color} />
    </Svg>
  );
});

/** Interactive 10 AM -> 9 PM Time Travel scrubber synced across Overview & Floor Map. */
export function TimeTravelScrubber({ compact = false }: { compact?: boolean }) {
  const { colors, previewHour, setPreviewHour, realHourIdx } = useApp();
  const activeIdx = previewHour != null ? previewHour - 10 : realHourIdx;
  const isPreviewing = previewHour != null;

  const formatHourTitle = (idx: number) => {
    if (idx < 0 || idx >= HOURS.length) return 'Closed';
    const raw = HOURS[idx];
    const num = parseInt(raw, 10);
    return `${num}:00 ${raw.endsWith('A') ? 'AM' : 'PM'}`;
  };

  return (
    <GlassView
      variant="surface"
      borderRadius={radius.lg}
      style={{
        padding: compact ? space.md : space.lg,
        borderColor: isPreviewing ? colors.primary : undefined,
        gap: space.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
          <View
            style={{
              width: 26,
              height: 26,
              borderRadius: 13,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isPreviewing ? colors.primary : colors.primaryContainer,
            }}
          >
            <Icon
              name="schedule"
              size={15}
              color={isPreviewing ? colors.onPrimary : colors.onPrimaryContainer}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.display, fontSize: 14, color: colors.onSurface }}>
              {isPreviewing ? `Previewing ${formatHourTitle(activeIdx)}` : 'Time travel'}
            </Text>
            <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }} numberOfLines={1}>
              {isPreviewing
                ? 'Live counts & map reflect this hour'
                : 'Tap any hour to preview crowd density'}
            </Text>
          </View>
        </View>

        {isPreviewing ? (
          <Pressable
            onPress={() => setPreviewHour(null)}
            accessibilityRole="button"
            accessibilityLabel="Return to current time"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: radius.full,
              backgroundColor: colors.primary,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Icon name="history" size={13} color={colors.onPrimary} />
            <Text style={{ fontFamily: font.bodyBold, fontSize: 11, color: colors.onPrimary }}>
              Back to now
            </Text>
          </Pressable>
        ) : (
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: radius.full,
              backgroundColor: colors.surfaceContainerLow,
            }}
          >
            <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>
              10A–9P
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6, paddingVertical: 2 }}
      >
        {HOURS.map((label, idx) => {
          const hour = 10 + idx;
          const level = SCRUBBER_CURVE[idx] ?? 30;
          const isRealNow = idx === realHourIdx;
          const isSelected = idx === activeIdx;
          const barColor =
            level >= BUSY_THRESHOLD
              ? colors.error
              : level >= MODERATE_THRESHOLD
                ? colors.tertiary
                : colors.secondary;
          const barHeight = Math.max(6, Math.round((level / 65) * 20));

          return (
            <Pressable
              key={label}
              onPress={() => setPreviewHour(isRealNow ? null : hour)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Preview ${label}${isRealNow ? ', current hour' : ''}`}
              style={({ pressed }) => ({
                width: 44,
                paddingVertical: 6,
                paddingHorizontal: 4,
                borderRadius: radius.md,
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 4,
                borderWidth: isSelected ? 1.5 : 1,
                borderColor: isSelected ? colors.primary : colors.outlineVariant,
                backgroundColor: isSelected ? colors.primaryContainer : colors.surfaceContainerLow,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <View style={{ height: 22, justifyContent: 'flex-end', alignItems: 'center' }}>
                <View
                  style={{
                    width: 8,
                    height: barHeight,
                    borderRadius: 4,
                    backgroundColor: isSelected ? colors.primary : barColor,
                    opacity: isSelected ? 1 : 0.75,
                  }}
                />
              </View>
              <Text
                style={{
                  fontFamily: font.mono,
                  fontSize: 11,
                  color: isSelected ? colors.onPrimaryContainer : colors.onSurfaceVariant,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {label}
              </Text>
              {isRealNow ? (
                <View
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: colors.accentLime,
                  }}
                />
              ) : (
                <View style={{ height: 5 }} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </GlassView>
  );
}

/** Segmented mall-wide crowd distribution strip for the Areas screen. */
export function CrowdDistributionBar({ areas }: { areas: Area[] }) {
  const { colors, theme } = useApp();
  const counts = areas.reduce(
    (acc, a) => {
      const tone = statusTone(a.capacity);
      if (tone === 'error') acc.busy += 1;
      else if (tone === 'tertiary') acc.mod += 1;
      else if (tone === 'secondary') acc.quiet += 1;
      else acc.closed += 1;
      return acc;
    },
    { quiet: 0, mod: 0, busy: 0, closed: 0 },
  );

  const segments = [
    { key: 'quiet', label: 'Quiet', count: counts.quiet, color: colors.secondary },
    { key: 'mod', label: 'Moderate', count: counts.mod, color: colors.tertiary },
    { key: 'busy', label: 'Busy', count: counts.busy, color: colors.error },
  ].filter((s) => s.count > 0);

  return (
    <View
      style={{
        padding: space.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
        backgroundColor: theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest,
        gap: space.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface }}>
          Mall density split
        </Text>
        <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>
          {counts.closed > 0 ? `${counts.closed} closed` : `${areas.length} zones`}
        </Text>
      </View>

      <View
        style={{
          flexDirection: 'row',
          height: 9,
          borderRadius: radius.full,
          overflow: 'hidden',
          gap: 3,
          backgroundColor: colors.surfaceContainerHighest,
        }}
      >
        {segments.map((seg) => (
          <View
            key={seg.key}
            style={{
              flex: seg.count,
              backgroundColor: seg.color,
              borderRadius: radius.full,
            }}
          />
        ))}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm }}>
        {[
          { label: 'Quiet', count: counts.quiet, color: colors.secondary },
          { label: 'Moderate', count: counts.mod, color: colors.tertiary },
          { label: 'Busy', count: counts.busy, color: colors.error },
        ].map((item) => (
          <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.color }} />
            <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface, fontVariant: ['tabular-nums'] }}>
              {item.count}
            </Text>
            <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** One-tap Trip Intent selector surfacing the top 2 calmest matching areas. */
export function TripIntentStrip({
  areas,
  onOpenArea,
}: {
  areas: Area[];
  onOpenArea: (area: Area) => void;
}) {
  const { colors } = useApp();
  const [selectedIntentId, setSelectedIntentId] = useState<string | null>(null);

  const activeIntent = TRIP_INTENTS.find((t) => t.id === selectedIntentId) ?? null;
  const recommendations = activeIntent
    ? areas
        .filter((a) => activeIntent.areaIds.includes(a.id))
        .sort((a, b) => a.capacity - b.capacity)
        .slice(0, 2)
    : [];

  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: font.display, fontSize: 18, color: colors.onSurface }}>
          Plan your stop
        </Text>
        <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
          Tap an intent
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: space.sm, paddingRight: space.md }}
      >
        {TRIP_INTENTS.map((intent) => {
          const active = intent.id === selectedIntentId;
          return (
            <GlassView
              key={intent.id}
              variant="pill"
              borderRadius={radius.full}
              style={active ? { backgroundColor: colors.primary, borderColor: colors.primary } : undefined}
            >
              <Pressable
                onPress={() => setSelectedIntentId(active ? null : intent.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  minHeight: 40,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  backgroundColor: active ? colors.primary : 'transparent',
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <Icon
                  name={intent.icon}
                  size={16}
                  color={active ? colors.onPrimary : colors.primary}
                />
                <Text
                  style={{
                    fontFamily: font.bodyBold,
                    fontSize: 13,
                    color: active ? colors.onPrimary : colors.onSurface,
                  }}
                >
                  {intent.label}
                </Text>
              </Pressable>
            </GlassView>
          );
        })}
      </ScrollView>

      {activeIntent && recommendations.length > 0 ? (
        <GlassView
          variant="surface"
          borderRadius={radius.lg}
          style={{
            padding: space.md,
            borderColor: colors.primary,
            gap: space.sm,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.primary }}>
              {activeIntent.blurb}
            </Text>
            <Pressable
              onPress={() => setSelectedIntentId(null)}
              accessibilityRole="button"
              accessibilityLabel="Close recommendations"
              hitSlop={8}
            >
              <Icon name="close" size={16} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>
          {recommendations.map((area) => {
            const tone = statusTone(area.capacity);
            const col =
              tone === 'error'
                ? colors.error
                : tone === 'tertiary'
                  ? colors.tertiary
                  : colors.secondary;
            return (
              <Pressable
                key={area.id}
                onPress={() => onOpenArea(area)}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: space.md,
                  paddingVertical: 10,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceContainerLow,
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <View style={{ flex: 1, paddingRight: space.sm }}>
                  <Text style={{ fontFamily: font.bodyBold, fontSize: 14, color: colors.onSurface }} numberOfLines={1}>
                    {area.name}
                  </Text>
                  <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }} numberOfLines={1}>
                    Best: {area.nextQuietWindow ?? area.quietWindow}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontFamily: font.mono, fontSize: 14, color: col, fontVariant: ['tabular-nums'] }}>
                    {area.capacity}%
                  </Text>
                  <Icon name="chevron-right" size={18} color={colors.outline} />
                </View>
              </Pressable>
            );
          })}
        </GlassView>
      ) : null}
    </View>
  );
}

/** Soft SVG radial heatmap glow layer rendered over the Floor Map canvas. */
export const FloorHeatmapOverlay = React.memo(function FloorHeatmapOverlay({
  zones,
  selectedId,
  colors,
}: {
  zones: FloorZone[];
  selectedId: string;
  colors: { error: string; tertiary: string; secondary: string; outline: string };
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <View
      pointerEvents="none"
      renderToHardwareTextureAndroid={Platform.OS === 'android'}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          {zones.map((zone) => {
            const tone = toneFor(zone.pct);
            const hex =
              tone === 'busy'
                ? colors.error
                : tone === 'mod'
                  ? colors.tertiary
                  : tone === 'quiet'
                    ? colors.secondary
                    : colors.outline;
            const active = zone.id === selectedId;
            const peakOpacity = zone.pct <= 0 ? 0 : active ? 0.48 : tone === 'busy' ? 0.36 : 0.24;
            return (
              <RadialGradient
                key={`g-${zone.id}`}
                id={`heat-${uid}-${zone.id}`}
                cx="50%"
                cy="50%"
                rx="50%"
                ry="50%"
              >
                <Stop offset="0%" stopColor={hex} stopOpacity={peakOpacity} />
                <Stop offset="55%" stopColor={hex} stopOpacity={peakOpacity * 0.45} />
                <Stop offset="100%" stopColor={hex} stopOpacity="0" />
              </RadialGradient>
            );
          })}
        </Defs>
        {zones.map((zone) => {
          if (zone.pct <= 0) return null;
          const cx = zone.left + zone.width / 2;
          const cy = zone.top + zone.height / 2;
          const baseR = Math.max(zone.width, zone.height) * 0.52;
          const r = Math.min(28, Math.max(12, baseR * (0.75 + zone.pct / 160)));
          return (
            <Circle
              key={`c-${zone.id}`}
              cx={cx}
              cy={cy}
              r={r}
              fill={`url(#heat-${uid}-${zone.id})`}
            />
          );
        })}
      </Svg>
    </View>
  );
});

/** 1-tap community crowd check-in pulse widget. */
export function CheckInBar({
  areaId,
  areaName,
  zoneId,
}: {
  areaId: string;
  areaName: string;
  zoneId?: string;
}) {
  const { colors, checkIns, submitCheckIn } = useApp();
  const [justSubmitted, setJustSubmitted] = useState<string | null>(null);
  const [remainingMins, setRemainingMins] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const computeRemaining = () => {
      const now = Date.now();
      const latest = checkIns.find(
        (c) =>
          c.areaId === areaId &&
          c.timestamp <= now &&
          now - c.timestamp < CHECKIN_COOLDOWN_MS,
      );
      if (!latest) {
        setRemainingMins(0);
        return false;
      }
      const left = CHECKIN_COOLDOWN_MS - (now - latest.timestamp);
      setRemainingMins(Math.max(1, Math.ceil(left / 60_000)));
      return true;
    };

    if (!computeRemaining()) return;
    const id = setInterval(() => {
      if (!computeRemaining()) clearInterval(id);
    }, 30_000);
    return () => clearInterval(id);
  }, [checkIns, areaId]);

  const isCoolingDown = remainingMins > 0;

  const handleReport = (feeling: 'quiet' | 'mod' | 'busy', label: string) => {
    if (isCoolingDown) return;
    const recorded = submitCheckIn(areaId, feeling, zoneId);
    if (!recorded) return;
    setJustSubmitted(label);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustSubmitted(null), 3500);
  };

  return (
    <GlassView
      variant="surface"
      borderRadius={radius.lg}
      style={{
        padding: space.md,
        gap: space.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="how-to-reg" size={16} color={colors.primary} />
        <Text style={{ fontFamily: font.bodyBold, fontSize: 12.5, color: colors.onSurface }}>
          {justSubmitted
            ? `Logged "${justSubmitted}" for ${areaName}`
            : isCoolingDown
              ? `Reported recently • next check-in in ${remainingMins}m`
              : 'Here right now? Tap to report'}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: space.xs }}>
        {(
          [
            {
              key: 'quiet',
              label: 'Quiet',
              bg: colors.secondaryContainer,
              fg: colors.onSecondaryContainer,
              icon: 'check-circle',
            },
            {
              key: 'mod',
              label: 'Moderate',
              bg: colors.tertiaryContainer,
              fg: colors.onTertiaryContainer,
              icon: 'groups',
            },
            {
              key: 'busy',
              label: 'Busy',
              bg: colors.errorContainer,
              fg: colors.onErrorContainer,
              icon: 'warning',
            },
          ] as const
        ).map((opt) => (
          <Pressable
            key={opt.key}
            disabled={isCoolingDown}
            onPress={() => handleReport(opt.key, opt.label)}
            accessibilityRole="button"
            accessibilityState={{ disabled: isCoolingDown }}
            accessibilityLabel={`Report ${areaName} as ${opt.label}`}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 40,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              borderRadius: radius.full,
              backgroundColor: opt.bg,
              opacity: isCoolingDown ? 0.45 : pressed ? 0.72 : 1,
            })}
          >
            <Icon name={opt.icon} size={14} color={opt.fg} />
            <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: opt.fg }}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </GlassView>
  );
}
