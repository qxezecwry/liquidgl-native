import React, { Children, forwardRef, isValidElement } from 'react';
import { LiquidGL, LiquidGLScene as Scene, type LiquidGLHandle, type LiquidGLSceneProps } from './core';
import { AppScene } from './app';
import * as popups from './popups';
import * as controls from './controls';

/** Marks the foreground boundary when controls are hidden behind a custom component. */
export function LiquidOverlay({ children }: React.PropsWithChildren) {
  return <>{children}</>;
}

const lenses = new Set<unknown>([LiquidGL, LiquidOverlay, ...Object.values(controls), ...Object.values(popups)]);

function containsGlass(node: React.ReactNode): boolean {
  if (!isValidElement<{ children?: React.ReactNode }>(node)) return false;
  if (lenses.has(node.type)) return true;
  if (node.type === LiquidGLScene) return false;
  const inner = node.props.children;
  if (Array.isArray(inner)) return inner.some(containsGlass);
  return containsGlass(inner);
}

export const LiquidGLScene = forwardRef<LiquidGLHandle, LiquidGLSceneProps>(
  function AutoScene({ mode, background, children, ...props }, ref) {
    if (background !== undefined) {
      return <Scene {...props} ref={ref} background={background}>{children}</Scene>;
    }
    // Sibling count changes with conditional UI. Never move a navigator into
    // the capture-only subtree unless the caller opted into separate layers.
    const explicitOverlay = !mode && Children.toArray(children).some(
      node => isValidElement(node) && node.type === LiquidOverlay
    );
    if (mode !== 'layers' && !explicitOverlay) {
      return <AppScene {...props} ref={ref}>{children}</AppScene>;
    }
    // Never capture the overlay itself. Keep both layers mounted while refreshing.
    const nodes = Children.toArray(children);
    const first = nodes.findIndex(containsGlass);
    const boundary = first < 0 ? Math.min(1, nodes.length) : first;
    return <Scene {...props} ref={ref} background={nodes.slice(0, boundary)}>
      {nodes.slice(boundary)}
    </Scene>;
  }
);
