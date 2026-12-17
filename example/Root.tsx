import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { LiquidGLScene, LiquidButton, LiquidSwitch } from 'liquidgl-native';

export default function App() {
  return (
    <LiquidGLScene>
      <HomeScreen />
    </LiquidGLScene>
  );
}

function HomeScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: '#1b2656', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', top: '25%', left: '25%',
        width: 290, height: 290, borderRadius: 145, backgroundColor: '#ad3859' }} />
      <Text style={{ color: 'white', marginHorizontal: 24, fontSize: 24 }}>Настройки</Text>
      <SoundControls />
    </View>
  );
}

function SoundControls() {
  const [sound, setSound] = useState(true);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', margin: 24, gap: 12 }}>
      <LiquidButton style={{ flex: 1 }} onPress={() => setSound(v => !v)}>
        {sound ? 'Выключить звук' : 'Включить звук'}
      </LiquidButton>
      <LiquidSwitch accessibilityLabel="Звук" value={sound} onValueChange={setSound} />
    </View>
  );
}
