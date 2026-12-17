import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LiquidGLScene, LiquidGL } from 'liquidgl-native';

export default function App() {
  const { width, height } = useWindowDimensions();
  const [matte, setMatte] = useState(false);
  const w = Math.min(320, width - 48);
  return (
    <LiquidGLScene style={{ flex: 1 }} background={
      <View style={{ flex: 1, backgroundColor: '#142054', justifyContent: 'center' }}>
        <View style={styles.orb} />
        {Array.from({ length: 14 }, (_, i) =>
          <View key={i} style={[styles.line, { marginLeft: i * 7 }]} />)}
      </View>
    }>
      <LiquidGL x={(width-w)/2} y={height/2-60} width={w} height={120}
        radius={42} frost={matte ? 4 : 0} aberration={0.06}
        tint={[0.52,0.65,0.94,0.65]} magnify={1.08}>
        <Pressable accessibilityRole="button" onPress={() => setMatte(v => !v)} style={styles.button}>
          <Text style={styles.label}>{matte ? 'Сделать прозрачным' : 'Сделать матовым'}</Text>
        </Pressable>
      </LiquidGL>
    </LiquidGLScene>
  );
}

const styles = StyleSheet.create({
  orb: { position: 'absolute', right: -80, top: '34%', width: 330, height: 330,
    borderRadius: 165, backgroundColor: '#fa6042' },
  line: { height: 4, marginVertical: 10, backgroundColor: '#ffffff60',
    transform: [{ rotate: '-22deg' }], width: '110%' },
  button: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  label: { color: 'white', fontWeight: '700', fontSize: 20, textShadowColor: '#0009',
    textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } },
});
