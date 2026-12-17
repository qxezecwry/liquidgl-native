import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { LiquidGLScene, LiquidActionSheet, LiquidAlert, LiquidButton,
  LiquidPrompt, LiquidToast } from 'liquidgl-native';

const motion = {
  transitions: {
    enter: { duration: 200, easing: 'easeOut', distance: 16, scale: 0.98 },
    exit: { duration: 140, easing: 'easeIn', distance: 12, scale: 0.99 },
  },
  animation: { preset: 'subtle', intensity: 0.6 },
  specularSpeed: 0.5,
} as const;

export default function Popups() {
  const [name, setName] = useState('Черновик');
  const [panel, setPanel] = useState<'menu' | 'rename' | 'delete' | null>(null);
  const [notice, setNotice] = useState('');
  const close = () => setPanel(null);

  return <LiquidGLScene style={{ flex: 1 }} background={
    <View style={{ flex: 1, backgroundColor: '#182454' }}>
      <View style={{ height: '55%', backgroundColor: '#6250b9', borderBottomRightRadius: 180 }} />
    </View>
  }>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      <Text style={{ color: 'white', fontSize: 24 }}>{name || 'Нет документа'}</Text>
      {!!name && <LiquidButton width={180} title="Действия" onPress={() => setPanel('menu')} />}
    </View>
    <LiquidActionSheet {...motion} visible={panel === 'menu'} onDismiss={close} title={name}
      actions={[
        { text: 'Переименовать', onPress: () => setPanel('rename') },
        { text: 'Удалить', style: 'destructive', onPress: () => setPanel('delete') },
        { text: 'Отмена', style: 'cancel' },
      ]} />
    <LiquidPrompt {...motion} visible={panel === 'rename'} onDismiss={close} title="Имя документа"
      initialValue={name} confirmText="Сохранить" inputProps={{ maxLength: 60 }}
      onSubmit={value => {
        if (!value.trim()) return setNotice('Имя осталось прежним');
        setName(value.trim());
        setNotice('Имя сохранено');
      }} />
    <LiquidAlert {...motion} visible={panel === 'delete'} onDismiss={close}
      title="Удалить документ?" message={name}
      actions={[
        { text: 'Отмена', style: 'cancel' },
        { text: 'Удалить', style: 'destructive', onPress: () => {
          setName('');
          setNotice('Документ удалён');
        } },
      ]} />
    <LiquidToast {...motion} visible={!!notice} message={notice} onDismiss={() => setNotice('')} />
  </LiquidGLScene>;
}
