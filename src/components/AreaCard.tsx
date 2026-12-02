import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { Area, statusLabel, statusTone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';
import { Icon, StatusBadge } from '@/components/ui';

export const CATEGORY_ICONS: Record<string, 'layers' | 'apartment' | 'restaurant' | 'storefront' | 'movie' | 'local-parking'> = {
  Floors: 'layers',
  Wings: 'apartment',
  'Food & Dining': 'restaurant',
  Shops: 'storefront',
  Entertainment: 'movie',
  Parking: 'local-parking',
};

export function AreaCard({ area, onPress }: { area: Area; onPress?: () => void }) {
  const { colors, theme } = useApp();
  const tone = statusTone(area.capacity);
  const barColor = tone === 'error' ? colors.error : tone === 'tertiary' ? colors.tertiary : colors.primary;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${area.name}, ${area.capacity}% capacity`}
      style={({ pressed }) => ({
        padding: space.lg,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
        backgroundColor: theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer }}>
          <Icon name={CATEGORY_ICONS[area.category] ?? 'apartment'} size={20} color={colors.onPrimaryContainer} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.display, fontSize: 16, fontWeight: '600', color: colors.onSurface }} numberOfLines={1}>
                {area.name}
              </Text>
              <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }} numberOfLines={1}>
                {area.location}
              </Text>
            </View>
            <Text style={{ fontFamily: font.mono, fontSize: 16, color: barColor }}>{area.capacity}%</Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginTop: 4 }}>
            <StatusBadge tone={tone} status={statusLabel(area.capacity)} label={`${statusLabel(area.capacity)} • ${area.capacity}%`} small />
            <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>
              {area.people} ppl • {area.trend}
            </Text>
          </View>

          <View style={{ height: 7, borderRadius: 4, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden', marginTop: 6 }}>
            <View style={{ width: `${area.capacity}%`, height: '100%', borderRadius: 4, backgroundColor: barColor }} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}
