import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { HeaderScreen } from '@/components/Header';
import { AreaCard } from '@/components/AreaCard';
import { PredictionCard } from '@/components/PredictionCard';
import { Icon, Segmented } from '@/components/ui';
import { Area, busiestOf, MALL, quietestOf } from '@/data/areas';
import { font, space } from '@/theme/colors';

export default function PredictionsScreen() {
  const { colors, timeframe, setTimeframe, areas, pulse } = useApp();
  const router = useRouter();
  const busiest = busiestOf(areas);
  const quietest = quietestOf(areas);
  const calmAreas = [...areas].sort((a, b) => a.capacity - b.capacity).slice(0, 3);
  const busyAreas = [...areas].sort((a, b) => b.capacity - a.capacity).slice(0, 3);

  const openArea = (area: Area) =>
    router.push({ pathname: '/area/[id]', params: { id: area.id } });

  return (
    <HeaderScreen>
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="auto-awesome" size={22} color={colors.secondary} />
          <Text style={{ fontFamily: font.display, fontSize: 22, fontWeight: '600', color: colors.onSurface }}>
            Predictions & suggestions
          </Text>
        </View>
        <Text style={{ fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colors.onSurfaceVariant }}>
          Where crowds are heading at {MALL.name}, and the calmer places to go instead.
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

      <PredictionCard source={pulse} timeframe={timeframe} showAreas onOpenArea={openArea} />

      <View style={{ gap: space.md }}>
        <Text style={{ fontFamily: font.display, fontSize: 19, fontWeight: '600', color: colors.onSurface }}>
          Avoid right now
        </Text>
        <Text style={{ fontFamily: font.body, fontSize: 13, color: colors.onSurfaceVariant }}>
          {busiest.name} is the busiest area at {busiest.capacity}%. {quietest.name} is the calmest at {quietest.capacity}%.
        </Text>
        {busyAreas.map((area) => (
          <AreaCard key={area.id} area={area} onPress={() => openArea(area)} />
        ))}
      </View>

      <View style={{ gap: space.md }}>
        <Text style={{ fontFamily: font.display, fontSize: 19, fontWeight: '600', color: colors.onSurface }}>
          Best time to go, by area
        </Text>
        {calmAreas.map((area) => (
          <AreaCard key={area.id} area={area} onPress={() => openArea(area)} />
        ))}
        <Text style={{ fontFamily: font.body, fontSize: 12, color: colors.onSurfaceVariant }}>
          Best times are derived from each area's hourly crowd profile.
        </Text>
      </View>
    </HeaderScreen>
  );
}
