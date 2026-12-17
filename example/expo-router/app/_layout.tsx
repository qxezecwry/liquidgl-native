import React, { useRef } from 'react';
import { Stack } from 'expo-router';
import { LiquidGLScene, type LiquidGLHandle } from 'liquidgl-native';

export default function RootLayout() {
  const scene = useRef<LiquidGLHandle>(null);
  return (
    <LiquidGLScene mode="app" ref={scene}>
      <Stack screenOptions={{ headerShown: false }}
        screenListeners={{ transitionEnd: () => scene.current?.refresh() }} />
    </LiquidGLScene>
  );
}
