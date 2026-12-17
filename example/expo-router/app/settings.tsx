import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { LiquidButton, LiquidSwitch } from 'liquidgl-native';

export default function Settings() {
  const router = useRouter();
  const [matte, setMatte] = useState(true);
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 24, backgroundColor: '#253659' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0,
        top: 0, bottom: 0, width: '30%', backgroundColor: '#97384f' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: 'white', fontSize: 18 }}>Матовое стекло</Text>
        <LiquidSwitch accessibilityLabel="Матовое стекло" value={matte} onValueChange={setMatte} />
      </View>
      <LiquidButton frost={matte ? 6 : 0} onPress={() => router.canGoBack() ? router.back() : router.replace('/')}>
        На главную
      </LiquidButton>
    </View>
  );
}
