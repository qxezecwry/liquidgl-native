import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps,
  type TextStyle } from 'react-native';
import { PopupHost, PopupMotion, type LiquidTransitions } from './transitions';
import { LiquidGL } from './core';
import type { LiquidControlProps } from './controls';

type TextAppearance = StyleProp<TextStyle>;
type Popup = Omit<LiquidControlProps, 'x' | 'y' | 'pointerEvents'> & {
  visible: boolean;
  transitions?: LiquidTransitions;
  onDismiss: () => void;
  message?: string;
  messageStyle?: TextAppearance;
};

export type LiquidAction = {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
  disabled?: boolean;
  labelStyle?: TextAppearance;
};

export type LiquidAlertProps = Popup & {
  title: string;
  titleStyle?: TextAppearance;
  labelStyle?: TextAppearance;
  actions?: readonly LiquidAction[];
  dismissOnBackdropPress?: boolean;
};

export type LiquidActionSheetProps = Omit<LiquidAlertProps, 'title' | 'actions'> & {
  title?: string;
  actions: readonly LiquidAction[];
};

type PanelProps = Omit<LiquidAlertProps, 'title'> & {
  title?: string;
  sheet?: boolean;
  children?: React.ReactNode;
};

function Panel({ visible: _visible, transitions, onDismiss, title, message, titleStyle, messageStyle,
  labelStyle, actions, sheet = false, dismissOnBackdropPress = sheet,
  children, properties, style, radius = 26, ...lens }: PanelProps) {
  const { visible, disabled, style: motion } = useContext(PopupMotion);
  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    return () => sub.remove();
  }, [visible, onDismiss]);


  const buttons: readonly LiquidAction[] = actions?.length ? actions : [{ text: 'OK' }];
  const horizontal = !sheet && buttons.length === 2;
  // Stay in the scene's native view hierarchy so the lens can measure its source.
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    accessibilityViewIsModal={visible} accessibilityElementsHidden={!visible}
    importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
    pointerEvents={visible ? 'auto' : 'none'} onAccessibilityEscape={onDismiss}
    style={[s.overlay, sheet && s.bottom]}>
    <Animated.View style={[s.backdrop, { opacity: motion.opacity }]}>
      <Pressable accessible={false} style={StyleSheet.absoluteFill}
        onPress={() => { if (dismissOnBackdropPress) onDismiss(); }} />
    </Animated.View>
    <Animated.View style={[s.panel, !lens.width && s.full, sheet && s.sheet, motion]}>
      <LiquidGL reveal="none" radius={radius} {...lens} {...properties} pointerEvents="auto"
        {...(disabled && { animation: 'none' as const, reveal: 'none' as const, specularSpeed: 0 })}
        style={[{ flexShrink: 1 }, style]}>
        <ScrollView style={s.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
          {!!(title || message || children) && <View style={s.header}>
            {!!title && <Text accessibilityRole="header" style={[s.title, titleStyle]}>{title}</Text>}
            {!!message && <Text style={[s.message, messageStyle]}>{message}</Text>}
            {children}
          </View>}
          <View style={horizontal && s.row}>
            {buttons.map((action, i) => <Pressable key={i} accessibilityRole="button"
              disabled={action.disabled} accessibilityState={{ disabled: !!action.disabled }}
              onPress={() => { onDismiss(); action.onPress?.(); }}
              style={({ pressed }) => [s.action, horizontal && s.cell, horizontal && i === 1 && s.divider,
                pressed && s.pressed, action.disabled && s.disabled]}>
              <Text style={[s.label, action.style === 'cancel' && s.bold,
                action.style === 'destructive' && s.danger, labelStyle, action.labelStyle]}>
                {action.text}
              </Text>
            </Pressable>)}
          </View>
        </ScrollView>
      </LiquidGL>
    </Animated.View>
  </KeyboardAvoidingView>;
}

export function LiquidAlert(props: LiquidAlertProps) {
  return <PopupHost visible={props.visible} transitions={props.transitions} preset="scale">
    <Panel {...props} />
  </PopupHost>;
}

export function LiquidActionSheet(props: LiquidActionSheetProps) {
  return <PopupHost visible={props.visible} transitions={props.transitions} preset="slideUp">
    <Panel {...props} sheet />
  </PopupHost>;
}

export type LiquidPromptProps = Omit<LiquidAlertProps, 'actions'> & {
  initialValue?: string;
  inputProps?: Omit<TextInputProps, 'value' | 'defaultValue'>;
  confirmText?: string;
  cancelText?: string;
  onSubmit: (text: string) => void;
};

