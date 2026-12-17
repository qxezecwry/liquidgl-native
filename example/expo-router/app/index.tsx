import React from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { LiquidButton } from 'liquidgl-native';

export default function Home() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#141d40' }}>
      <View pointerEvents="none" style={{ position: 'absolute', right: 0,
        top: 0, bottom: 0, width: '35%', backgroundColor: '#79419e' }} />
      <Text style={{ color: 'white', fontSize: 26, marginBottom: 24 }}>Главная</Text>
      <LiquidButton magnify={1.15} onPress={() => router.push('/settings')}>
        Открыть настройки
      </LiquidButton>
    </View>
  );
}
