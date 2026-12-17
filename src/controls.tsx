import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View,
  type ButtonProps, type ColorValue, type PressableProps, type StyleProp, type SwitchProps,
  type TextInputProps, type TextStyle, type ViewProps, type ViewStyle } from 'react-native';
import { ControlSurface, type LiquidGLProps } from './core';

export type LiquidProperties = Omit<LiquidGLProps, keyof ViewProps | 'x' | 'y' | 'width' | 'height'>;
export type LiquidControlProps = Omit<LiquidGLProps, 'children'> & { properties?: LiquidProperties };
type Native<T> = LiquidControlProps & Omit<T, keyof LiquidControlProps | 'children'>;
type Container = Native<ViewProps>;
type Interactive = Container & { disabled?: boolean };
type Round = Omit<LiquidControlProps, 'width' | 'height' | 'radius' | 'properties'> & {
  size?: number;
  properties?: Omit<LiquidProperties, 'radius'>;
};
const accent = '#51E2B1';

// Layout stays on the lens. Native events and testID belong to the control inside it.
function splitProps<T extends LiquidControlProps>({ properties, x, y, width, height, style,
  pointerEvents, onLayout, radius, refraction, bevelDepth, bevelWidth, aberration, frost,
  magnify, tint, tiltX, tiltY, shadow, specular, specularSpeed, animation, reveal, ...native }: T) {
  const lens = { x, y, width, height, style, pointerEvents, onLayout, radius, refraction,
    bevelDepth, bevelWidth, aberration, frost, magnify, tint, tiltX, tiltY, shadow, specular, specularSpeed, animation, reveal, ...properties };
  return { lens, native };
}

type ButtonOptions = Omit<PressableProps, keyof LiquidControlProps | 'children'> & Omit<ButtonProps, 'title' | 'testID'> & {
  labelStyle?: StyleProp<TextStyle>;
  pressableStyle?: PressableProps['style'];
} & ({ title: string; children?: PressableProps['children'] } |
     { title?: string; children: PressableProps['children'] });

export type LiquidButtonProps = LiquidControlProps & ButtonOptions;

export function LiquidButton({ title, children, color, labelStyle, pressableStyle,
  disabled = false, accessibilityState, height = 52, ...props }: LiquidButtonProps) {
  const { lens, native } = splitProps(props);
  const label = children ?? title;
  return <ControlSurface {...lens} height={height} radius={lens.radius ?? height/2}>
    {play => (
      <Pressable accessibilityRole="button" {...native}
        onPressIn={event => { if (!disabled) play(); native.onPressIn?.(event); }}
        accessibilityState={{ ...accessibilityState, disabled: !!disabled }} disabled={disabled}
        style={state => [s.center, s.surface, state.pressed && s.pressed, disabled && s.dim,
          typeof pressableStyle === 'function' ? pressableStyle(state) : pressableStyle]}>
        {typeof label === 'string' || typeof label === 'number'
          ? <Text numberOfLines={1} style={[s.label, color != null && { color }, labelStyle]}>{label}</Text> : label}
      </Pressable>
    )}
  </ControlSurface>;
}

export type LiquidIconButtonProps = Round & ButtonOptions & { accessibilityLabel: string };

export function LiquidIconButton({ size = 48, ...props }: LiquidIconButtonProps) {
  return <LiquidButton {...props} width={size} height={size} radius={size/2} />;
}

export type LiquidCardProps = Container & {
  children?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
};
export function LiquidCard({ children, contentStyle, height = 160, ...props }: LiquidCardProps) {
  const { lens, native } = splitProps(props);
  return <ControlSurface {...lens} height={height}>
    <View {...native} style={[s.fill, s.surface, { padding: 16 }, contentStyle]}>{children}</View>
  </ControlSurface>;
}

export type LiquidInputProps = Native<TextInputProps> & {
  children?: React.ReactNode;
  inputProps?: TextInputProps;
  inputStyle?: StyleProp<TextStyle>;
};
export const LiquidInput = forwardRef<TextInput, LiquidInputProps>(
  function LiquidInput({ inputProps, inputStyle, height = 52, ...props }, ref) {
    const { lens, native } = splitProps(props);
    return <ControlSurface {...lens} height={height} radius={lens.radius ?? height/2}>
      {play => (
        <TextInput ref={ref} placeholderTextColor="#ffffffb0" {...inputProps} {...native}
          onPressIn={event => {
            if ((native.editable ?? inputProps?.editable) !== false && !(native.readOnly ?? inputProps?.readOnly)) play();
            (native.onPressIn ?? inputProps?.onPressIn)?.(event);
          }}
          style={[s.fill, s.surface, s.input, inputProps?.style, inputStyle]} />
      )}
    </ControlSurface>;
  }
);

export type LiquidLoupeProps = Round & Omit<ViewProps, keyof LiquidControlProps>;
export function LiquidLoupe({ size = 112, pointerEvents = 'none', ...props }: LiquidLoupeProps) {
  const { lens, native } = splitProps(props);
  return <ControlSurface {...lens} width={size} height={size} radius={size/2}
    pointerEvents={pointerEvents} magnify={lens.magnify ?? 1.6}>
    <View {...native} style={s.fill} />
  </ControlSurface>;
}

