import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { HeaderScreen } from '@/components/Header';
import { AreaCard } from '@/components/AreaCard';
import { Card, Icon, MetricBox, PrimaryButton, Segmented, StatusBadge, Tile } from '@/components/ui';
import { HourlyBarChart } from '@/components/Charts';
import {
  Area,
  busiestOf,
  MALL,
  quietestOf,
  statusLabel,
  statusTone,
} from '@/data/areas';
import { font, space } from '@/theme/colors';

export default function LiveScreen() {
  const { colors, timeframe, setTimeframe, areas, pulse } = useApp();
  const router = useRouter();
  const busiest = busiestOf(areas);
  const quietest = quietestOf(areas);
  const pulseSeries = timeframe === 'today' ? pulse.hourlyToday : pulse.hourlyWeekend;
  const topAreas = [...areas].sort((a, b) => b.capacity - a.capacity).slice(0, 4);

  const openArea = (area: Area) => {
    router.push({ pathname: '/area/[id]', params: { id: area.id } });
  };

  return (
    <HeaderScreen>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginBottom: space.md }}>
          <StatusBadge
            tone={statusTone(pulse.capacity)}
            status={statusLabel(pulse.capacity)}
            label={`${statusLabel(pulse.capacity)} • ${pulse.capacity}%`}
          />
          <Segmented
            options={[
              { value: 'today', label: 'Today' },
              { value: 'weekend', label: 'Weekend' },
            ]}
            value={timeframe}
            onChange={setTimeframe}
          />
        </View>

        <Text style={{ fontFamily: font.display, fontSize: 22, fontWeight: '600', lineHeight: 28, color: colors.onSurface }}>
          {MALL.name}
        </Text>
        <Text style={{ fontFamily: font.body, fontSize: 14, color: colors.onSurfaceVariant, marginTop: 2 }}>
          {pulse.location} • Updated 2m ago
        </Text>

        <View style={{ gap: space.sm, marginTop: space.lg, marginBottom: space.lg }}>
          <Tile>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.sm }}>
              <MetricBox label="Estimated visitors" value={pulse.people} large />
              <Text style={{ fontFamily: font.mono, fontSize: 13, color: colors.error, paddingBottom: 6 }}>
                {pulse.delta}
              </Text>
            </View>
          </Tile>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Tile style={{ flex: 1, minWidth: 140 }}>
              <MetricBox label="Peak window" value={pulse.peakWindow} note={pulse.waitNote} />
            </Tile>
            <Tile style={{ flex: 1, minWidth: 140 }}>
              <MetricBox label="Quieter after" value={pulse.quietWindow} note={pulse.quietNote} valueColor={colors.primary} />
            </Tile>
          </View>
        </View>

        <Tile style={{ paddingHorizontal: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="bar-chart" size={19} color={colors.primary} />
              <Text style={{ fontFamily: font.display, fontSize: 16, fontWeight: '600', color: colors.onSurface }}>
                Hourly Density
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary }} />
                <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }}>OK</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.error }} />
                <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.onSurfaceVariant }}>75%+</Text>
              </View>
            </View>
          </View>
          <HourlyBarChart area={pulse} series={pulseSeries} isToday={timeframe === 'today'} />
        </Tile>

        <View style={{ marginTop: space.lg }}>
          <PrimaryButton label="View area breakdown" onPress={() => router.push('/(tabs)/areas')} />
        </View>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: 4 }}>
          <Icon name="radar" size={20} color={colors.primary} />
          <Text style={{ fontFamily: font.display, fontSize: 21, fontWeight: '600', color: colors.onSurface }}>
            Live area pulse
          </Text>
        </View>
        <Text style={{ fontFamily: font.body, fontSize: 14, color: colors.onSurfaceVariant, marginBottom: space.lg }}>
          {areas.length} areas monitored at {MALL.name}. Updated 2m ago.
        </Text>

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Pressable
            onPress={() => openArea(busiest)}
            accessibilityRole="button"
            style={{ flex: 1, minWidth: 145 }}
          >
            <Tile>
              <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurfaceVariant }}>Busiest now</Text>
              <Text style={{ fontFamily: font.display, fontSize: 16, fontWeight: '600', color: colors.error, marginTop: 4 }} numberOfLines={1}>
                {busiest.name}
              </Text>
              <Text style={{ fontFamily: font.mono, fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2 }}>
                {busiest.capacity}% • {busiest.people} ppl
              </Text>
            </Tile>
          </Pressable>
          <Pressable
            onPress={() => openArea(quietest)}
            accessibilityRole="button"
            style={{ flex: 1, minWidth: 145 }}
          >
            <Tile>
              <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurfaceVariant }}>Quietest now</Text>
              <Text style={{ fontFamily: font.display, fontSize: 16, fontWeight: '600', color: colors.primary, marginTop: 4 }} numberOfLines={1}>
                {quietest.name}
              </Text>
              <Text style={{ fontFamily: font.mono, fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2 }}>
                {quietest.capacity}% • {quietest.people} ppl
              </Text>
            </Tile>
          </Pressable>
        </View>
      </Card>

      <View style={{ gap: space.md }}>
        <View>
          <Text style={{ fontFamily: font.display, fontSize: 20, fontWeight: '600', color: colors.onSurface }}>
            Areas to watch
          </Text>
          <Text style={{ fontFamily: font.body, fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2 }}>
            Highest crowd levels across the mall right now.
          </Text>
        </View>
        {topAreas.map((area) => (
          <AreaCard key={area.id} area={area} onPress={() => openArea(area)} />
        ))}
      </View>

      <PrimaryButton label="Browse all areas" icon="arrow-forward" onPress={() => router.push('/(tabs)/areas')} />
    </HeaderScreen>
  );
}
