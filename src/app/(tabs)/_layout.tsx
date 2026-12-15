import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '@/context/AppContext';
import {
  AndroidBlurTarget,
  GlassView,
  setActiveTabIndex,
  useAndroidBlurTarget,
  type BlurTargetRef,
} from '@/components/Glass';
import { AppBackground } from '@/components/AppBackground';
import { font, radius, space } from '@/theme/colors';

const TABS = [
  { name: 'index', label: 'Overview', icon: 'bar-chart' },
  { name: 'planner', label: 'Planner', icon: 'alt-route' },
  { name: 'floor-map', label: 'Floor Map', icon: 'map' },
  { name: 'predictions', label: 'Forecast', icon: 'trending-up' },
  { name: 'assistant', label: 'Crowd AI', icon: 'auto-awesome' },
] as const;

type TabMeta = (typeof TABS)[number];

function FrostedSlidingTabBar({ blurTarget }: { blurTarget?: BlurTargetRef | null }) {
  const { colors, theme, plannedIds } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12);

  const [barInnerW, setBarInnerW] = useState(0);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [slideX] = useState(() => new Animated.Value(0));
  const [lastTab, setLastTab] = useState<string>('index');
  const hasMeasuredRef = useRef(false);
  const reduceMotionRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Read system Reduce Motion preference once on mount for synchronous frame-0 animation
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (mounted) reduceMotionRef.current = reduced;
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const matchedTab =
    normalizedPath === '/' || normalizedPath === '/index'
      ? 'index'
      : TABS.find((t) => normalizedPath === `/${t.name}`)?.name;
  if (matchedTab && matchedTab !== lastTab) {
    setLastTab(matchedTab);
  }
  const activeRouteName = matchedTab ?? lastTab;
  const activeVisibleIdx = Math.max(
    0,
    TABS.findIndex((t) => t.name === activeRouteName),
  );

  const slotW = TABS.length > 0 ? barInnerW / TABS.length : 0;

  useEffect(() => {
    setActiveTabIndex(activeVisibleIdx);
  }, [activeVisibleIdx]);

  useEffect(() => {
    if (slotW <= 0) return;
    const targetX = activeVisibleIdx * slotW;
    if (!hasMeasuredRef.current || reduceMotionRef.current) {
      hasMeasuredRef.current = true;
      slideX.setValue(targetX);
      return;
    }

    Animated.spring(slideX, {
      toValue: targetX,
      stiffness: 240,
      damping: 26,
      mass: 0.9,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [activeVisibleIdx, slotW, slideX]);

  const activePillBg =
    theme === 'dark' ? 'rgba(128, 213, 203, 0.18)' : 'rgba(0, 92, 85, 0.11)';
  const activePillBorder =
    theme === 'dark' ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 92, 85, 0.10)';

  if (Platform.OS === 'android' && keyboardVisible) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        paddingHorizontal: space.md,
        paddingBottom: bottomOffset,
        alignItems: 'center',
      }}
    >
      <GlassView
        variant="dock"
        borderRadius={radius.full}
        blurTarget={blurTarget}
        style={{
          width: '100%',
          maxWidth: 472,
        }}
      >
        <View
          onLayout={(e) => setBarInnerW(Math.max(0, e.nativeEvent.layout.width - 12))}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 6,
            position: 'relative',
          }}
        >
          {/* Smoothly Sliding Frosted Indicator Pill */}
          {slotW > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 6,
                bottom: 6,
                left: 6,
                width: slotW,
                borderRadius: radius.full,
                backgroundColor: activePillBg,
                borderWidth: 1,
                borderColor: activePillBorder,
                transform: [{ translateX: slideX }],
              }}
            />
          ) : null}

          {TABS.map((meta: TabMeta, idx: number) => {
            const focused = idx === activeVisibleIdx;

            const onPress = () => {
              if (!focused) {
                setActiveTabIndex(idx);
                const path = meta.name === 'index' ? '/(tabs)' : `/(tabs)/${meta.name}`;
                router.navigate(path as any);
              }
            };

            return (
              <Pressable
                key={meta.name}
                onPress={onPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={meta.label}
                style={({ pressed }) => ({
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 7,
                  gap: 2,
                  zIndex: 2,
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <View style={{ position: 'relative' }}>
                  <MaterialIcons
                    name={meta.icon}
                    size={21}
                    color={focused ? colors.primary : colors.onSurfaceVariant}
                  />
                  {meta.name === 'planner' && plannedIds.length > 0 ? (
                    <View
                      style={{
                        position: 'absolute',
                        top: -2,
                        right: -5,
                        width: 7,
                        height: 7,
                        borderRadius: 4,
                        backgroundColor: colors.accentLime,
                        borderWidth: 1,
                        borderColor: theme === 'dark' ? '#121915' : '#FFFFFF',
                      }}
                    />
                  ) : null}
                </View>
                <Text
                  style={{
                    fontFamily: focused ? font.bodyBold : font.bodyMedium,
                    fontSize: 10.5,
                    color: focused ? colors.primary : colors.onSurfaceVariant,
                    letterSpacing: 0.1,
                  }}
                  numberOfLines={1}
                >
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GlassView>
    </View>
  );
}

export default function TabLayout() {
  const { colors } = useApp();
  const [reduceMotion, setReduceMotion] = useState(false);
  const { setBlurTarget, blurTargetRef } = useAndroidBlurTarget();

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (mounted) setReduceMotion(reduced);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      lazy: true,
      freezeOnBlur: true,
      sceneStyle: {
        backgroundColor: 'transparent',
      },
      animation: (reduceMotion ? 'none' : 'shift') as 'none' | 'shift',
      transitionSpec: reduceMotion
        ? {
            animation: 'timing' as const,
            config: { duration: 0 },
          }
        : {
            animation: 'timing' as const,
            config: {
              duration: 200,
              easing: Easing.out(Easing.cubic),
            },
          },
      sceneStyleInterpolator: reduceMotion
        ? undefined
        : ({ current }: { current: { progress: Animated.Value } }) => ({
            sceneStyle: {
              opacity: current.progress.interpolate({
                inputRange: [-1, -0.35, 0, 0.35, 1],
                outputRange: [0, 0.72, 1, 0.72, 0],
              }),
              transform: [
                {
                  translateX: current.progress.interpolate({
                    inputRange: [-1, 0, 1],
                    outputRange: [-34, 0, 34],
                  }),
                },
              ],
            },
          }),
    }),
    [reduceMotion],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <AndroidBlurTarget
        targetRef={setBlurTarget}
        style={{ flex: 1, backgroundColor: colors.surface }}
      >
        <AppBackground />
        <Tabs
          id="main-tabs"
          tabBar={() => null}
          screenOptions={screenOptions}
        >
          {TABS.map((tab) => (
            <Tabs.Screen
              key={tab.name}
              name={tab.name}
              options={{
                title: tab.label,
              }}
            />
          ))}
        </Tabs>
      </AndroidBlurTarget>
      <FrostedSlidingTabBar blurTarget={blurTargetRef} />
    </View>
  );
}
