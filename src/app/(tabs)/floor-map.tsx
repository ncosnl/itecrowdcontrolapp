import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { HeaderScreen } from '@/components/Header';
import { Icon, StatusBadge } from '@/components/ui';
import { FloorId, FLOOR_IMAGES, FLOORS, liveZone, toneFor } from '@/data/floorMap';
import { statusLabel, statusTone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

const LEGEND = [
  { label: 'Quiet', key: 'quiet' },
  { label: 'Moderate', key: 'mod' },
  { label: 'Busy', key: 'busy' },
] as const;

export default function FloorMapScreen() {
  const { colors, theme, pulse, sendChat } = useApp();
  const router = useRouter();
  const [floor, setFloor] = useState<FloorId>('gf');
  const [selectedId, setSelectedId] = useState(FLOORS.gf.zones[0].id);

  const data = FLOORS[floor];
  const zones = data.zones.map((zone) => liveZone(zone, pulse.capacity));
  const selected = zones.find((zone) => zone.id === selectedId) ?? zones[0];
  const selectedColor = toneFor(selected.pct) === 'busy'
    ? colors.error
    : toneFor(selected.pct) === 'mod'
      ? colors.tertiary
      : colors.secondary;

  useEffect(() => {
    setSelectedId(FLOORS[floor].zones[0].id);
  }, [floor]);

  const toneColor = (tone: 'quiet' | 'mod' | 'busy') =>
    tone === 'busy' ? colors.error : tone === 'mod' ? colors.tertiary : colors.secondary;

  const askAi = () => {
    sendChat(`Tell me about ${selected.name} on the ${data.label}.`);
    router.push('/(tabs)/assistant');
  };

  return (
    <HeaderScreen>
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer }}>
            <Icon name="map" size={20} color={colors.onPrimaryContainer} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.display, fontSize: 21, fontWeight: '600', color: colors.onSurface }}>
              Live Floor Directory
            </Text>
            <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
              {data.totalPpl} • Tap a marker for details
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
          {(['gf', '2f'] as FloorId[]).map((id) => {
            const active = floor === id;
            return (
              <Pressable
                key={id}
                onPress={() => setFloor(id)}
                accessibilityRole="button"
                style={{
                  paddingHorizontal: space.lg,
                  paddingVertical: 7,
                  borderRadius: radius.full,
                  backgroundColor: active ? colors.primary : colors.surfaceContainerLow,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.outlineVariant,
                }}
              >
                <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: active ? colors.onPrimary : colors.onSurfaceVariant }}>
                  {FLOORS[id].label}
                </Text>
              </Pressable>
            );
          })}
          <View style={{ flex: 1 }} />
          {LEGEND.map((item) => (
            <View key={item.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: toneColor(item.key) }} />
              <Text style={{ fontFamily: font.body, fontSize: 10, color: colors.onSurfaceVariant }}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={{
          width: '100%',
          aspectRatio: floor === 'gf' ? 1240 / 1600 : 1343 / 1785,
          borderRadius: radius.lg,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surfaceContainerLow,
          ...Platform.select({
            ios: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
            android: { elevation: 2 },
            web: { boxShadow: '0 3px 12px rgba(0,0,0,0.08)' },
          }),
        }}
      >
        <Image source={FLOOR_IMAGES[floor]} style={{ width: '100%', height: '100%' }} resizeMode="contain" />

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

        {zones.map((zone) => {
          const tone = toneFor(zone.pct);
          const active = zone.id === selected.id;
          const color = toneColor(tone);
          const shiftX = zone.anchorLeft < 18 ? -4 : zone.anchorLeft > 82 ? -80 : -40;
          const shiftY = zone.anchorTop < 10 ? 0 : zone.anchorTop > 88 ? -24 : -12;
          return (
            <Pressable
              key={zone.id}
              onPress={() => setSelectedId(zone.id)}
              accessibilityRole="button"
              accessibilityLabel={`${zone.name}, ${zone.pct} percent, ${zone.people} people`}
              style={{
                position: 'absolute',
                left: `${zone.anchorLeft}%`,
                top: `${zone.anchorTop}%`,
                transform: [{ translateX: shiftX }, { translateY: shiftY }],
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: active ? 8 : 6,
                paddingVertical: active ? 5 : 3,
                borderRadius: radius.full,
                backgroundColor: theme === 'dark' ? colors.surfaceContainerLowest : '#FFFFFF',
                borderWidth: active ? 2 : 1.5,
                borderColor: active ? colors.primary : color,
              }}
            >
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />
              <Text style={{ fontFamily: font.bodyBold, fontSize: 10, color: colors.onSurface }} numberOfLines={1}>
                {zone.short}
              </Text>
              <Text style={{ fontFamily: font.mono, fontSize: 10, color }}>{zone.pct}%</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest }}>
        <View style={{ height: 3, width: 42, borderRadius: 2, backgroundColor: selectedColor, marginBottom: 2 }} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }}>
              {data.label} • {selected.wing}
            </Text>
            <Text style={{ fontFamily: font.display, fontSize: 18, fontWeight: '600', color: colors.onSurface, marginTop: 2 }}>
              {selected.name}
            </Text>
          </View>
          <StatusBadge
            tone={statusTone(selected.pct)}
            status={statusLabel(selected.pct)}
            label={`${selected.pct}% • ${statusLabel(selected.pct)}`}
            small
          />
        </View>

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {[
            { icon: 'groups' as const, label: 'People now', value: selected.people.toLocaleString(), color: colors.onSurface },
            { icon: 'trending-up' as const, label: 'Entry flow', value: selected.flow, color: colors.primary },
            { icon: 'schedule' as const, label: 'Avg stay', value: selected.dwell, color: colors.onSurface },
          ].map((metric) => (
            <View key={metric.label} style={{ flex: 1, gap: 3, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.surfaceContainerLow }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Icon name={metric.icon} size={12} color={colors.outline} />
                <Text style={{ fontFamily: font.body, fontSize: 10, color: colors.onSurfaceVariant }}>{metric.label}</Text>
              </View>
              <Text style={{ fontFamily: font.mono, fontSize: 14, color: metric.color }}>{metric.value}</Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: colors.secondaryContainer }}>
          <Icon name="auto-awesome" size={17} color={colors.onSecondaryContainer} />
          <Text style={{ flex: 1, fontFamily: font.body, fontSize: 12, lineHeight: 18, color: colors.onSecondaryContainer }}>
            {selected.tip}
          </Text>
        </View>

        <Pressable
          onPress={askAi}
          accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 9, paddingHorizontal: space.md, borderRadius: radius.full, borderWidth: 1, borderColor: colors.outlineVariant, opacity: pressed ? 0.7 : 1 })}
        >
          <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface }}>Ask Crowd AI about this zone</Text>
          <Icon name="arrow-forward" size={16} color={colors.primary} />
        </Pressable>
      </View>

      <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant, textAlign: 'center' }}>
        Simulated levels scale with the mall's live crowd level.
      </Text>
    </HeaderScreen>
  );
}
