import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

export type LiquidAnimationPreset = 'none' | 'fade' | 'slideUp' | 'slideDown' | 'zoom' | 'pop' | 'liquid';
export type LiquidAnimation = LiquidAnimationPreset | {
  preset: LiquidAnimationPreset;
  /** Milliseconds, excluding delay. */
  duration?: number;
  delay?: number;
};

export function usePressMotion(animation: LiquidAnimation = 'none') {
  const { preset, duration = 360, delay = 0 } =
    typeof animation === 'string' ? { preset: animation } : animation;
  const [progress] = useState(() => new Animated.Value(0));
  const enabled = preset !== 'none' && duration > 0;
  const allowed = useRef(false);
  const running = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let receivedEvent = false;
    function reset() {
      running.current?.stop();
      running.current = null;
      progress.setValue(0);
    }
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      receivedEvent = true;
      allowed.current = !reduced;
      if (reduced) reset();
    });
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (active && !receivedEvent) allowed.current = !reduced;
    }, () => {});
    return () => {
      active = false;
      allowed.current = false;
      subscription.remove();
      reset();
    };
  }, [enabled, progress]);

  useEffect(() => {
    running.current?.stop();
    running.current = null;
    progress.setValue(0);
  }, [preset, duration, delay, progress]);

  function play() {
    if (!enabled || !allowed.current) return;
    running.current?.stop();
    progress.setValue(0);
    running.current = Animated.timing(progress, {
      toValue: 1, duration, delay: Math.max(0, delay),
      easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    });
    running.current.start();
  }

  // Both ends are neutral so a press never hides or displaces the control permanently.
  const curve = (...outputRange: number[]) =>
    progress.interpolate({ inputRange: [0, 0.28, 0.6, 0.82, 1], outputRange });
  function pressStyle() {
    if (!enabled) return undefined;
    switch (preset) {
      case 'fade': return { opacity: curve(1, 0.55, 0.82, 0.96, 1) };
      case 'slideUp':
      case 'slideDown': {
        const offset = preset === 'slideUp' ? -6 : 6;
        return { transform: [{ translateY: curve(0, offset, offset / 3, 0, 0) }] };
      }
      case 'zoom': return { transform: [{ scale: curve(1, 1.07, 1.035, 1.01, 1) }] };
      case 'pop': return { transform: [{ scale: curve(1, 0.92, 1.045, 0.99, 1) }] };
      case 'liquid': return { transform: [
        { scaleX: curve(1, 1.045, 0.97, 1.012, 1) },
        { scaleY: curve(1, 0.87, 1.07, 0.98, 1) },
      ] };
    }
  }
  return { play, style: pressStyle() };
}
