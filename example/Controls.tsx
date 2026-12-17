import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import {
  LiquidGLScene, LiquidButton, LiquidIconButton, LiquidCard, LiquidInput,
  LiquidSwitch, LiquidSlider, LiquidProgress, LiquidTabBar, LiquidSegmentedControl, LiquidLoupe,
} from 'liquidgl-native';

const tabs = [
  { key: 'mix', label: 'Микс' },
  { key: 'radio', label: 'Радио' },
  { key: 'saved', label: 'Моё' },
];
const modes = [{ key: 'soft', label: 'Мягкий' }, { key: 'live', label: 'Живой' }];

export default function Controls() {
  const [playing, play] = useState(false);
  const [volume, setVolume] = useState(45);
  const [mode, setMode] = useState('soft');
  const [tab, setTab] = useState('mix');
  const [title, setTitle] = useState('');
  const [enabled, toggle] = useState(true);
  const glass = { specular: false, tint: [0.3, 0.4, 0.6, 0.55] } as const;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#0c1022' }}
      keyboardShouldPersistTaps="handled" contentContainerStyle={{ alignItems: 'center', paddingVertical: 56 }}>
      <LiquidGLScene style={{ width: 320, height: 610 }}
        background={
          <View style={{ flex: 1, backgroundColor: '#22265a', overflow: 'hidden' }}>
            <View style={{ position: 'absolute', top: 54, left: 80, width: 340, height: 340,
              backgroundColor: '#b44161', borderRadius: 170 }} />
            {Array.from({ length: 22 }, (_, i) =>
              <View key={i} style={{ backgroundColor: '#fff3', height: 3, width: 420,
                marginVertical: 14, marginLeft: -48, transform: [{ rotate: '-22deg' }] }} />)}
          </View>
        }>
        <LiquidInput properties={{ ...glass, animation: 'slideUp' }} x={12} y={16} width={236}
          value={title} onChangeText={setTitle} placeholder="Название микса"
          accessibilityLabel="Название микса" />
        <LiquidIconButton properties={glass} x={260} y={16} size={52}
          accessibilityLabel="Очистить название" onPress={() => setTitle('')}>×</LiquidIconButton>
        <LiquidCard properties={glass} x={12} y={84} width={296} height={106} frost={2}>
          <Text style={{ color: '#ccc' }}>{tabs.find(t => t.key === tab)?.label} · {playing ? 'Играет' : 'Пауза'}</Text>
          <Text numberOfLines={1} style={{ color: 'white', fontSize: 22, marginTop: 10 }}>
            {title || 'Ночной эфир'}
          </Text>
        </LiquidCard>
        <LiquidButton properties={{ ...glass, animation: { preset: 'liquid', duration: 450, delay: 120 } }} x={12} y={206} width={208}
          title={playing ? 'Пауза' : 'Играть'} onPress={() => play(v => !v)} />
        <LiquidSwitch properties={glass} x={236} y={210} value={enabled} onValueChange={toggle}
          accessibilityLabel="Включить звук" />
        <LiquidSlider properties={glass} x={12} y={276} width={296} value={volume} maximumValue={100}
          step={5} onValueChange={setVolume} disabled={!enabled} accessibilityLabel="Громкость" />
        <LiquidProgress properties={glass} x={12} y={340} width={296}
          value={enabled ? volume/100 : 0} accessibilityLabel="Уровень звука" />
        <LiquidSegmentedControl properties={glass} x={12} y={372} width={296}
          tabs={modes} value={mode} onValueChange={setMode} />
        <LiquidLoupe x={12} y={432} size={74} magnify={mode === 'live' ? 2 : 1.3} />
        <LiquidTabBar properties={glass} x={12} y={524} width={296}
          tabs={tabs} value={tab} onValueChange={setTab} />
      </LiquidGLScene>
    </ScrollView>
  );
}
