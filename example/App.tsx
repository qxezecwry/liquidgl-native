import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LiquidButton, LiquidGLScene, LiquidSlider, LiquidSwitch } from 'liquidgl-native';

// Put the scene here once. Components further down use its context.
export default function App() {
  const [warm, setWarm] = useState(false);
  return (
    <LiquidGLScene mode="app" refreshKey={Number(warm)}
      onCaptureError={error => console.warn('Снимок сцены', error)}>
      <View style={styles.screen}>
        <View pointerEvents="none" style={[styles.orb, { backgroundColor: warm ? '#e85536' : '#2c62ed' }]} />
        <View pointerEvents="none" style={styles.stripe} />
        <Settings warm={warm} setWarm={setWarm} />
      </View>
    </LiquidGLScene>
  );
}

function Settings({ warm, setWarm }: { warm: boolean; setWarm: (next: boolean) => void }) {
  const [frost, setFrost] = useState(2);
  return (
    <View style={styles.controls}>
      <View style={styles.row}>
        <Text style={styles.title}>Тёплый фон</Text>
        <LiquidSwitch accessibilityLabel="Тёплый фон" value={warm} onValueChange={setWarm} />
      </View>
      <Text style={styles.label}>Матовость кнопки · {frost}</Text>
      <LiquidSlider accessibilityLabel="Матовость кнопки" value={frost}
        maximumValue={8} step={0.5} onValueChange={setFrost} />
      <LiquidButton height={64} frost={frost} magnify={1.12}
        tint={[0.4, 0.5, 0.8, 0.65]} onPress={() => setFrost(0)}>
        Сделать прозрачной
      </LiquidButton>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#111932', justifyContent: 'center', overflow: 'hidden' },
  orb: { position: 'absolute', width: 380, height: 380, left: '32%', borderRadius: 190 },
  stripe: { position: 'absolute', width: 36, height: '140%', left: '25%',
    backgroundColor: '#52e1c4', transform: [{ rotate: '-22deg' }] },
  controls: { marginHorizontal: 24, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: 'white', fontSize: 20, fontWeight: '700' },
  label: { color: 'white', fontSize: 16, fontWeight: '600' },
});
