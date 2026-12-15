import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentRef,
  type RefObject,
} from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import { useApp } from '@/context/AppContext';

export type GlassVariant = 'dock' | 'surface' | 'pill' | 'bar' | 'hero' | 'heroPill';
export type BlurTargetRef = RefObject<ComponentRef<typeof View> | null>;

const BlurTargetContext = createContext<BlurTargetRef | null>(null);
export const BlurTargetProvider = BlurTargetContext.Provider;

export function useBlurTarget(): BlurTargetRef | null {
  return useContext(BlurTargetContext);
}

/**
 * Callback-ref hook for Android `BlurTargetView`. Holding the mounted View node in state
 * ensures sibling `BlurView`s re-render and resolve `findNodeHandle(blurTarget.current)` once
 * attached, avoiding `expo-blur`'s ref-mutation timing bug where `blurTargetId` stays unset.
 */
export function useAndroidBlurTarget() {
  const [targetNode, setTargetNode] = useState<ComponentRef<typeof View> | null>(null);
  const setBlurTarget = useCallback((node: ComponentRef<typeof View> | null) => {
    setTargetNode((prev) => (prev === node ? prev : node));
  }, []);
  const blurTargetRef = useMemo<BlurTargetRef | null>(
    () => (targetNode ? { current: targetNode } : null),
    [targetNode],
  );
  return { setBlurTarget, blurTargetRef };
}

