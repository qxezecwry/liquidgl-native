import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View,
  type ColorValue, type PressableProps, type StyleProp, type TextInputProps,
  type TextStyle, type ViewStyle } from 'react-native';
import { LiquidGL, type LiquidGLProps } from './core';

export type LiquidControlProps = Omit<LiquidGLProps, 'children' | 'height'> & { height?: number };
type Interactive = LiquidControlProps & { disabled?: boolean; accessibilityLabel?: string };
type Round = Omit<LiquidControlProps, 'width' | 'height' | 'radius'> & { size?: number };
const accent = '#51E2B1';

export type LiquidButtonProps = Interactive & {
  children: React.ReactNode;
  onPress: NonNullable<PressableProps['onPress']>;
  onLongPress?: PressableProps['onLongPress'];
  labelStyle?: StyleProp<TextStyle>;
};

export function LiquidButton({ children, onPress, onLongPress, labelStyle,
  disabled = false, accessibilityLabel, height = 52, radius = height/2, ...lens }: LiquidButtonProps) {
  return <LiquidGL {...lens} height={height} radius={radius}>
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} onLongPress={onLongPress}
      style={({ pressed }) => [s.center, s.surface, pressed && s.pressed, disabled && s.dim]}>
      {typeof children === 'string' || typeof children === 'number'
        ? <Text numberOfLines={1} style={[s.label, labelStyle]}>{children}</Text> : children}
    </Pressable>
  </LiquidGL>;
}

export type LiquidIconButtonProps = Round & Pick<LiquidButtonProps,
  'onPress' | 'onLongPress' | 'disabled' | 'children' | 'labelStyle'> & { accessibilityLabel: string };

export function LiquidIconButton({ size = 48, ...props }: LiquidIconButtonProps) {
  return <LiquidButton {...props} width={size} height={size} radius={size/2} />;
}

export type LiquidCardProps = LiquidControlProps & {
  children: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
};
export function LiquidCard({ children, contentStyle, height = 160, ...lens }: LiquidCardProps) {
  return <LiquidGL {...lens} height={height}>
    <View style={[s.fill, s.surface, { padding: 16 }, contentStyle]}>{children}</View>
  </LiquidGL>;
}

export type LiquidInputProps = LiquidControlProps & { inputProps?: TextInputProps };
export const LiquidInput = forwardRef<TextInput, LiquidInputProps>(
  function LiquidInput({ inputProps, height = 52, radius = height/2, ...lens }, ref) {
    return <LiquidGL {...lens} height={height} radius={radius}>
      <TextInput ref={ref} placeholderTextColor="#ffffffb0" {...inputProps}
        style={[s.fill, s.surface, s.input, inputProps?.style]} />
    </LiquidGL>;
  }
);

export type LiquidLoupeProps = Round;
export function LiquidLoupe({ size = 112, magnify = 1.6, pointerEvents = 'none', ...lens }: Round) {
  return <LiquidGL {...lens} width={size} height={size} radius={size/2}
    pointerEvents={pointerEvents} magnify={magnify} />;
}

export type LiquidSwitchProps = Omit<Interactive, 'width'> & {
  width?: number;
  value: boolean;
  onValueChange: (value: boolean) => void;
  activeColor?: ColorValue;
};
export function LiquidSwitch({ width = 72, height = 44, radius = height/2, value,
  onValueChange, disabled = false, accessibilityLabel, activeColor = accent, ...lens }: LiquidSwitchProps) {
  const [shortSide, setShortSide] = useState(Math.min(height, width));
  const diameter = Math.max(0, shortSide - 10);
  return <LiquidGL {...lens} width={width} height={height} radius={radius}>
    <Pressable onLayout={({ nativeEvent: { layout } }) => setShortSide(Math.min(layout.height, layout.width))}
      accessibilityRole="switch" accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }} disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [s.fill, s.track, { padding: 5, justifyContent: 'center' },
        disabled && s.dim, pressed && s.pressed]}>
      {value && <View style={[StyleSheet.absoluteFill, { backgroundColor: activeColor, opacity: 0.73 }]} />}
      <View style={{ width: diameter, height: diameter, borderRadius: diameter/2,
        alignSelf: value ? 'flex-end' : 'flex-start', backgroundColor: 'white' }} />
    </Pressable>
  </LiquidGL>;
}

export type LiquidProgressProps = LiquidControlProps & {
  value: number;
  activeColor?: ColorValue;
  accessibilityLabel?: string;
};
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export function LiquidProgress({ value, activeColor = accent, accessibilityLabel,
  height = 12, radius = height/2, ...lens }: LiquidProgressProps) {
  const percent = clamp(value, 0, 1) * 100;
  return <LiquidGL {...lens} height={height} radius={radius}>
    <View accessible accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }} style={[s.fill, s.track]}>
      <View style={{ width: `${percent}%`, height: '100%', backgroundColor: activeColor }} />
    </View>
  </LiquidGL>;
}

