import React, { createContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { easingFor, type LiquidEasing } from './animation';

export type LiquidTransitionPreset = 'none' | 'fade' | 'scale' | 'slideUp' | 'slideDown';
export type LiquidTransition = LiquidTransitionPreset | {
  preset?: LiquidTransitionPreset;
  duration?: number;
  delay?: number;
  easing?: LiquidEasing;
  distance?: number;
  scale?: number;
};
export type LiquidTransitions = 'none' | {
  enter?: LiquidTransition;
  exit?: LiquidTransition;
};

type Props = {
  visible: boolean;
  transitions?: LiquidTransitions;
  preset: LiquidTransitionPreset;
  children: React.ReactElement;
};

function useMotionPreference(active: boolean) {
  const [reduced, setReduced] = useState<boolean>();
  useEffect(() => {
    if (!active) return;
    let pending = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      pending = false;
      setReduced(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (pending) setReduced(value);
    }, () => { if (pending) setReduced(true); });
    return () => { pending = false; sub.remove(); };
  }, [active]);
  return reduced;
}

function motion(progress: Animated.Value, preset: LiquidTransitionPreset, distance: number, scale: number) {
  const from = (value: number, end: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [value, end] });
  const offset = preset === 'slideUp' ? distance : preset === 'slideDown' ? -distance : 0;
  return { opacity: progress, transform: [
    { translateY: from(offset, 0) },
    { scale: from(preset === 'scale' ? scale : 1, 1) },
  ] };
}

export const PopupMotion = createContext<{
  visible: boolean;
  disabled: boolean;
  style: ReturnType<typeof motion>;
}>(null!);

export function PopupHost({ visible, transitions, preset: fallback, children }: Props) {
  const [retained, setRetained] = useState(false);
  const last = useRef<React.ReactElement | null>(null);
  const [progress] = useState(() => new Animated.Value(0));
  const active = visible || retained;
  const reduced = useMotionPreference(active && transitions !== 'none');
  const disabled = transitions === 'none' || reduced === true;
  const option = transitions === 'none' ? 'none' : transitions?.[visible ? 'enter' : 'exit'];
  const { preset = fallback, duration = visible ? 190 : 140, delay = 0,
    easing = visible ? 'easeOut' : 'easeIn', distance = 18, scale = 0.97 } =
    typeof option === 'string' ? { preset: option } : option ?? {};
  const instant = disabled || preset === 'none' || duration <= 0;

  // Keep the last visible text and callbacks while the parent clears its state.
  useLayoutEffect(() => {
    if (visible) {
      last.current = children;
      setRetained(true);
    } else if (!retained) {
      last.current = null;
    }
  }, [visible, children, retained]);

  useLayoutEffect(() => {
    if (!active) return;
    const toValue = visible ? 1 : 0;
    if (instant) {
      progress.setValue(toValue);
      if (!visible) setRetained(false);
      return;
    }
    if (reduced === undefined) return;
    let cancelled = false;
    const animation = Animated.timing(progress, {
      toValue, duration, delay: Math.max(0, delay), easing: easingFor(easing),
      useNativeDriver: true, isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (!cancelled && finished && !visible) setRetained(false);
    });
    return () => { cancelled = true; animation.stop(); };
  }, [active, visible, instant, reduced, progress, duration, delay, easing]);

  if (!active || (!visible && instant)) return null;
  return <PopupMotion.Provider value={{ visible, disabled,
    style: motion(progress, preset, Math.max(0, distance), Math.max(0, scale)) }}>
    {visible ? children : last.current}
  </PopupMotion.Provider>;
}