/** Platform-safe wrapper that mounts a native `BlurTargetView` only on Android. */
export function AndroidBlurTarget({
  targetRef,
  style,
  children,
}: {
  targetRef: (node: ComponentRef<typeof View> | null) => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  if (Platform.OS === 'android') {
    return (
      <BlurTargetView ref={targetRef} style={style}>
        {children}
      </BlurTargetView>
    );
  }
  return <View style={style}>{children}</View>;
}

/** Shared tab navigation direction tracker for smooth horizontal screen sliding. */
const tabDirectionState = {
  prevIndex: 0,
  currentIndex: 0,
};

export function setActiveTabIndex(nextIndex: number) {
  if (nextIndex === tabDirectionState.currentIndex) return;
  tabDirectionState.prevIndex = tabDirectionState.currentIndex;
  tabDirectionState.currentIndex = nextIndex;
}

export function getTabSlideDirection(): number {
  return tabDirectionState.currentIndex >= tabDirectionState.prevIndex ? 1 : -1;
}

/**
 * Cross-platform Apple iOS Frosted / Liquid Glass surface:
 * - Web: translucent diagonal gradient (`backgroundColor: 'transparent'`) over CSS
 *   `backdrop-filter: blur(...) saturate(...)` with crisp white border & inset/outset shadows.
 * - iOS: real `expo-blur` `BlurView` + translucent glaze + top specular highlight strip.
 * - Android: native RN 0.88 `backgroundImage` diagonal gradient + `boxShadow` (drop + curved
 *   inset specular rims, zero Material `elevation`), plus live `dimezisBlurView` backdrop blur
 *   over an explicit sibling `BlurTargetView` when mounted for floating chrome.
 */
export function GlassView({
  children,
  variant = 'surface',
  intensity,
  borderRadius = 20,
  blurTarget,
  style,
}: {
  children: React.ReactNode;
  variant?: GlassVariant;
  intensity?: number;
  borderRadius?: number;
  blurTarget?: BlurTargetRef | null;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const contextBlurTarget = useBlurTarget();
  const activeBlurTarget = blurTarget ?? contextBlurTarget;

  const config = (() => {
    switch (variant) {
      case 'bar': {
        const webGrad = isDark
          ? 'linear-gradient(180deg, rgba(24, 34, 31, 0.38) 0%, rgba(16, 24, 22, 0.26) 100%)'
          : 'linear-gradient(180deg, rgba(255, 255, 255, 0.44) 0%, rgba(246, 252, 250, 0.28) 100%)';
        const bottomHairline = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(10, 44, 39, 0.10)';
        return {
          blur: intensity ?? (isDark ? 56 : 60),
          webBlur: 'blur(20px) saturate(205%) brightness(1.05)',
          tint: (isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight') as
            | 'systemChromeMaterialDark'
            | 'systemChromeMaterialLight',
          nativeBg: isDark ? 'rgba(18, 26, 24, 0.18)' : 'rgba(255, 255, 255, 0.16)',
          webGradient: webGrad,
          blurredAndroidGradient: isDark
            ? 'linear-gradient(180deg, rgba(28, 42, 38, 0.24) 0%, rgba(16, 24, 22, 0.14) 100%)'
            : 'linear-gradient(180deg, rgba(255, 255, 255, 0.30) 0%, rgba(246, 252, 250, 0.14) 100%)',
          androidStaticGradient: isDark
            ? 'linear-gradient(180deg, rgba(24, 34, 31, 0.88) 0%, rgba(16, 24, 22, 0.78) 100%)'
            : 'linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(246, 252, 250, 0.78) 100%)',
          borderColor: 'transparent',
          androidBorderColor: 'transparent',
          bottomHairline,
          topSpecular: 'transparent',
          shadow: isDark
            ? '0 6px 22px rgba(0, 0, 0, 0.28)'
            : '0 4px 20px rgba(8, 38, 34, 0.06)',
          androidDockShadow: undefined,
          isBar: true,
        };
      }
      case 'dock':
        return {
          blur: intensity ?? (isDark ? 62 : 64),
          webBlur: isDark
            ? 'blur(20px) saturate(200%) brightness(1.10)'
            : 'blur(18px) saturate(210%) brightness(1.06)',
          tint: (isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight') as
            | 'systemChromeMaterialDark'
            | 'systemChromeMaterialLight',
          nativeBg: isDark ? 'rgba(24, 34, 31, 0.14)' : 'rgba(255, 255, 255, 0.12)',
          webGradient: isDark
            ? 'linear-gradient(160deg, rgba(44, 58, 54, 0.34) 0%, rgba(18, 26, 24, 0.22) 100%)'
            : 'linear-gradient(160deg, rgba(255, 255, 255, 0.36) 0%, rgba(244, 252, 249, 0.18) 100%)',
          blurredAndroidGradient: isDark
            ? 'linear-gradient(160deg, rgba(36, 52, 47, 0.24) 0%, rgba(16, 24, 21, 0.12) 100%)'
            : 'linear-gradient(160deg, rgba(255, 255, 255, 0.26) 0%, rgba(244, 252, 249, 0.12) 100%)',
          androidStaticGradient: isDark
            ? 'linear-gradient(160deg, rgba(34, 46, 42, 0.88) 0%, rgba(18, 26, 24, 0.78) 100%)'
            : 'linear-gradient(160deg, rgba(255, 255, 255, 0.86) 0%, rgba(246, 252, 250, 0.74) 100%)',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 0.72)',
          androidBorderColor: isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 0.78)',
          bottomHairline: undefined,
          topSpecular: isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.94)',
          shadow: isDark
            ? '0 12px 34px rgba(0, 0, 0, 0.44), 0 2px 6px rgba(0, 0, 0, 0.22), inset 0 1.5px 1px rgba(255, 255, 255, 0.24), inset 0 -1px 1px rgba(0, 0, 0, 0.32)'
            : '0 10px 30px rgba(0, 42, 38, 0.11), 0 2px 6px rgba(0, 42, 38, 0.05), 0 0 0 0.5px rgba(0, 50, 45, 0.08), inset 0 1.5px 1px rgba(255, 255, 255, 0.94), inset 0 -1px 1px rgba(0, 60, 55, 0.08)',
          androidDockShadow: isDark
            ? '0 10px 22px rgba(0, 0, 0, 0.36)'
            : '0 8px 20px rgba(0, 42, 38, 0.10)',
          isBar: false,
        };
      case 'hero': {
        const heroGrad =
          'linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.09) 100%)';
        return {
          blur: intensity ?? 34,
          webBlur: 'blur(16px) saturate(170%)',
          tint: 'dark' as const,
          nativeBg: 'rgba(255, 255, 255, 0.12)',
          webGradient: heroGrad,
          blurredAndroidGradient: heroGrad,
          androidStaticGradient: heroGrad,
          borderColor: 'rgba(255, 255, 255, 0.22)',
          androidBorderColor: 'rgba(255, 255, 255, 0.22)',
          bottomHairline: undefined,
          topSpecular: 'rgba(255, 255, 255, 0.30)',
          shadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.30), 0 4px 12px rgba(0, 24, 21, 0.12)',
          androidDockShadow: undefined,
          isBar: false,
        };
      }
      case 'heroPill': {
        const heroPillGrad =
          'linear-gradient(180deg, rgba(0, 0, 0, 0.24) 0%, rgba(0, 0, 0, 0.16) 100%)';
        return {
          blur: intensity ?? 26,
          webBlur: 'blur(14px) saturate(160%)',
          tint: 'dark' as const,
          nativeBg: 'rgba(0, 0, 0, 0.20)',
          webGradient: heroPillGrad,
          blurredAndroidGradient: heroPillGrad,
          androidStaticGradient: heroPillGrad,
          borderColor: 'rgba(255, 255, 255, 0.16)',
          androidBorderColor: 'rgba(255, 255, 255, 0.16)',
          bottomHairline: undefined,
          topSpecular: 'rgba(255, 255, 255, 0.16)',
          shadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14)',
          androidDockShadow: undefined,
          isBar: false,
        };
      }
      case 'pill': {
        const webGrad = isDark
          ? 'linear-gradient(160deg, rgba(46, 60, 55, 0.32) 0%, rgba(22, 31, 28, 0.20) 100%)'
          : 'linear-gradient(160deg, rgba(255, 255, 255, 0.40) 0%, rgba(246, 252, 250, 0.22) 100%)';
        return {
          blur: intensity ?? (isDark ? 52 : 56),
          webBlur: 'blur(16px) saturate(200%)',
          tint: (isDark ? 'systemMaterialDark' : 'systemMaterialLight') as
            | 'systemMaterialDark'
            | 'systemMaterialLight',
          nativeBg: isDark ? 'rgba(28, 38, 35, 0.14)' : 'rgba(255, 255, 255, 0.12)',
          webGradient: webGrad,
          blurredAndroidGradient: isDark
            ? 'linear-gradient(160deg, rgba(38, 52, 48, 0.22) 0%, rgba(18, 26, 23, 0.12) 100%)'
            : 'linear-gradient(160deg, rgba(255, 255, 255, 0.28) 0%, rgba(246, 252, 250, 0.14) 100%)',
          androidStaticGradient: webGrad,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.70)',
          androidBorderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.74)',
          bottomHairline: undefined,
          topSpecular: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.92)',
          shadow: isDark
            ? '0 4px 16px rgba(0, 0, 0, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.18)'
            : '0 4px 16px rgba(0, 42, 38, 0.06), 0 0 0 0.5px rgba(0, 50, 45, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
          androidDockShadow: undefined,
          isBar: false,
        };
      }
      default: {
        const webGrad = isDark
          ? 'linear-gradient(165deg, rgba(40, 52, 48, 0.32) 0%, rgba(19, 27, 24, 0.20) 100%)'
          : 'linear-gradient(165deg, rgba(255, 255, 255, 0.42) 0%, rgba(248, 253, 251, 0.24) 100%)';
        return {
          blur: intensity ?? (isDark ? 54 : 58),
          webBlur: 'blur(18px) saturate(200%)',
          tint: (isDark ? 'systemMaterialDark' : 'systemMaterialLight') as
            | 'systemMaterialDark'
            | 'systemMaterialLight',
          nativeBg: isDark ? 'rgba(24, 34, 30, 0.14)' : 'rgba(255, 255, 255, 0.12)',
          webGradient: webGrad,
          blurredAndroidGradient: isDark
            ? 'linear-gradient(165deg, rgba(36, 48, 44, 0.22) 0%, rgba(16, 24, 21, 0.12) 100%)'
            : 'linear-gradient(165deg, rgba(255, 255, 255, 0.28) 0%, rgba(248, 253, 251, 0.14) 100%)',
          androidStaticGradient: webGrad,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.68)',
          androidBorderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.72)',
          bottomHairline: undefined,
          topSpecular: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.92)',
          shadow: isDark
            ? '0 8px 26px rgba(0, 0, 0, 0.32), 0 1px 3px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -0.5px 0 rgba(0, 0, 0, 0.24)'
            : '0 8px 24px rgba(0, 42, 38, 0.06), 0 1px 3px rgba(0, 42, 38, 0.04), 0 0 0 0.5px rgba(0, 50, 45, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
          androidDockShadow: undefined,
          isBar: false,
        };
      }
    }
  })();

  const flatStyle = StyleSheet.flatten(style);
  const hasCustomBorder = flatStyle?.borderColor !== undefined;

  if (Platform.OS === 'web') {
    const webStyle: any = {
      borderRadius: config.isBar ? 0 : borderRadius,
      borderWidth: config.isBar ? 0 : 1,
      borderColor: config.isBar ? 'transparent' : config.borderColor,
      borderBottomWidth: config.isBar ? 0.5 : 1,
      ...(config.isBar
        ? { borderBottomColor: config.bottomHairline }
        : hasCustomBorder
          ? {}
          : { borderBottomColor: config.borderColor }),
      backgroundColor: 'transparent',
      backgroundImage: config.webGradient,
      backdropFilter: config.webBlur,
      WebkitBackdropFilter: config.webBlur,
      boxShadow: config.shadow,
      overflow: 'hidden',
    };
    return <View style={[webStyle, style]}>{children}</View>;
  }

  if (Platform.OS === 'android') {
    const effectiveRadius = config.isBar
      ? 0
      : typeof flatStyle?.borderRadius === 'number'
        ? flatStyle.borderRadius
        : borderRadius;
    const hasOpaqueBg =
      typeof flatStyle?.backgroundColor === 'string' &&
      flatStyle.backgroundColor !== 'transparent';
    const canLiveBlur =
      !hasOpaqueBg &&
      variant !== 'hero' &&
      variant !== 'heroPill' &&
      activeBlurTarget?.current != null;

    if (canLiveBlur) {
      const blurClipRadius = Math.min(effectiveRadius, 48);
      const androidBlurredFrame: any = {
        borderRadius: effectiveRadius,
        borderWidth: config.isBar ? 0 : 1,
        borderColor: config.isBar ? 'transparent' : config.androidBorderColor,
        ...(config.isBar
          ? {
              borderBottomWidth: 0.5,
              borderBottomColor: config.bottomHairline,
            }
          : {}),
        backgroundColor: 'transparent',
        overflow: 'hidden',
      };

      return (
        <View style={[androidBlurredFrame, style]}>
          <BlurView
            pointerEvents="none"
            blurTarget={activeBlurTarget}
            blurMethod="dimezisBlurView"
            intensity={80}
            blurReductionFactor={4}
            tint={isDark ? 'systemUltraThinMaterialDark' : 'default'}
            style={[StyleSheet.absoluteFill, { borderRadius: blurClipRadius }]}
          />
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: effectiveRadius,
                backgroundImage: config.blurredAndroidGradient,
              } as any,
            ]}
          />
          {children}
        </View>
      );
    }

    const androidGlassStyle: any = {
      borderRadius: effectiveRadius,
      borderWidth: config.isBar ? 0 : 1,
      borderColor: config.isBar ? 'transparent' : config.androidBorderColor,
      ...(config.isBar
        ? {
            borderBottomWidth: 0.5,
            borderBottomColor: config.bottomHairline,
          }
        : {}),
      backgroundColor: 'transparent',
      ...(hasOpaqueBg ? {} : { backgroundImage: config.androidStaticGradient }),
      ...(variant === 'dock' && config.androidDockShadow ? { boxShadow: config.androidDockShadow } : {}),
      overflow: 'hidden',
    };

    return <View style={[androidGlassStyle, style]}>{children}</View>;
  }

  const effectiveRadius = config.isBar ? 0 : borderRadius;
  const frameStyle: ViewStyle = {
    borderRadius: effectiveRadius,
    borderWidth: config.isBar ? 0 : 0.75,
    borderColor: config.isBar ? 'transparent' : config.borderColor,
    borderBottomWidth: config.isBar ? 0.5 : 0.75,
    ...(config.isBar
      ? { borderBottomColor: config.bottomHairline }
      : hasCustomBorder
        ? {}
        : { borderBottomColor: config.borderColor }),
    overflow: 'hidden',
    ...(variant === 'dock'
      ? {
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.38 : 0.12,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 8 },
        }
      : variant === 'surface'
        ? {
            shadowColor: '#0A201D',
            shadowOpacity: isDark ? 0.24 : 0.06,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 5 },
          }
        : {}),
  };

  return (
    <View style={[frameStyle, style]}>
      <BlurView
        pointerEvents="none"
        intensity={config.blur}
        tint={config.tint}
        style={[StyleSheet.absoluteFill, { borderRadius: effectiveRadius }]}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: config.nativeBg }]}
      />
      {!config.isBar ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 1,
            backgroundColor: config.topSpecular,
          }}
        />
      ) : null}
      {children}
    </View>
  );
}

/**
 * Transparent screen wrapper so the stationary Crowd Aura background shines
 * continuously through every tab slide transition without flashing.
 */
export function TabSlideView({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: 'transparent' }}>{children}</View>;
}
