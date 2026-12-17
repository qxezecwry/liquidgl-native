import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { LiquidGLScene, LiquidButton, LiquidSlider, LiquidSwitch } from 'liquidgl-native';

export default function FlexScreen() {
  const [level, setLevel] = useState(0.5);
  const [sound, setSound] = useState(true);
  return (
    <LiquidGLScene mode="layers" style={{ flex: 1, justifyContent: 'flex-end' }}>
      <View style={{ flex: 1, backgroundColor: '#19284c', justifyContent: 'center' }}>
        <Text style={{ color: 'white', fontSize: 32, padding: 24 }}>Ночной эфир</Text>
      </View>
      <View style={{ height: 240, flexDirection: 'row', backgroundColor: '#285691' }}>
        <View style={{ flex: 1, backgroundColor: '#943f63' }} />
        <View style={{ flex: 2 }} />
      </View>

      <View pointerEvents="box-none" style={{ margin: 24, gap: 16 }}>
        <LiquidSlider value={level} onValueChange={setLevel}
          disabled={!sound} accessibilityLabel="Громкость" />
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <LiquidButton style={{ flex: 1 }} onPress={() => setLevel(0.5)}>
            Сбросить · {Math.round(level * 100)}%
          </LiquidButton>
          <LiquidSwitch value={sound} onValueChange={setSound} accessibilityLabel="Звук" />
        </View>
      </View>
    </LiquidGLScene>
  );
}