export type LiquidSliderProps = Interactive & {
  value: number;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  activeColor?: ColorValue;
  onValueChange: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
};

export function LiquidSlider({ value, minimumValue: min = 0, maximumValue: max = 1,
  step = 0, activeColor = accent, onValueChange, onSlidingComplete, disabled = false,
  accessibilityLabel, height = 48, width, radius = height/2, ...lens }: LiquidSliderProps) {
  const [track, setTrack] = useState({ width: width ?? 0, height });
  const range = max - min;
  const thumb = Math.max(0, Math.min(26, track.height - 8, track.width - 8));
  const pad = Math.min(thumb/2 + 8, track.width/2);
  const span = track.width - 2*pad;
  const locked = disabled || range <= 0 || span <= 0;
  const current = range > 0 ? clamp(value, min, max) : min;
  const offset = range <= 0 ? 0 : (current-min) / range * span;
  function change(raw: number, complete = false) {
    if (locked) return;
    let next = clamp(raw, min, max);
    if (step > 0 && next !== max) {
      next = clamp(Number((min + Math.round((next-min)/step)*step).toPrecision(12)), min, max);
    }
    onValueChange(next);
    if (complete) onSlidingComplete?.(next);
  }
  function touch(x: number, complete = false) {
    if (locked) return;
    const t = clamp((x-pad)/span, 0, 1);
    change(t === 1 ? max : min + t*range, complete);
  }
  return <LiquidGL {...lens} width={width} height={height} radius={radius}>
    <View onLayout={({ nativeEvent: { layout } }) => setTrack({ width: layout.width, height: layout.height })}
      accessible accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: locked }}
      accessibilityValue={{ min, max: Math.max(min,max), now: current }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        const delta = step > 0 ? step : range/20;
        if (actionName === 'increment') change(current + delta, true);
        if (actionName === 'decrement') change(current - delta, true);
      }}
      onStartShouldSetResponder={() => !locked}
      onResponderGrant={e => touch(e.nativeEvent.locationX)}
      onResponderMove={e => touch(e.nativeEvent.locationX)}
      onResponderRelease={e => touch(e.nativeEvent.locationX, true)}
      style={[s.center, s.surface, locked && s.dim]}>
      <View pointerEvents="none" style={[s.track, { width: span, height: 6, borderRadius: 3, direction: 'ltr' }]}>
        <View style={{ backgroundColor: activeColor, width: offset, height: 6, borderRadius: 3 }} />
        <View style={{ position: 'absolute', top: 3-thumb/2, left: offset-thumb/2,
          width: thumb, height: thumb, borderRadius: thumb/2, backgroundColor: 'white' }} />
      </View>
    </View>
  </LiquidGL>;
}

export type LiquidTab = {
  key: string;
  label: string;
  disabled?: boolean;
  icon?: (selected: boolean) => React.ReactNode;
};
export type LiquidTabBarProps = Interactive & {
  tabs: readonly LiquidTab[];
  value: string;
  onValueChange: (key: string) => void;
  activeColor?: ColorValue;
  labelStyle?: StyleProp<TextStyle>;
};
export function LiquidTabBar({ tabs, value, onValueChange, disabled = false, accessibilityLabel,
  height = 68, radius = height/2, activeColor = '#ffffff38', labelStyle, ...lens }: LiquidTabBarProps) {
  return <LiquidGL {...lens} height={height} radius={radius}>
    <View accessibilityRole="tablist" accessibilityLabel={accessibilityLabel} style={[s.fill, s.row, s.surface]}>
      {tabs.map(({ key, label, icon, disabled: inactive }) => {
        const selected = key === value;
        const blocked = disabled || !!inactive;
        return <Pressable key={key} accessibilityRole="tab" accessibilityLabel={label}
          accessibilityState={{ selected, disabled: blocked }} disabled={blocked}
          onPress={() => onValueChange(key)}
          style={({ pressed }) => [s.tab, { borderRadius: Math.max(0, radius-5) },
            selected && { backgroundColor: activeColor }, pressed && s.pressed, blocked && s.dim]}>
          {icon?.(selected)}
          <Text numberOfLines={1} style={[s.label, { fontSize: 13 }, !selected && s.muted, labelStyle]}>{label}</Text>
        </Pressable>;
      })}
    </View>
  </LiquidGL>;
}

export type LiquidSegmentedControlProps = LiquidTabBarProps;
export function LiquidSegmentedControl({ height = 46, radius = 15, ...props }: LiquidSegmentedControlProps) {
  return <LiquidTabBar {...props} height={height} radius={radius} />;
}

const s = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  center: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  label: { color: 'white', fontWeight: '600', fontSize: 16 },
  input: { paddingHorizontal: 18, color: 'white', fontSize: 16 },
  row: { flexDirection: 'row', padding: 5 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  track: { backgroundColor: '#0c162b52' },
  surface: { backgroundColor: '#ffffff12' },
  pressed: { opacity: 0.72 },
  dim: { opacity: 0.45 },
  muted: { opacity: 0.75 },
});
