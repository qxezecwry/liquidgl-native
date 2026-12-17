import { easingFor, type LiquidEasing, usePressMotion, type LiquidAnimation } from './animation';
import React, { useCallback, createContext, forwardRef, memo, useLayoutEffect, useContext, useEffect,
  useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, Image, ImageBackground, Platform, StyleSheet, View, type ImageProps, type ViewProps } from 'react-native';
import { Canvas, FilterMode, ImageShader, MipmapMode, RoundedRect, Shader,
  Skia, makeImageFromView, type SkImage } from '@shopify/react-native-skia';
import { lensShader } from './shader';

type Frame = { image: SkImage; width: number; height: number };
type Box = { x: number; y: number; width: number; height: number };
export const Background = createContext<{
  masked?: boolean;
  register?: () => () => void;
  frame: Frame | null;
  root: React.RefObject<View | null>;
  sourceBox: Box;
} | undefined>(undefined);
const effect = Skia.RuntimeEffect.Make(lensShader);

export type LiquidGLHandle = { refresh(): void };
export interface LiquidGLSceneProps extends ViewProps {
  /** App mode is the default even with multiple children. Explicit background always wins. */
  mode?: 'app' | 'layers';
  background?: React.ReactNode;
  refreshKey?: string | number;
  refreshIntervalMs?: number;
  onCaptureError?: (error: unknown) => void;
}

// Inspect supplied JSX without invoking components or render props.
function watchImages(node: React.ReactNode, refresh: (fadeDuration?: number) => void): React.ReactNode {
  if (Array.isArray(node)) {
    const next = node.map(child => watchImages(child, refresh));
    return next.every((child, i) => child === node[i]) ? node : next;
  }
  if (!React.isValidElement<React.PropsWithChildren<ImageProps>>(node)) return node;
  const { children, onLoad, fadeDuration } = node.props;
  const next = children == null ? children : watchImages(children, refresh);
  if (node.type === Image || node.type === ImageBackground) {
    return React.cloneElement(node, {
      ...(next !== children ? { children: next } : {}),
      onLoad(event) {
        refresh(fadeDuration);
        onLoad?.(event);
      },
    });
  }
  return next === children ? node : React.cloneElement(node, { children: next });
}

export function useImageRefresh(content: React.ReactNode) {
  const [revision, bump] = useState(0);
  const refresh = useCallback(() => bump(n => n + 1), []);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(timer => clearTimeout(timer));
      pending.clear();
    };
  }, []);
  const watched = useMemo(() => watchImages(content, fadeDuration => {
    // Android can report onLoad while the image is still fading in.
    const delay = Platform.OS === 'android' ? fadeDuration ?? 300 : 0;
    if (delay <= 0) return refresh();
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      refresh();
    }, delay);
    timers.current.add(timer);
  }), [content, refresh]);
  return { watched, revision, refresh };
}

