import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, font, space } from '@/theme/colors';
import { Icon } from '@/components/ui';

export function IntroScreen({
  colors,
  onFinish,
}: {
  colors: Colors;
  onFinish: () => void;
}) {
  const { width } = useWindowDimensions();
  const [scale] = useState(() => new Animated.Value(0.65));
  const [fade] = useState(() => new Animated.Value(0));
  const [textFade] = useState(() => new Animated.Value(0));
  const [progress] = useState(() => new Animated.Value(0));
  const useNative = Platform.OS !== 'web';
  const barWidth = Math.min(240, width * 0.6);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    let cancelled = false;
    let animation: Animated.CompositeAnimation | null = null;
    let progressAnim: Animated.CompositeAnimation | null = null;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduceMotion) => {
        if (cancelled) return;
        if (reduceMotion) {
          scale.setValue(1);
          fade.setValue(1);
          textFade.setValue(1);
          progress.setValue(1);
          return;
        }
        animation = Animated.parallel([
          Animated.spring(scale, {
            toValue: 1,
            friction: 7,
            tension: 55,
            useNativeDriver: useNative,
          }),
          Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: useNative }),
          Animated.sequence([
            Animated.delay(220),
            Animated.timing(textFade, { toValue: 1, duration: 420, useNativeDriver: useNative }),
          ]),
        ]);
        // ScaleX + translateX runs the progress bar 100% on the native UI thread
        progressAnim = Animated.timing(progress, {
          toValue: 1,
          duration: 950,
          useNativeDriver: useNative,
        });
        animation.start();
        progressAnim.start();
      })
      .catch(() => {
        if (cancelled) return;
        scale.setValue(1);
        fade.setValue(1);
        textFade.setValue(1);
        progress.setValue(1);
      });

    const timer = setTimeout(() => onFinishRef.current(), 1100);
    return () => {
      cancelled = true;
      animation?.stop();
      progressAnim?.stop();
      clearTimeout(timer);
    };
  }, [fade, progress, scale, textFade, useNative]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface }]}>
      <Pressable onPress={onFinish} accessibilityLabel="Skip intro" style={styles.content}>
        <Animated.View
          style={{
            opacity: fade,
            transform: [{ scale }],
            width: 128,
            height: 128,
            borderRadius: 64,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.outlineVariant,
          }}
        >
          <View
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primary,
            }}
          >
            <Icon name="radar" size={44} color={colors.onPrimary} />
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: textFade, alignItems: 'center', gap: space.sm, marginTop: space.xl }}>
          <Text style={{ fontFamily: font.displayBold, fontSize: 27, color: colors.onSurface, letterSpacing: -0.5 }}>
            Crowd Control
          </Text>
          <Text style={{ fontFamily: font.body, fontSize: 14, color: colors.onSurfaceVariant }}>
            SM City Batangas • live crowd intelligence
          </Text>
        </Animated.View>

        <View style={{ marginTop: space.xxl, alignItems: 'center', gap: space.sm }}>
          <View style={{ width: barWidth, height: 4, borderRadius: 2, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden' }}>
            <Animated.View
              style={{
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.primary,
                width: barWidth,
                transform: [
                  { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-barWidth / 2, 0] }) },
                  { scaleX: progress },
                ],
              }}
            />
          </View>
          <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.outline }}>
            Tap to skip
          </Text>
        </View>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
});
