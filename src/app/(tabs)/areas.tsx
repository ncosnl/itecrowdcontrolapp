import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { CategoryStrip, HeaderScreen } from '@/components/Header';
import { AreaCard, CATEGORY_ICONS } from '@/components/AreaCard';
import { Icon } from '@/components/ui';
import { CATEGORIES, MALL } from '@/data/areas';
import { font, space } from '@/theme/colors';

export default function AreasScreen() {
  const { colors, categoryFilter, setCategoryFilter, areas } = useApp();
  const router = useRouter();
  const categories = categoryFilter === 'All' ? CATEGORIES : [categoryFilter];

  return (
    <HeaderScreen>
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="analytics" size={22} color={colors.primary} />
          <Text style={{ fontFamily: font.display, fontSize: 22, fontWeight: '600', color: colors.onSurface }}>
            Mall areas
          </Text>
        </View>
        <Text style={{ fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colors.onSurfaceVariant }}>
          Live crowd levels for every floor, wing, food court, shop and facility at {MALL.name}.
        </Text>
      </View>

      <CategoryStrip
        options={['All', ...CATEGORIES]}
        value={categoryFilter}
        onChange={(value) => setCategoryFilter(value as typeof categoryFilter)}
      />

      {categories.map((category) => {
        const areasInGroup = areas.filter((area) => area.category === category);
        if (areasInGroup.length === 0) return null;
        return (
          <View key={category} style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name={CATEGORY_ICONS[category] as any} size={17} color={colors.secondary} />
              <Text style={{ fontFamily: font.display, fontSize: 17, fontWeight: '600', color: colors.onSurface }}>
                {category}
              </Text>
              <Text style={{ fontFamily: font.mono, fontSize: 12, color: colors.onSurfaceVariant }}>
                {areasInGroup.length}
              </Text>
            </View>
            {areasInGroup.map((area) => (
              <AreaCard
                key={area.id}
                area={area}
                onPress={() => router.push({ pathname: '/area/[id]', params: { id: area.id } })}
              />
            ))}
          </View>
        );
      })}
    </HeaderScreen>
  );
}