export const LiquidGLScene = forwardRef<LiquidGLHandle, LiquidGLSceneProps>(
  function LiquidGLScene({ background, children, refreshKey, refreshIntervalMs = 0,
    onCaptureError, ...props }, ref) {
    const root = useRef<View>(null);
    const source = useRef<View>(null);
    const [size, setSize] = useState({ x: 0, y: 0, width: 0, height: 0 });
    const [frame, setFrame] = useState<Frame | null>(null);
    const { watched, revision, refresh } = useImageRefresh(background);
    const report = useRef(onCaptureError);
    report.current = onCaptureError;
    useImperativeHandle(ref, () => ({ refresh }), [refresh]);

    useEffect(() => {
      if (!size.width || !size.height) return;
      let active = true;
      let timer: ReturnType<typeof setTimeout> | undefined;
      async function capture() {
        try {
          const image = await makeImageFromView(source);
          if (!active) {
            image?.dispose();
            return;
          }
          if (!image) throw new Error('liquidGL: empty background snapshot');
          setFrame({ width: size.width, height: size.height, image });
        } catch (error) {
          if (active) {
            setFrame(null);
            report.current?.(error);
          }
        } finally {
          if (active && refreshIntervalMs > 0) {
            timer = setTimeout(capture, Math.max(16, refreshIntervalMs));
          }
        }
      }
      const id = requestAnimationFrame(capture);
      return () => {
        active = false;
        cancelAnimationFrame(id);
        clearTimeout(timer);
      };
    }, [size, revision, refreshKey, refreshIntervalMs]);

    return <View {...props} ref={root} collapsable={false}>
      <View ref={source} collapsable={false} style={[StyleSheet.absoluteFill,
        { backgroundColor: StyleSheet.flatten(props.style)?.backgroundColor }]}
        onLayout={({ nativeEvent: { layout: { x, y, width, height } } }) =>
          setSize(s => s.x === x && s.y === y && s.width === width && s.height === height
            ? s : { x, y, width, height })}>
        {watched}
      </View>
      <Background.Provider value={{ root, sourceBox: size,
        frame: frame?.width === size.width && frame.height === size.height ? frame : null }}>
        {children}
      </Background.Provider>
    </View>;
  }
);

export interface LiquidGLProps extends Pick<ViewProps, 'children' | 'pointerEvents' | 'testID' | 'style' | 'onLayout'> {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  radius?: number;
  refraction?: number;
  bevelDepth?: number;
  bevelWidth?: number;
  aberration?: number;
  frost?: number;
  magnify?: number;
  /** Multiplicative RGBA, channels in [0,1]. */
  tint?: readonly [number, number, number, number] | null;
  tiltX?: number;
  tiltY?: number;
  shadow?: boolean;
  specular?: boolean;
  specularSpeed?: number;
  animation?: LiquidAnimation;
  reveal?: 'fade' | 'none' | { duration?: number; delay?: number; easing?: LiquidEasing };
}

const Glass = memo(function Glass({ frame, x, y, width, height, radius,
  refraction = 0.01, bevelDepth = 0.08, bevelWidth = 0.15, aberration = 0,
  frost = 0, magnify = 1, tint, tiltX = 0, tiltY = 0, specular = true, specularSpeed = 1
}: LiquidGLProps & Box & { frame: Frame; radius: number }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!specular || specularSpeed <= 0) return;
    const start = Date.now();
    const timer = setInterval(() => setSeconds((Date.now() - start) / 1000), 42);
    return () => clearInterval(timer);
  }, [specular, specularSpeed]);
  if (!effect) return null;
  const { image, width: w, height: h } = frame;
  const slope = (deg: number) => 0.05 * Math.tan(Math.max(-85, Math.min(85, deg)) * Math.PI / 180);
  return <Canvas style={StyleSheet.absoluteFill}>
    <RoundedRect x={0} y={0} width={width} height={height} r={radius}>
      <Shader source={effect} uniforms={{
        origin: [x,y], size: [width,height], bounds: [w,h],
        texel: [w/image.width(), h/image.height()], tilt: [slope(tiltY), -slope(tiltX)],
        radius, refraction, depth: bevelDepth, widthRatio: bevelWidth,
        aberration, frost, magnify: Math.max(0.01,magnify),
        tint: tint ? [...tint] : [1,1,1,0], time: specular ? seconds * Math.max(0, specularSpeed) : -1,
      }}>
        <ImageShader image={image} rect={Skia.XYWHRect(0,0,w,h)} fit="fill"
          tx="clamp" ty="clamp" sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.None }} />
      </Shader>
    </RoundedRect>
  </Canvas>;
});

export function LiquidGL(props: LiquidGLProps) {
  return <ControlSurface {...props} />;
}

