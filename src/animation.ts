import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

export type LiquidEasing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';
export function easingFor(value: LiquidEasing) {
  switch (value) {
    case 'easeIn': return Easing.in(Easing.quad);
    case 'easeOut': return Easing.out(Easing.cubic);
    case 'easeInOut': return Easing.inOut(Easing.quad);
    default: return Easing.linear;
  }
}

export type LiquidAnimationPreset = 'none' | 'subtle' | 'fade' | 'slideUp' | 'slideDown' | 'zoom' | 'pop' | 'liquid';
export type LiquidAnimation = LiquidAnimationPreset | {
  preset: LiquidAnimationPreset;
  /** Milliseconds, excluding delay. */
  duration?: number;
  delay?: number;
  easing?: LiquidEasing;
  intensity?: number;
};

export function usePressMotion(animation: LiquidAnimation = 'none') {
  const { preset, duration = preset === 'subtle' ? 160 : 360, delay = 0, easing = 'linear', intensity = 1 } =
    typeof animation === 'string' ? { preset: animation } : animation;
  const [progress] = useState(() => new Animated.Value(0));
  const enabled = preset !== 'none' && duration > 0 && intensity > 0;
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
  }, [preset, duration, delay, easing, intensity, progress]);

  function play() {
    if (!enabled || !allowed.current) return;
    running.current?.stop();
    progress.setValue(0);
    running.current = Animated.timing(progress, {
      toValue: 1, duration, delay: Math.max(0, delay),
      easing: easingFor(easing), useNativeDriver: true, isInteraction: false,
    });
    running.current.start();
  }

  // Both ends are neutral so a press never hides or displaces the control permanently.
  const curve = (...outputRange: number[]) =>
    progress.interpolate({ inputRange: [0, 0.28, 0.6, 0.82, 1],
      outputRange: outputRange.map(v => outputRange[0] + (v - outputRange[0]) * Math.min(1, intensity)) });
  function pressStyle() {
    if (!enabled) return undefined;
    switch (preset) {
      case 'subtle': return { transform: [{ scale: curve(1, 0.98, 0.99, 0.997, 1) }] };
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
