import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { Area, statusLabel, statusTone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';
import { Icon, StatusBadge } from '@/components/ui';
import { GlassView } from '@/components/Glass';
import { MiniSparkline } from '@/components/CrowdVisuals';

export const CATEGORY_ICONS: Record<string, 'layers' | 'apartment' | 'restaurant' | 'storefront' | 'movie' | 'local-parking'> = {
  Floors: 'layers',
  Wings: 'apartment',
  'Food & Dining': 'restaurant',
  Shops: 'storefront',
  Entertainment: 'movie',
  Parking: 'local-parking',
};

export const AreaCard = React.memo(function AreaCard({
  area,
  onPress,
  showBestTime = false,
  variant = 'list',
  selectedForCompare = false,
}: {
  area: Area;
  onPress?: () => void;
  showBestTime?: boolean;
  variant?: 'list' | 'bento';
  selectedForCompare?: boolean;
}) {
  const { colors, theme, alerts } = useApp();
  const tone = statusTone(area.capacity);
  const isWatched = alerts.includes(area.id);
  const barColor =
    tone === 'closed'
      ? colors.outline
      : tone === 'error'
        ? colors.error
        : tone === 'tertiary'
          ? colors.tertiary
          : colors.secondary;
  const delta = area.trendDelta ?? 0;
  const trendGlyph = area.capacity === 0 ? '' : delta > 0 ? '↑' : delta < 0 ? '↓' : '→';
  const trendText =
    area.capacity === 0 ? 'Closed' : `${trendGlyph} ${Math.abs(delta)}%/hr`;
  const cardBg = theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest;

  if (variant === 'bento') {
    return (
      <GlassView
        variant="surface"
        borderRadius={radius.lg}
        style={{
          flexBasis: '48%',
          flexGrow: 1,
          minWidth: 152,
          borderWidth: selectedForCompare ? 2 : 1,
          borderColor: selectedForCompare ? colors.primary : undefined,
        }}
      >
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Open ${area.name}, ${area.capacity}% ${statusLabel(area.capacity)}`}
          style={({ pressed }) => ({
            padding: space.md,
            gap: space.sm,
            opacity: pressed ? 0.78 : 1,
          })}
        >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primaryContainer,
            }}
          >
            <Icon name={CATEGORY_ICONS[area.category] ?? 'apartment'} size={18} color={colors.onPrimaryContainer} />
            {isWatched ? (
              <View
                style={{
                  position: 'absolute',
                  top: -3,
                  right: -3,
                  width: 9,
                  height: 9,
                  borderRadius: 5,
                  backgroundColor: colors.warning,
                  borderWidth: 1.5,
                  borderColor: cardBg,
                }}
              />
            ) : null}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text
              style={{
                fontFamily: font.displayBold,
                fontSize: 22,
                lineHeight: 26,
                color: barColor,
                fontVariant: ['tabular-nums'],
              }}
            >
              {area.capacity}%
            </Text>
            <Text style={{ fontFamily: font.mono, fontSize: 10.5, color: colors.onSurfaceVariant }}>
              {trendText}
            </Text>
          </View>
        </View>

        <View style={{ gap: 2 }}>
          <Text
            style={{ fontFamily: font.display, fontSize: 14, color: colors.onSurface, lineHeight: 18 }}
            numberOfLines={2}
          >
            {area.name}
          </Text>
          <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }} numberOfLines={1}>
            ~{area.people} ppl
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
          <StatusBadge tone={tone} label={statusLabel(area.capacity)} trendDelta={area.trendDelta} small />
          <MiniSparkline series={area.hourly6h} color={barColor} width={50} height={20} idSuffix={`b-${area.id}`} />
        </View>

        <View style={{ height: 5, borderRadius: 3, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden' }}>
          <View style={{ width: `${area.capacity}%`, height: '100%', borderRadius: 3, backgroundColor: barColor }} />
        </View>
        </Pressable>
      </GlassView>
    );
  }

  return (
    <GlassView
      variant="surface"
      borderRadius={radius.lg}
      style={{
        borderWidth: selectedForCompare ? 2 : 1,
        borderColor: selectedForCompare ? colors.primary : undefined,
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Open ${area.name}, ${area.capacity}% ${statusLabel(area.capacity)}`}
        style={({ pressed }) => ({
          padding: space.lg,
          opacity: pressed ? 0.78 : 1,
        })}
      >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primaryContainer,
          }}
        >
          <Icon name={CATEGORY_ICONS[area.category] ?? 'apartment'} size={20} color={colors.onPrimaryContainer} />
          {isWatched ? (
            <View
              style={{
                position: 'absolute',
                top: -3,
                right: -3,
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: colors.warning,
                borderWidth: 1.5,
                borderColor: cardBg,
              }}
            />
          ) : null}
        </View>
        <View style={{ flex: 1, gap: 7 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.display, fontSize: 16, color: colors.onSurface }} numberOfLines={1}>
                {area.name}
              </Text>
              <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant, marginTop: 1 }} numberOfLines={1}>
                {area.location}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <MiniSparkline series={area.hourly6h} color={barColor} width={54} height={24} idSuffix={area.id} />
              <View style={{ alignItems: 'flex-end', minWidth: 46 }}>
                <Text
                  style={{
                    fontFamily: font.mono,
                    fontSize: 17,
                    color: barColor,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {area.capacity}%
                </Text>
                <Text
                  style={{
                    fontFamily: font.mono,
                    fontSize: 11,
                    color: colors.onSurfaceVariant,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {trendText}
                </Text>
              </View>
            </View>
          </View>

          <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden' }}>
            <View style={{ width: `${area.capacity}%`, height: '100%', borderRadius: 3, backgroundColor: barColor }} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
            <StatusBadge
              tone={tone}
              label={statusLabel(area.capacity)}
              trendDelta={area.trendDelta}
              small
            />
            <Text
              style={{
                fontFamily: font.mono,
                fontSize: 12,
                color: colors.onSurfaceVariant,
                fontVariant: ['tabular-nums'],
              }}
              numberOfLines={1}
            >
              {showBestTime
                ? `Best: ${area.nextQuietWindow ?? area.quietWindow}`
                : `~${area.people} ppl`}
            </Text>
          </View>
        </View>
      </View>
      </Pressable>
    </GlassView>
  );
});