// Interactive controls supply their own press event. Plain surfaces use touch start.
type SurfaceProps = Omit<LiquidGLProps, 'children'> & {
  children?: React.ReactNode | ((play: () => void) => React.ReactNode);
};
export function ControlSurface({ children, animation, shadow = true, reveal = 'fade', pointerEvents = 'box-none',
  testID, style, onLayout, x, y, width, height, ...lens }: SurfaceProps) {
  const { play, style: motion } = usePressMotion(animation);
  const scene = useContext(Background);
  const register = scene?.register;
  useLayoutEffect(() => register?.(), [register]);
  const frame = scene?.frame;
  const content = useRef<View>(null);
  const [box, setBox] = useState<Box | null>(null);
  const sequence = useRef(0);

  // The lens may live inside any number of flex containers. onLayout alone
  // only reports the position relative to its immediate parent.
  function measure() {
    const root = scene?.root.current;
    const node = content.current;
    if (!root || !node) return;
    const id = ++sequence.current;
    const origin = scene.sourceBox;
    node.measureLayout(root, (left, top, w, h) => {
      if (sequence.current !== id || node !== content.current) return;
      const next = { x: left - origin.x, y: top - origin.y, width: w, height: h };
      setBox(old => old && old.x === next.x && old.y === next.y &&
        old.width === w && old.height === h ? old : next);
    }, () => {
      if (sequence.current === id && node === content.current) setBox(null);
    });
  }
  useLayoutEffect(() => {
    measure();
    return () => { sequence.current++; };
  }, [scene, style, x, y, width, height]);

  const { duration = 250, delay = 0, easing } = typeof reveal === 'object' ? reveal : {};
  const opacity = useRef(new Animated.Value(0)).current;
  const ready = !!frame && !!effect && !!box && box.width > 0 && box.height > 0;
  useEffect(() => {
    if (!ready || reveal === 'none' || duration <= 0) {
      opacity.setValue(ready ? 1 : 0);
      return;
    }
    const fade = Animated.timing(opacity, { toValue: 1, duration, delay: Math.max(0, delay),
      ...(easing && { easing: easingFor(easing) }), useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [ready, reveal === 'none', duration, delay, easing, opacity]);
  const connected = !!scene;
  useEffect(() => {
    if (!connected && typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('liquidGL: no scene context. Rendering without refraction. Wrap the screen in LiquidGLScene and keep controls outside background.');
    }
  }, [connected]);
  const styledRadius = StyleSheet.flatten(style)?.borderRadius;
  const radius = Math.max(0, Math.min(lens.radius ?? (typeof styledRadius === 'number' ? styledRadius : 24),
    (box?.width ?? width ?? Infinity)/2, (box?.height ?? height ?? Infinity)/2));
  const absolute = x != null || y != null;
  return <View testID={testID} pointerEvents={pointerEvents}
    onTouchStart={motion && typeof children !== 'function' ? play : undefined}
    onLayout={event => { measure(); onLayout?.(event); }}
    style={[{ width, height, borderRadius: radius,
      boxShadow: shadow && !motion ? '0px 5px 16px rgba(0,0,0,0.15)' : undefined },
      absolute && { position: 'absolute', left: x ?? 0, top: y ?? 0 }, style, scene?.masked && { opacity: 0 }]}>
    <View ref={content} collapsable={false} onLayout={measure} pointerEvents="box-none"
      style={styles.flex}>
      <Animated.View pointerEvents="box-none" style={[styles.flex, motion,
        motion && shadow && { borderRadius: radius, boxShadow: '0px 5px 16px rgba(0,0,0,0.15)' }]}>
        <View pointerEvents="box-none" style={[styles.content, { borderRadius: radius }]}>
          {ready && frame && box ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
            <Glass {...lens} {...box} radius={radius} frame={frame} />
          </Animated.View> : <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.fallback]} />}
          {typeof children === 'function' ? children(play) : children}
        </View>
      </Animated.View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  flex: { flexGrow: 1, flexShrink: 1 },
  content: { flexGrow: 1, flexShrink: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  fallback: { backgroundColor: 'rgba(255,255,255,0.22)' },
});

export default LiquidGL;
