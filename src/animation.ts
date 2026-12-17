import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

export type LiquidAnimationPreset = 'none' | 'fade' | 'slideUp' | 'slideDown' | 'zoom' | 'pop' | 'liquid';
export type LiquidAnimation = LiquidAnimationPreset | {
  preset: LiquidAnimationPreset;
  /** Milliseconds, excluding delay. */
  duration?: number;
  delay?: number;
};

export function useEntrance(animation: LiquidAnimation = 'none') {
  const { preset, duration = 360, delay = 0 } =
    typeof animation === 'string' ? { preset: animation } : animation;
  const [progress] = useState(() => new Animated.Value(preset === 'none' ? 1 : 0));
  useEffect(() => {
    if (preset === 'none' || duration <= 0) {
      progress.setValue(1);
      return;
    }
    let active = true;
    progress.setValue(0);
    const motion = Animated.timing(progress, {
      toValue: 1, duration, delay: Math.max(0, delay),
      easing: Easing.out(Easing.quad), useNativeDriver: true, isInteraction: false,
    });
    function finish() {
      if (!active) return;
      active = false;
      motion.stop();
      progress.setValue(1);
    }
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      if (reduced) finish();
    });
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active) return;
      if (reduced) finish();
      else motion.start();
    }, finish);
    return () => {
      active = false;
      subscription.remove();
      motion.stop();
    };
  }, [preset, duration, delay, progress]);

  if (preset === 'none' || duration <= 0) return undefined;
  const opacity = progress.interpolate({ inputRange: [0, 0.65, 1], outputRange: [0, 1, 1] });
  const curve = (...outputRange: number[]) =>
    progress.interpolate({ inputRange: [0, 0.55, 0.82, 1], outputRange });
  switch (preset) {
    case 'fade': return { opacity: progress };
    case 'slideUp':
    case 'slideDown':
      return { opacity, transform: [{ translateY: progress.interpolate({
        inputRange: [0, 1], outputRange: [preset === 'slideUp' ? 20 : -20, 0],
      }) }] };
    case 'zoom': return { opacity, transform: [{ scale: curve(0.82, 0.94, 0.99, 1) }] };
    case 'pop': return { opacity, transform: [{ scale: curve(0.78, 1.06, 0.985, 1) }] };
    case 'liquid': return { opacity, transform: [
      { scaleX: curve(0.86, 1.055, 0.985, 1) },
      { scaleY: curve(0.65, 0.94, 1.035, 1) },
    ] };
  }
}
