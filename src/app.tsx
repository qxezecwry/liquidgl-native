import React, { forwardRef, useCallback, useEffect, useImperativeHandle,
  useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { Canvas, Image, makeImageFromView, type SkImage } from '@shopify/react-native-skia';
import { Background, useImageRefresh, type LiquidGLHandle, type LiquidGLSceneProps } from './core';

type Size = { width: number; height: number };
type Frame = Size & { image: SkImage };
type Phase = 'idle' | 'preview' | 'cover' | 'capture';
const zero = { width: 0, height: 0 };

// Keep the original application mounted. Only the opacity of each lens changes.
// A temporary copy of the previous UI is a sibling, never part of the source.
export const AppScene = forwardRef<LiquidGLHandle, LiquidGLSceneProps>(
  function AppScene({ children, refreshKey, refreshIntervalMs = 0, onCaptureError,
    style, onLayout, ...props }, ref) {
    const root = useRef<View>(null);
    const [size, setSize] = useState(zero);
    const [frame, setFrame] = useState<Frame | null>(null);
    const [cover, setCover] = useState<SkImage | null>(null);
    const [phase, setPhase] = useState<Phase>('idle');
    const [active, setActive] = useState(AppState.currentState == null || AppState.currentState === 'active');
    const [count, setCount] = useState(0);
    const { watched, revision, refresh } = useImageRefresh(children);
    const register = useCallback(() => {
      setCount(n => n + 1);
      refresh();
      return () => setCount(n => n - 1);
    }, [refresh]);
    useImperativeHandle(ref, () => ({ refresh }), [refresh]);
    const report = useRef(onCaptureError);
    report.current = onCaptureError;

    useEffect(() => {
      const sub = AppState.addEventListener('change', state => setActive(state === 'active'));
      return () => sub.remove();
    }, []);

    const enabled = active && count > 0 && size.width > 0 && size.height > 0;
    const valid = frame?.width === size.width && frame.height === size.height ? frame : null;
    const pending = useRef(false);
    useEffect(() => {
      pending.current = true;
    }, [revision, refreshKey, size, enabled]);

    useEffect(() => {
      if (!enabled) {
        setFrame(null);
        setCover(null);
        setPhase('idle');
        return;
      }
      if (phase !== 'idle') return;
      const start = () => {
        pending.current = false;
        setPhase(valid ? 'preview' : 'capture');
      };
      if (pending.current) {
        start();
      } else if (refreshIntervalMs > 0) {
        const timer = setTimeout(start, Math.max(100, refreshIntervalMs));
        return () => clearTimeout(timer);
      }
    }, [enabled, phase, revision, refreshKey, size, valid, refreshIntervalMs]);

    useEffect(() => {
      if (!enabled || phase === 'idle') return;
      let cancelled = false;
      let id = 0;
      function settle() {
        setPhase('idle');
        setCover(null);
      }
      function fail(error: unknown) {
        if (cancelled) return;
        cancelled = true;
        cancelAnimationFrame(id);
        settle();
        report.current?.(error);
      }
      // Never leave an invisible control or a frozen interface on capture failure.
      const timeout = setTimeout(() => fail(new Error('liquidGL: app capture timed out')), 1500);
      async function snapshot() {
        try {
          const image = await makeImageFromView(root);
          if (cancelled) {
            image?.dispose();
            return;
          }
          if (!image) throw new Error('liquidGL: empty app snapshot');
          if (phase === 'preview') {
            setCover(image);
            setPhase('cover');
          } else {
            setFrame({ ...size, image });
            settle();
          }
        } catch (error) {
          fail(error);
        }
      }
      id = requestAnimationFrame(() => {
        if (phase === 'cover') {
          // Give the separate Canvas a frame to draw before masking the lenses.
          id = requestAnimationFrame(() => setPhase('capture'));
        } else {
          id = requestAnimationFrame(snapshot);
        }
      });
      return () => {
        cancelled = true;
        clearTimeout(timeout);
        cancelAnimationFrame(id);
      };
    }, [enabled, phase, size]);

    const context = useMemo(() => ({
      root, register, frame: valid, sourceBox: { ...size, x: 0, y: 0 },
      masked: enabled && phase === 'capture',
    }), [register, size, valid, enabled, phase]);
    return <View style={[StyleSheet.flatten(style)?.height == null && styles.root, style]}
      {...props} onLayout={onLayout}>
      <View ref={root} collapsable={false} style={[styles.root,
        { backgroundColor: StyleSheet.flatten(style)?.backgroundColor }]}
        onLayout={({ nativeEvent: { layout: { width, height } } }) => {
          setSize(old => old.width === width && old.height === height ? old : { width, height });
        }}>
        {Array.isArray(watched)
          ? React.createElement(Background.Provider, { value: context }, ...watched)
          : <Background.Provider value={context}>{watched}</Background.Provider>}
      </View>
      {active && cover && <View pointerEvents="none" accessible={false}
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}>
        <Canvas style={StyleSheet.absoluteFill}>
          <Image image={cover} x={0} y={0} width={size.width} height={size.height} fit="fill" />
        </Canvas>
      </View>}
    </View>;
  }
);

const styles = StyleSheet.create({ root: { flex: 1 } });