export type LiquidSwitchProps = Native<SwitchProps> & { activeColor?: ColorValue };
export function LiquidSwitch({ width = 72, height = 44, value = false, onValueChange,
  disabled = false, activeColor = accent, accessibilityState, ...props }: LiquidSwitchProps) {
  const { lens, native } = splitProps(props);
  const radius = lens.radius ?? height/2;
  const [shortSide, setShortSide] = useState(Math.min(height, width));
  // Let the platform produce real switch events and handle platform-specific colors.
  if (native.onChange || native.trackColor || native.thumbColor != null ||
      native.ios_backgroundColor != null || native.onTintColor != null ||
      native.thumbTintColor != null || native.tintColor != null) {
    return <ControlSurface {...lens} width={width} height={height} radius={radius}>
      {play => (
        <View style={s.center}>
          <Switch trackColor={{ true: activeColor }} {...native} accessibilityState={accessibilityState}
            value={value} disabled={disabled} onValueChange={next => {
              if (!disabled) play();
              onValueChange?.(next);
            }} />
        </View>
      )}
    </ControlSurface>;
  }
  const diameter = Math.max(0, shortSide - 10);
  return <ControlSurface {...lens} width={width} height={height} radius={radius}>
    {play => (
      <Pressable onLayout={({ nativeEvent: { layout } }) => setShortSide(Math.min(layout.height, layout.width))}
        accessibilityRole="switch" {...native}
        accessibilityState={{ ...accessibilityState, checked: value, disabled }} disabled={disabled}
        onPressIn={() => { if (!disabled) play(); }}
        onPress={() => onValueChange?.(!value)}
        style={({ pressed }) => [s.fill, s.track, { padding: 5, justifyContent: 'center' },
          disabled && s.dim, pressed && s.pressed]}>
        {value && <View style={[StyleSheet.absoluteFill, { backgroundColor: activeColor, opacity: 0.73 }]} />}
        <View style={{ width: diameter, height: diameter, borderRadius: diameter/2,
          alignSelf: value ? 'flex-end' : 'flex-start', backgroundColor: 'white' }} />
      </Pressable>
    )}
  </ControlSurface>;
}

export type LiquidProgressProps = Container & {
  value: number;
  activeColor?: ColorValue;
};
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export function LiquidProgress({ value, activeColor = accent, height = 12, ...props }: LiquidProgressProps) {
  const { lens, native } = splitProps(props);
  const radius = lens.radius ?? height/2;
  const percent = clamp(value, 0, 1) * 100;
  return <ControlSurface {...lens} height={height} radius={radius}>
    <View accessible accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }} {...native} style={[s.fill, s.track]}>
      <View style={{ width: `${percent}%`, height: '100%', backgroundColor: activeColor }} />
    </View>
  </ControlSurface>;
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
  accessibilityState, height = 48, width, ...props }: LiquidSliderProps) {
  const { lens, native } = splitProps(props);
  const radius = lens.radius ?? height/2;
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
  return <ControlSurface {...lens} width={width} height={height} radius={radius}>
    {play => (
      <View onLayout={({ nativeEvent: { layout } }) => setTrack({ width: layout.width, height: layout.height })}
        accessible accessibilityRole="adjustable" {...native}
        accessibilityState={{ ...accessibilityState, disabled: locked }}
        accessibilityValue={{ min, max: Math.max(min,max), now: current, ...native.accessibilityValue }}
        accessibilityActions={native.accessibilityActions ?? [{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={event => {
          native.onAccessibilityAction?.(event);
          const { actionName } = event.nativeEvent;
          const delta = step > 0 ? step : range/20;
          if (actionName === 'increment') change(current + delta, true);
          if (actionName === 'decrement') change(current - delta, true);
        }}
        onStartShouldSetResponder={e => native.onStartShouldSetResponder?.(e) ?? !locked}
        onResponderGrant={e => { if (!locked) play(); native.onResponderGrant?.(e); touch(e.nativeEvent.locationX); }}
        onResponderMove={e => { native.onResponderMove?.(e); touch(e.nativeEvent.locationX); }}
        onResponderRelease={e => { native.onResponderRelease?.(e); touch(e.nativeEvent.locationX, true); }}
        style={[s.center, s.surface, locked && s.dim]}>
        <View pointerEvents="none" style={[s.track, { width: span, height: 6, borderRadius: 3, direction: 'ltr' }]}>
          <View style={{ backgroundColor: activeColor, width: offset, height: 6, borderRadius: 3 }} />
          <View style={{ position: 'absolute', top: 3-thumb/2, left: offset-thumb/2,
            width: thumb, height: thumb, borderRadius: thumb/2, backgroundColor: 'white' }} />
        </View>
      </View>
    )}
  </ControlSurface>;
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
export function LiquidTabBar({ tabs, value, onValueChange, disabled = false,
  height = 68, activeColor = '#ffffff38', labelStyle, ...props }: LiquidTabBarProps) {
  const { lens, native } = splitProps(props);
  const radius = lens.radius ?? height/2;
  return <ControlSurface {...lens} height={height} radius={radius}>
    {play => (
      <View accessibilityRole="tablist" {...native} style={[s.fill, s.row, s.surface]}>
        {tabs.map(({ key, label, icon, disabled: inactive }) => {
          const selected = key === value;
          const blocked = disabled || !!inactive;
          return <Pressable key={key} accessibilityRole="tab" accessibilityLabel={label}
            accessibilityState={{ selected, disabled: blocked }} disabled={blocked}
            onPressIn={() => { if (!blocked) play(); }}
            onPress={() => onValueChange(key)}
            style={({ pressed }) => [s.tab, { borderRadius: Math.max(0, radius-5) },
              selected && { backgroundColor: activeColor }, pressed && s.pressed, blocked && s.dim]}>
            {icon?.(selected)}
            <Text numberOfLines={1} style={[s.label, { fontSize: 13 }, !selected && s.muted, labelStyle]}>{label}</Text>
          </Pressable>;
        })}
      </View>
    )}
  </ControlSurface>;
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