export function LiquidPrompt(props: LiquidPromptProps) {
  return <PopupHost visible={props.visible} transitions={props.transitions} preset="scale">
    <PromptBody {...props} />
  </PopupHost>;
}

function PromptBody({ initialValue = '', inputProps, confirmText = 'OK', cancelText = 'Отмена',
  onSubmit, ...props }: LiquidPromptProps) {
  const [value, setValue] = useState(initialValue);
  const { visible } = useContext(PopupMotion);
  const input = useRef<TextInput>(null);
  const wasVisible = useRef(true);
  useEffect(() => {
    if (!visible) input.current?.blur();
    if (visible && !wasVisible.current) {
      setValue(initialValue);
      if (inputProps?.autoFocus !== false) input.current?.focus();
    }
    wasVisible.current = visible;
  }, [visible, initialValue, inputProps?.autoFocus]);
  return <Panel {...props} actions={[
    { text: cancelText, style: 'cancel' },
    { text: confirmText, onPress: () => onSubmit(value) },
  ]}>
    <TextInput ref={input} autoFocus placeholderTextColor="#ffffff99" {...inputProps}
      style={[s.input, inputProps?.style]} value={value}
      onChangeText={text => { setValue(text); inputProps?.onChangeText?.(text); }} />
  </Panel>;
}

export type LiquidToastProps = Popup & {
  message: string;
  durationMs?: number;
  position?: 'top' | 'bottom';
  offset?: number;
};

export function LiquidToast(props: LiquidToastProps) {
  const { visible, message, onDismiss, durationMs = 3000 } = props;
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useEffect(() => {
    if (!visible || durationMs <= 0) return;
    const timer = setTimeout(() => dismiss.current(), durationMs);
    return () => clearTimeout(timer);
  }, [visible, durationMs, message]);

  return <PopupHost visible={visible} transitions={props.transitions}
    preset={props.position === 'top' ? 'slideDown' : 'slideUp'}>
    <ToastBody {...props} />
  </PopupHost>;
}

function ToastBody({ visible: _visible, transitions, durationMs, message, onDismiss,
  position = 'bottom', offset = 48, properties, style, messageStyle, ...lens }: LiquidToastProps) {
  const { visible, disabled, style: motion } = useContext(PopupMotion);
  return <Animated.View pointerEvents={visible ? 'box-none' : 'none'} accessibilityElementsHidden={!visible}
    importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
    style={[s.toast, { [position]: offset }, motion]}>
    <LiquidGL reveal="none" radius={22} {...lens} {...properties}
      {...(disabled && { animation: 'none' as const, reveal: 'none' as const, specularSpeed: 0 })} style={[s.bubble, style]}>
      <Pressable accessibilityRole="alert" accessibilityLiveRegion="polite"
        style={s.toastContent} onPress={onDismiss}>
        <Text style={[s.message, messageStyle]}>{message}</Text>
      </Pressable>
    </LiquidGL>
  </Animated.View>;
}

const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 100, alignItems: 'center',
    justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 36 },
  bottom: { justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: '#080c183d' },
  panel: { maxWidth: 340, maxHeight: '100%', flexShrink: 1 },
  full: { width: '100%' },
  sheet: { maxWidth: 540 },
  scroll: { width: '100%', flexGrow: 0, backgroundColor: '#10142399' },
  header: { padding: 22, gap: 8 },
  title: { color: 'white', fontSize: 19, fontWeight: '700', textAlign: 'center' },
  message: { color: 'white', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  row: { flexDirection: 'row' },
  action: { minHeight: 52, padding: 12, justifyContent: 'center', alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#ffffff40' },
  cell: { flex: 1 },
  divider: { borderLeftWidth: StyleSheet.hairlineWidth },
  pressed: { backgroundColor: '#ffffff22' },
  disabled: { opacity: 0.4 },
  label: { color: 'white', fontSize: 17, textAlign: 'center' },
  bold: { fontWeight: '700' },
  danger: { color: '#ff8585' },
  input: { marginTop: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16,
    backgroundColor: '#00000040', color: 'white', borderRadius: 12 },
  toast: { position: 'absolute', left: 20, right: 20, alignItems: 'center', zIndex: 101 },
  bubble: { maxWidth: '100%' },
  toastContent: { backgroundColor: '#10142399', paddingHorizontal: 20, paddingVertical: 12,
    alignSelf: 'stretch' },
});
