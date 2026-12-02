import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { DetailHeader } from '@/components/Header';
import { HourlyBarChart, TrendAreaChart } from '@/components/Charts';
import { Card, Icon, MetricBox, PrimaryButton, Segmented, StatusBadge, Tile } from '@/components/ui';
import { statusLabel, statusTone } from '@/data/areas';
import { font, radius, space } from '@/theme/colors';

export default function AreaDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { colors, alerts, toggleAlert, selectArea, timeframe, setTimeframe, areas } = useApp();
  const area = areas.find((a) => a.id === String(params.id ?? 'food-court')) ?? areas[0];
  const alertActive = alerts.includes(area.id);
  const tone = statusTone(area.capacity);
  const series = timeframe === 'today' ? area.hourlyToday : area.hourlyWeekend;

  useEffect(() => {
    selectArea(area.id);
  }, [area.id, selectArea]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <DetailHeader title={area.name} subtitle={`${area.category} • ${area.location}`} />
      <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.surface }}>
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xl, gap: space.lg }} showsVerticalScrollIndicator={false}>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginBottom: space.md }}>
              <StatusBadge tone={tone} status={statusLabel(area.capacity)} label={`${statusLabel(area.capacity)} • ${area.capacity}%`} />
              <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>Updated 2m ago</Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: space.sm }}>
              <MetricBox label="Live occupancy" value={`${area.capacity}%`} large valueColor={tone === 'error' ? colors.error : colors.primary} />
              <Text style={{ fontFamily: font.mono, fontSize: 13, color: colors.onSurfaceVariant, paddingBottom: 6 }}>
                {area.people} people • {area.trend}
              </Text>
            </View>

            <Text style={{ fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colors.onSurfaceVariant, marginBottom: space.lg }}>
              {area.description}
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              <Tile style={{ flex: 1, minWidth: 140 }}>
                <MetricBox label="Peak window" value={area.peakWindow} />
              </Tile>
              <Tile style={{ flex: 1, minWidth: 140 }}>
                <MetricBox label="Best time to go" value={area.quietWindow} valueColor={colors.primary} />
              </Tile>
            </View>
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginBottom: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Icon name="bar-chart" size={19} color={colors.primary} />
                <Text style={{ fontFamily: font.display, fontSize: 16, fontWeight: '600', color: colors.onSurface }}>Hourly crowd density</Text>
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
            <Tile style={{ paddingHorizontal: space.md }}>
              <HourlyBarChart area={area} series={series} isToday={timeframe === 'today'} />
            </Tile>
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm }}>
              <Text style={{ fontFamily: font.bodyBold, fontSize: 14, color: colors.onSurface }}>6-hour trend</Text>
              <Text style={{ fontFamily: font.mono, fontSize: 12, color: area.trend.startsWith('+') && area.capacity >= 75 ? colors.error : colors.primary }}>
                {area.trend}
              </Text>
            </View>
            <TrendAreaChart area={area} />
            <Text style={{ fontFamily: font.body, fontSize: 14, color: colors.onSurfaceVariant, marginTop: space.sm }}>
              {area.note}
            </Text>
          </Card>

          <Card>
            <Text style={{ fontFamily: font.display, fontSize: 17, fontWeight: '600', color: colors.onSurface, marginBottom: space.md }}>
              Actions
            </Text>
            <PrimaryButton
              label="Ask Crowd AI about this area"
              icon="arrow-forward"
              onPress={() => router.push('/(tabs)/assistant')}
            />
            <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
              <Pressable
                onPress={() => toggleAlert(area.id)}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 11,
                  borderRadius: radius.full,
                  borderWidth: 1,
                  borderColor: alertActive ? colors.primary : colors.outlineVariant,
                  backgroundColor: colors.surfaceContainerHigh,
                }}
              >
                <Icon name={alertActive ? 'notifications-active' : 'notifications'} size={18} color={colors.primary} />
                <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface }}>
                  {alertActive ? 'Alert active' : 'Notify <50%'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/(tabs)/areas')}
                accessibilityRole="button"
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: radius.full, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerHigh }}
              >
                <Icon name="analytics" size={18} color={colors.primary} />
                <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface }}>Compare areas</Text>
              </Pressable>
            </View>
          </Card>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
