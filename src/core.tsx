import React, { createContext, forwardRef, memo, useContext, useEffect,
  useImperativeHandle, useRef, useState } from 'react';
import { Animated, StyleSheet, View, type ViewProps } from 'react-native';
import { Canvas, FilterMode, ImageShader, MipmapMode, RoundedRect, Shader,
  Skia, makeImageFromView, type SkImage } from '@shopify/react-native-skia';
import { lensShader } from './shader';

type Frame = { image: SkImage; width: number; height: number };
const Background = createContext<Frame | null | undefined>(undefined);
const effect = Skia.RuntimeEffect.Make(lensShader);

export type LiquidGLHandle = { refresh(): void };
export interface LiquidGLSceneProps extends ViewProps {
  background: React.ReactNode;
  refreshKey?: string | number;
  refreshIntervalMs?: number;
  onCaptureError?: (error: unknown) => void;
}

export const LiquidGLScene = forwardRef<LiquidGLHandle, LiquidGLSceneProps>(
  function LiquidGLScene({ background, children, refreshKey, refreshIntervalMs = 0,
    onCaptureError, ...props }, ref) {
    const source = useRef<View>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [frame, setFrame] = useState<Frame | null>(null);
    const [revision, bump] = useState(0);
    const report = useRef(onCaptureError);
    report.current = onCaptureError;
    useImperativeHandle(ref, () => ({ refresh: () => bump(n => n + 1) }), []);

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
          setFrame({ ...size, image });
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

    return <View {...props}>
      <View ref={source} collapsable={false} style={StyleSheet.absoluteFill}
        onLayout={({ nativeEvent: { layout: { width, height } } }) =>
          setSize(s => s.width === width && s.height === height ? s : { width, height })}>
        {background}
      </View>
      <Background.Provider value={frame?.width === size.width && frame.height === size.height ? frame : null}>
        {children}
      </Background.Provider>
    </View>;
  }
);

export interface LiquidGLProps extends Pick<ViewProps, 'children' | 'pointerEvents' | 'testID'> {
  x: number;
  y: number;
  width: number;
  height: number;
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
  reveal?: 'fade' | 'none';
}

const Glass = memo(function Glass({ frame, x, y, width, height, radius,
  refraction = 0.01, bevelDepth = 0.08, bevelWidth = 0.15, aberration = 0,
  frost = 0, magnify = 1, tint, tiltX = 0, tiltY = 0, specular = true
}: LiquidGLProps & { frame: Frame; radius: number }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!specular) return;
    const start = Date.now();
    const timer = setInterval(() => setSeconds((Date.now() - start) / 1000), 42);
    return () => clearInterval(timer);
  }, [specular]);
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
        tint: tint ? [...tint] : [1,1,1,0], time: specular ? seconds : -1,
      }}>
        <ImageShader image={image} rect={Skia.XYWHRect(0,0,w,h)} fit="fill"
          tx="clamp" ty="clamp" sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.None }} />
      </Shader>
    </RoundedRect>
  </Canvas>;
});

export function LiquidGL({ children, shadow = true, reveal = 'fade', pointerEvents = 'box-none',
  testID, ...lens }: LiquidGLProps) {
  const frame = useContext(Background);
  const opacity = useRef(new Animated.Value(0)).current;
  const ready = !!frame && !!effect;
  useEffect(() => {
    if (!ready || reveal === 'none') {
      opacity.setValue(ready ? 1 : 0);
      return;
    }
    const fade = Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [ready, reveal, opacity]);
  if (frame === undefined) throw new Error('LiquidGL requires LiquidGLScene');
  const { x, y, width, height } = lens;
  if (width <= 0 || height <= 0) return null;
  const radius = Math.max(0, Math.min(lens.radius ?? 24, width/2, height/2));
  return <View testID={testID} pointerEvents={pointerEvents}
    style={{ position: 'absolute', left: x, top: y, width, height, borderRadius: radius,
      boxShadow: shadow ? '0px 5px 16px rgba(0,0,0,0.15)' : undefined }}>
    <View pointerEvents="box-none" style={[styles.content, { borderRadius: radius }]}>
      {ready && frame ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
        <Glass {...lens} radius={radius} frame={frame} />
      </Animated.View> : <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.fallback]} />}
      {children}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  content: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  fallback: { backgroundColor: 'rgba(255,255,255,0.22)' },
});

export default LiquidGL;
