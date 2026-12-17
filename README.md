# liquidgl-native

Стеклянные кнопки, панели, диалоги и линзы для React Native на iOS и Android. Модуль переносит оптику [liquidGL от NaughtyDuk](https://github.com/naughtyduk/liquidGL/tree/88f681ab7035fd55b04f63edff1841e32c4199e9) в шейдер SkSL. Внутри линзы можно размещать обычные компоненты React Native, включая текст и кнопки.

**Документация ветки `main`** · [Демо App.tsx](example/App.tsx) · [Исходники](src/index.tsx) · [Шейдер](src/shader.ts) · [MIT](LICENSE)

[С чего начать](#с-чего-начать) · [Expo Router](#expo-router) · [Одна сцена на приложение](#одна-сцена-на-приложение) · [Без background и координат](#сцена-без-background-и-координат) · [Готовые компоненты](#готовые-компоненты) · [Диалоги и уведомления](#диалоги-и-уведомления) · [Анимации окон](#анимации-окон) · [Размещение сцены](#куда-поставить-сцену) · [Установка](#установка) · [Первый экран](#первый-экран) · [Координаты](#координаты) · [API](#api) · [Обновление фона](#обновление-фона) · [Примеры](#примеры) · [Производительность](#производительность) · [Диагностика](#диагностика) · [Ограничения](#ограничения)

## С чего начать

| Задача | Откройте | Что проверить |
|---|---|---|
| Одна сцена для всего приложения | [App.tsx](example/App.tsx) | Измените фон переключателем и матовость кнопки ползунком |
| Минимальная обёртка | [Root.tsx](example/Root.tsx) | Кнопка и переключатель внутри вложенного компонента используют общее состояние |
| Навигация в Expo Router | [Пример с двумя экранами](example/expo-router/README.md) | Перейдите в настройки и вернитесь. Фон обновляется после перехода |
| Базовые элементы | [Controls.tsx](example/Controls.tsx) | Ввод, кнопки, переключатель, ползунок, индикатор, лупа, карточка и панели |
| Диалоги и уведомления | [Popups.tsx](example/Popups.tsx) | Откройте меню, переименуйте документ и подтвердите удаление |
| Раздельный фон и элементы с flex | [Flex.tsx](example/Flex.tsx) | Включён `mode="layers"`, граница определяется по порядку JSX |
| Явный фон и координаты | [Manual.tsx](example/Manual.tsx) | Одна линза по центру с переключением матовости |

Для приложения без роутера скопируйте выбранный автономный пример в `App.tsx` тестового проекта. В существующем приложении достаточно один раз обернуть корневой компонент. Если сцена уже есть, переносите только содержимое экрана. [Все примеры из main](https://github.com/qxezecwry/liquidgl-native/tree/main/example) доступны отдельно от архива версии 0.8.0.

### Как выбрать режим

- **`app`** используется по умолчанию. Подходит для вложенных кнопок в обычных экранах и навигаторах. Ни число дочерних элементов, ни условный рендеринг рядом с навигатором не меняют режим.
- **`layers`** удобен для закреплённой панели над списком. Задайте `background` или укажите `mode="layers"` и поместите фоновые компоненты перед стеклом. Явный `background` всегда имеет приоритет. Без свойства `mode` прямой дочерний `LiquidOverlay` также выбирает `layers`.

Если меняется сам фон, обновите `refreshKey` или вызовите `ref.current?.refresh()` после изменения. Когда меняется только матовость или значение ползунка, новый снимок не требуется.

## Установка

Команды ниже устанавливают ветку `main`. Диалоги, уведомления и настройки переходов доступны в этой ветке. Для проекта на [v0.8.0](https://github.com/qxezecwry/liquidgl-native/tree/v0.8.0) используйте документацию соответствующего тега.

Проект поставляется в виде TSX. Metro обрабатывает исходники вместе с приложением. Отдельная сборка библиотеки не требуется. Имя для импорта после установки с GitHub — `liquidgl-native`.

| Зависимость | Диапазон из [package.json](package.json) | Проверка TypeScript |
|---|---|---|
| React | `^19.0.0` | 19.2.0 |
| React Native | `>=0.83.0 <1` | 0.83.1 |
| @shopify/react-native-skia | `>=2.4.18 <3` | 2.4.18 |

Диапазоны описывают требования модуля. Проверьте также совместимость версий React и React Native между собой. Нативный запуск на iOS и Android пока не проверен.

### Expo

Сначала установите версию Skia для вашего Expo SDK. [Инструкция Expo](https://docs.expo.dev/versions/latest/sdk/skia/)

```sh
npx expo install @shopify/react-native-skia
npm install https://github.com/qxezecwry/liquidgl-native/archive/refs/heads/main.tar.gz
npx expo start
```

Если версия Skia для вашего SDK не входит в таблицу, проверьте возможность обновления SDK. В собственном development build после добавления нативной зависимости пересоберите клиент. Для Expo Router используйте корневой layout ниже.

### Expo Router

В существующем проекте оставьте провайдеры, настройки навигации и маршруты на месте. Оберните корневой `Stack` в файле `app/_layout.tsx` или `src/app/_layout.tsx`. [Как устроены layout-файлы Expo Router](https://docs.expo.dev/router/basics/navigation-layouts/)

```tsx
import React, { useRef } from 'react';
import { Stack } from 'expo-router';
import { LiquidGLScene, type LiquidGLHandle } from 'liquidgl-native';

export default function RootLayout() {
  const scene = useRef<LiquidGLHandle>(null);
  return (
    <LiquidGLScene mode="app" ref={scene}>
      <Stack screenOptions={{ headerShown: false }}
        screenListeners={{ transitionEnd: () => scene.current?.refresh() }} />
    </LiquidGLScene>
  );
}
```

На экранах импортируйте элементы из `liquidgl-native`. Вторую сцену на каждой странице добавлять не нужно. [Главная](example/expo-router/app/index.tsx) · [Настройки](example/expo-router/app/settings.tsx) · [Инструкция по запуску](example/expo-router/README.md)

### React Native CLI

Из корня приложения с React Native 0.83.1 и React 19.2.0 выполните

```sh
npm install @shopify/react-native-skia@2.4.18 https://github.com/qxezecwry/liquidgl-native/archive/refs/heads/main.tar.gz
```

- **iOS**. На macOS выполните `cd ios`, затем `pod install` (с Bundler — `bundle exec pod install`). Вернитесь в корень проекта и запустите `npx react-native run-ios`.
- **Android**. Убедитесь, что установлен Android NDK. Запустите `npx react-native run-android`. Если сборка запрашивает CMake, установите указанную версию через SDK Manager. [Установка и настройка Skia](https://shopify.github.io/react-native-skia/docs/getting-started/installation/)

### Если Skia уже установлена

При совместимых зависимостях достаточно одной команды. Для установки через Git используйте

```sh
npm install "github:qxezecwry/liquidgl-native#main"
```

Без Git используйте HTTPS-архив из инструкции для Expo. Сохраните lock-файл приложения, чтобы зафиксировать установленную ревизию. Для удаления модуля выполните `npm uninstall liquidgl-native`.

## Одна сцена на приложение

Оберните корневой компонент приложения в `LiquidGLScene`. По умолчанию сцена использует `app` независимо от числа детей. Условные элементы, уведомления и соседи навигатора не переключают режим. Внутри можно использовать обычную разметку и стеклянные компоненты на любой глубине. `LiquidOverlay` и координаты не нужны.

```tsx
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
```

[Полный пример Root.tsx](example/Root.tsx) · [Реализация AppScene](src/app.tsx)

**Навигация.** Оберните `NavigationContainer` или корневой `Stack` в файле `app/_layout.tsx` Expo Router. Для явной фиксации режима задайте `mode="app"`. Для пересъёмки после перехода на уже смонтированный экран вызывайте `ref.current?.refresh()` по завершении перехода. То же относится к остановке прокрутки и загрузке фото внутри пользовательских компонентов. Нативный `Modal` и порталы вне захватываемого View требуют собственной сцены внутри модального окна или портала.

**Как работает снимок.** Линзы регистрируются в ближайшей сцене. При появлении линзы, изменении размера сцены или возвращении приложения на передний план модуль снимает дерево с временно прозрачными линзами и их содержимым. Положение элементов сохраняется. На повторных захватах поверх интерфейса кратковременно показывается копия предыдущего кадра. Это два снимка видимой области приложения, они остаются в памяти процесса, модуль не записывает их на диск и не отправляет по сети. Для экранов с чувствительными данными предпочтительнее ограничить область снимка явным `background`. При потере активности сцена освобождает ссылки на кадры.

**Ограничения.** Это снимок всего дерева без линз. Он включает остальные видимые компоненты независимо от их z-index. Для эффекта под кнопкой в этом месте должен быть рисунок, фото, текст или другой контент. Обычная кнопка в колонке не перекрывает соседние строки. На однотонном фоне преломление почти незаметно. Вложенная линза не преломляет родительскую. При движении возможны задержка или мерцание. Таймер по умолчанию выключен. Для `app` минимальная пауза между повторными захватами составляет 100 мс. Для часто меняющегося фона используйте режим `layers`. Захват на физических устройствах пока не проверен.

## Сцена без background и координат

При обновлении с 0.4.0 добавьте `mode="layers"` на экранах, где нужен прежний автоматический разбор по порядку JSX. Явный `background` и прямой дочерний `LiquidOverlay` сохраняют разделение без дополнительных настроек. Поместите `LiquidGLScene` в корень экрана или в ограниченную по размеру область. Сначала перечислите фоновые компоненты, затем стеклянные элементы. [Готовый экран Flex.tsx](example/Flex.tsx) работает без внешних изображений.

```tsx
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
```

### Как выбирается фон

1. Сцена ищет первый дочерний элемент, который сам является стеклом или содержит стекло в доступных JSX-детях. Все его **предыдущие соседи** образуют общий фон. В примере это первые два `View`.
2. Найденный элемент целиком и все следующие соседи остаются поверх снимка. Обычная обёртка `View` с кнопками может использовать `flexDirection`, `gap`, `padding` и `alignItems`. Фон занимает всю сцену отдельно и не отнимает место у кнопок.
3. Если компонент вроде `<MyToolbar />` создаёт кнопки внутри своей функции, снаружи React не показывает их. Когда видимой границы нет, сцена считает фоном первого ребёнка, а остальных размещает поверх. Для нескольких фоновых элементов и произвольной панели обозначьте границу через `LiquidOverlay`. Эта обёртка не создаёт нативного View.

```tsx
import React from 'react';
import { Text, View } from 'react-native';
import { LiquidGLScene, LiquidOverlay, LiquidButton } from 'liquidgl-native';

function Toolbar() {
  return <LiquidButton style={{ margin: 16 }} onPress={() => console.log('OK')}>ОК</LiquidButton>;
}

export function ScreenWithToolbar() {
  return (
    <LiquidGLScene mode="layers" style={{ flex: 1, justifyContent: 'flex-end' }}>
      <View style={{ flex: 1, backgroundColor: '#245' }} />
      <Text style={{ backgroundColor: '#637', color: 'white', padding: 36 }}>Контент</Text>
      <LiquidOverlay><Toolbar /></LiquidOverlay>
    </LiquidGLScene>
  );
}
```

**Границы режима `layers`.** Сцена разделяет JSX на два слоя по порядку, без чтения произвольных пикселей экрана. В этом режиме, если обернуть фон и стекло одним общим `View` внутри сцены, вся обёртка попадёт на передний план. Разместите фон и обёртку с кнопками соседями. Для условно отображаемых панелей удобно оставлять `LiquidOverlay` смонтированным, меняя только его содержимое. Не помещайте саму линзу внутрь источника снимка.

**Несколько элементов в явном фоне.** Свойство `background` имеет приоритет. В него можно передать фрагмент `background={<><Header /><Feed /></>}` или `background={<View style={{ flex: 1 }}><Header /><Feed /></View>}`. Фрагмент объединяет элементы в одно JSX-выражение, а View позволяет задать стили и отступы. Приём работает и в v0.2.0.

**Размеры.** Без `x` и `y` линза участвует в обычной разметке. `style` применяется к внешнему View после размеров по умолчанию. Задайте `style={{ width: '80%' }}` или `style={{ flex: 1 }}` в строке. В колонке со стандартным растяжением ширину можно опустить. Для пустой `LiquidGL` задайте высоту или flex. Круглые элементы настраивайте через `size`. При указании хотя бы одной координаты включается абсолютное размещение, пропущенная координата равна 0.

**Обновления.** Положение и размер измеряются относительно сцены после разметки и при получении нового снимка. Изменение изображения, движение родительской обёртки без изменения локального layout и прокрутка могут потребовать `refresh()`, `refreshKey` или `refreshIntervalMs`. Непрерывное отслеживание трансформаций не предусмотрено. Для прозрачных обёрток поверх списка используйте `pointerEvents="box-none"`, чтобы касания между кнопками доходили до списка.

## Готовые компоненты

[Диалоги и уведомления](example/Popups.tsx) · [Базовые элементы](example/Controls.tsx) · [Код компонентов](src/controls.tsx) · [Код сцены](src/core.tsx)

Скопируйте `example/Controls.tsx` в экран приложения. Демо управляет локальным состоянием интерфейса, без аудиоплеера и внешних изображений. Для текущих проектов с совместимой Skia обновите зависимость командой `npm install "github:qxezecwry/liquidgl-native#main"`.

### Куда поставить сцену

- **Кнопки поверх фотографии.** Поместите `LiquidGLScene` в контейнер фотографии. Передайте `Image` в `background`, кнопки — внутрь сцены. После загрузки сцена сама обновит снимок.
- **Закреплённая панель над списком.** Поместите сцену в корень экрана внутри области с безопасными отступами. Передайте список в `background`, а `LiquidTabBar` — соседним дочерним элементом сцены. Задайте списку нижний отступ под панель. При прокрутке обновляйте снимок. Пример ниже.
- **Стекло прокручивается вместе с карточкой.** Вложите сцену в `ScrollView` и задайте высоту. Если содержимое сцены остаётся на месте относительно линзы, при прокрутке внешнего контейнера переснимать фон не нужно.
- **Несколько элементов на одном фоне.** Все линзы читают один снимок. Вложенная линза не преломляет содержимое другой линзы.

Пример закреплённых вкладок ниже вычисляет положение по реальным размерам сцены. Для краткости список общий для обеих вкладок. Фильтрацию и переходы задаёт приложение.

```tsx
import React, { useRef, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { LiquidGLScene, LiquidTabBar, type LiquidGLHandle } from 'liquidgl-native';

const tabs = [{ key: 'all', label: 'Все' }, { key: 'saved', label: 'Избранное' }];

export default function Screen() {
  const ref = useRef<LiquidGLHandle>(null);
  const [tab, select] = useState('all');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [moving, setMoving] = useState(false);
  const stop = () => {
    setMoving(false);
    ref.current?.refresh();
  };
  return (
    <LiquidGLScene ref={ref} style={{ flex: 1 }} refreshKey={tab}
      refreshIntervalMs={moving ? 120 : 0}
      onLayout={({ nativeEvent: { layout } }) => setSize(layout)}
      background={
        <ScrollView style={{ flex: 1, backgroundColor: '#192345' }}
          contentContainerStyle={{ paddingBottom: 104 }}
          onScrollBeginDrag={() => setMoving(true)} onScrollEndDrag={stop}
          onMomentumScrollBegin={() => setMoving(true)} onMomentumScrollEnd={stop}>
          {Array.from({ length: 32 }, (_, i) => (
            <Text key={i} style={{ color: 'white', padding: 22,
              backgroundColor: i % 2 ? '#553468' : '#244688' }}>
              {tab === 'saved' ? 'Избранное' : 'Все'} · {i + 1}
            </Text>
          ))}
        </ScrollView>
      }>
      {size.height >= 84 && size.width > 32 && (
        <LiquidTabBar x={16} y={size.height - 84} width={size.width - 32}
          tabs={tabs} value={tab} onValueChange={select} frost={3}
          tint={[0.2, 0.3, 0.5, 0.85]} />
      )}
    </LiquidGLScene>
  );
}
```

### Свойства и события

Все 14 компонентов принимают настройки стекла через `properties` (тип `LiquidProperties`). Отдельные параметры эффектов по-прежнему работают. Если эффект указан дважды, значение из `properties` имеет приоритет. Размеры и координаты задавайте напрямую, у круглых элементов радиус определяется через `size`.

```tsx
<LiquidButton
  properties={{ frost: 2, refraction: 0.02, specular: false }}
  title="Вход"
  onPress={() => {
    if (login !== '' && password !== '') pressbutton();
    else handleLogin();
  }}
/>
```

`style`, `onLayout` и `pointerEvents` относятся к внешней линзе. `testID` и свойства доступности передаются внутреннему элементу. Кнопки поддерживают свойства `Pressable`, поле ввода — `TextInput`, переключатель — `Switch`, остальные компоненты — свойства контейнера `View`. Для оформления внутреннего элемента используйте `pressableStyle`, `inputStyle` или `contentStyle` у карточки.

Каждый компонент импортируется по имени из `liquidgl-native`. Типы доступны с суффиксом `Props`, например `LiquidSliderProps`. Общие типы — `LiquidControlProps` и `LiquidTab`. Все элементы принимают `style`, `onLayout`, оптические параметры `LiquidGL`, `testID` и `pointerEvents`. Координаты и размеры необязательны. По умолчанию кнопки, переключатель, ввод, ползунок, индикатор и вкладки имеют радиус в половину высоты.

| Компонент | Размер по умолчанию | Данные и обработчики |
|---|---|---|
| `LiquidButton` | высота 52 | Передайте `title` и `onPress`. Можно заменить подпись через `children`. Для текста доступны `color` и `labelStyle` |
| `LiquidIconButton` | `size={48}` | Круглая кнопка. Передайте `accessibilityLabel`, `onPress` и значок как `children`. Поддерживает `onLongPress` и `labelStyle` |
| `LiquidSwitch` | 72 × 44 | `value: boolean`, `onValueChange(next: boolean)`, `activeColor`. При передаче `onChange` или системных цветов (`trackColor`, `thumbColor`, `ios_backgroundColor`) внутри линзы отображается системный Switch |
| `LiquidSlider` | высота 48 | `value: number`, `onValueChange(next: number)`, `minimumValue` (0), `maximumValue` (1), `step` (0), `onSlidingComplete(next: number)`, `activeColor` |
| `LiquidTabBar` | высота 68 | `tabs: readonly LiquidTab[]`, `value: string`, `onValueChange(key: string)`, `activeColor`, `labelStyle` |
| `LiquidSegmentedControl` | высота 46, радиус 15 | Компактная версия вкладок с теми же свойствами для выбора режима |
| `LiquidCard` | высота 160, радиус 24 | `children` и `contentStyle` для внутреннего View. Отступ по умолчанию 16 |
| `LiquidInput` | высота 52 | Передавайте `value`, `onChangeText`, `editable` и `secureTextEntry` напрямую. Они имеют приоритет над одноимёнными свойствами в `inputProps`. Через `ref` доступны `focus()` и `blur()` |
| `LiquidProgress` | высота 12 | `value` от 0 до 1, крайние значения ограничиваются. `activeColor`, `accessibilityLabel`. Для 65% передайте `0.65` |
| `LiquidLoupe` | `size={112}` | Круглая линза с `magnify={1.6}` и `pointerEvents="none"`. Для движения изменяйте `x` и `y` |
| `LiquidAlert` | до 340 | Диалог с кнопками `actions`. По умолчанию одна кнопка OK |
| `LiquidPrompt` | до 340 | Ввод текста с `initialValue`, `inputProps`, `onSubmit(text)`, `confirmText` и `cancelText` |
| `LiquidActionSheet` | до 540 | Нижнее меню с вертикальным списком `actions` |
| `LiquidToast` | по содержимому | Уведомление с `message`, `position="top"` или `"bottom"`, отступом `offset` и таймером `durationMs` |

**Состояние.** Переключатель, ползунок и вкладки управляются снаружи. Храните `value` в состоянии родителя и обновляйте его в `onValueChange`. Для блокировки укажите `disabled`. Передайте `accessibilityLabel` для элементов без понятного текста.

**Ползунок.** Нажатие и перемещение по дорожке вызывают `onValueChange`. При отпускании приходит итоговый `onSlidingComplete`. Не отправляйте сетевой запрос на каждое движение, используйте итоговое событие. Положительный шаг отсчитывается от минимума, ноль даёт непрерывное изменение. Если максимум не выше минимума, управление отключено. Действия экранного диктора меняют значение на один шаг или на 5% диапазона.

**Вкладки.** Каждый `LiquidTab` содержит уникальный строковый `key` и заголовок `label`. Необязательные поля — `disabled` и `icon(selected: boolean)`, возвращающий React-элемент. `value` должен совпадать с ключом выбранной вкладки. Для навигации свяжите `onValueChange` с роутером приложения. `activeColor` задаёт фон выбранного пункта, у ползунка и индикатора — цвет заполнения, у переключателя — активный фон.

### Диалоги и уведомления

Разместите компоненты последними внутри полноэкранной `LiquidGLScene`. Они перекрывают область своей сцены. [Пример с меню, переименованием, удалением и уведомлением](example/Popups.tsx).

```tsx
<LiquidAlert visible={showAlert} onDismiss={() => setShowAlert(false)}
  title="Удалить документ?" message="Восстановить документ не получится."
  actions={[
    { text: 'Отмена', style: 'cancel' },
    { text: 'Удалить', style: 'destructive', onPress: removeDocument },
  ]} />
```

Родитель управляет `visible`. В `onDismiss` скройте компонент. При выборе кнопки сначала вызывается `onDismiss`, затем её `onPress` или `onSubmit` диалога ввода. Так можно сразу открыть следующий диалог. Кнопка «Назад» на Android закрывает диалог. Касание за пределами панели закрывает только меню, если не изменить `dismissOnBackdropPress`.

Для текста доступны `titleStyle`, `messageStyle` и `labelStyle`. У отдельной кнопки можно задать `labelStyle` и `disabled`. Для стекла используйте `properties` или передайте `tint`, `radius`, `frost` напрямую.

Уведомление закрывается по нажатию или через 3000 мс. Задайте `durationMs={0}`, чтобы отключить таймер. Смена сообщения запускает отсчёт заново.

Для краткого сообщения без кнопок используйте `LiquidToast`. При закрытии очистите текст сообщения.

```tsx
<LiquidToast
  visible={!!notice}
  message={notice}
  onDismiss={() => setNotice('')}
  position="top"
  durationMs={2500}
/>
```

### Анимации окон

У `LiquidAlert` и `LiquidPrompt` масштаб меняется от 97% до 100%. `LiquidActionSheet` поднимается на 18 единиц, а `LiquidToast` появляется со стороны выбранного края. Все переходы плавно меняют прозрачность без отскока. Затемнение фона следует за прозрачностью окна. По умолчанию открытие занимает 190 мс, закрытие — 140 мс.

```tsx
<LiquidAlert
  visible={showAlert}
  onDismiss={() => setShowAlert(false)}
  title="Готово"
  transitions={{
    enter: { preset: 'scale', scale: 0.98, duration: 180, easing: 'easeOut' },
    exit: { preset: 'fade', duration: 120, easing: 'easeIn' },
  }}
  animation={{ preset: 'subtle', duration: 150, intensity: 0.7 }}
  reveal={{ duration: 100, delay: 0, easing: 'linear' }}
  specularSpeed={0.5}
/>
```

- `enter` и `exit` принимают имя пресета или объект настроек. Доступны `fade`, `scale`, `slideUp`, `slideDown` и `none`. Если пропустить `preset`, сохранится характер движения компонента. `distance` задаёт смещение, `scale` — масштаб в скрытом состоянии. При закрытии движение идёт в обратную сторону.
- Для переходов, нажатия (`animation`) и появления стекла (`reveal`) доступны `duration` и `delay` в миллисекундах, а также `easing` со значениями `linear`, `easeIn`, `easeOut`, `easeInOut`. У окон отдельное появление стекла по умолчанию отключено. `intensity` от 0 до 1 регулирует силу нажатия.
- `specularSpeed` управляет скоростью бликов. Значение 1 соответствует обычной скорости, 0 оставляет блики неподвижными. `specular={false}` убирает их.
- `transitions="none"` или системное уменьшение движения отключает переходы, анимацию нажатия, плавное появление стекла и движение бликов у окна. Чтобы отключить только переходы, задайте `transitions={{ enter: 'none', exit: 'none' }}`.
- Для анимации закрытия меняйте `visible` и оставляйте компонент в дереве React. `durationMs` у уведомления отсчитывается с момента показа, включая задержку и открытие.

### Кнопка, переключатель и ползунок

```tsx
import React, { useState } from 'react';
import { View } from 'react-native';
import { LiquidButton, LiquidGLScene, LiquidSlider, LiquidSwitch } from 'liquidgl-native';

export function Volume() {
  const [enabled, setEnabled] = useState(true);
  const [level, setLevel] = useState(50);
  return (
    <LiquidGLScene style={{ width: 320, height: 160 }}
      background={<View style={{ flex: 1, backgroundColor: '#284579' }}>
        <View style={{ width: 120, flex: 1, backgroundColor: '#702964' }} />
      </View>}>
      <LiquidButton x={16} y={16} width={200} onPress={() => setLevel(50)}>
        Сбросить · {level}%
      </LiquidButton>
      <LiquidSwitch x={232} y={20} value={enabled} onValueChange={setEnabled}
        accessibilityLabel="Звук" />
      <LiquidSlider x={16} y={88} width={288} minimumValue={0} maximumValue={100}
        step={5} value={level} onValueChange={setLevel} disabled={!enabled}
        accessibilityLabel="Громкость" />
    </LiquidGLScene>
  );
}
```

## Первый экран

Скопируйте пример в `App.tsx`. Цветовая граница позволяет увидеть преломление у края линзы. Нажатие переключает матовость, текст остаётся резким.

```tsx
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LiquidGL, LiquidGLScene } from 'liquidgl-native';

export default function App() {
  const [matte, setMatte] = useState(false);
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <LiquidGLScene
        style={{ width: 300, height: 210 }}
        background={
          <View style={{ flex: 1, backgroundColor: '#142054' }}>
            <View style={{ width: 110, flex: 1, backgroundColor: '#b23854' }} />
          </View>
        }
      >
        <LiquidGL x={24} y={65} width={252} height={80}
          radius={40} magnify={1.12} frost={matte ? 4 : 0}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setMatte(v => !v)}
            style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '700' }}>
              {matte ? 'Сделать прозрачным' : 'Сделать матовым'}
            </Text>
          </Pressable>
        </LiquidGL>
      </LiquidGLScene>
    </View>
  );
}
```
## Координаты

1. В режиме `layers` сцена выводит фон (автоматический или `background`) в отдельном `View` на всю площадь сцены. При первом ненулевом размере Skia получает его снимок.
2. Все линзы в этой сцене читают один снимок. Каждая линза выбирает участок фона по своим `x`, `y`, `width` и `height`. Шейдер смещает выборку по краям и применяет оптические эффекты.
3. Содержимое линзы рисуется поверх результата и обрезается по скруглённому контуру. В режиме `layers` другие элементы переднего плана в снимок не входят.

Начало координат — левый верхний угол сцены. Ось X направлена вправо, Y вниз. Используйте единицы разметки React Native без умножения на `PixelRatio`. Для центрирования задайте `x = (ширинаСцены - ширинаЛинзы) / 2`. Ширину вложенной сцены берите из её `onLayout`.

Обычные вложенные контейнеры поддерживаются. Для позиционирования по координатам используйте `x` и `y` относительно ближайшего контейнера. За пределами фона шейдер использует крайние пиксели.

## API

Базовые именованные экспорты `LiquidGLScene` и `LiquidGL`. Экспорт по умолчанию — `LiquidGL`. Типы импортируются из того же пакета.

```ts
import type { LiquidGLHandle, LiquidGLSceneProps, LiquidGLProps } from 'liquidgl-native';
```

### LiquidGLScene

Принимает `LiquidGLSceneProps`, расширяющий `ViewProps`. Свойства внешнего контейнера, в том числе `style`, `onLayout`, `testID` и `pointerEvents`, передаются в `View`. Задайте размер сцены явно или через `flex` при наличии места у родителя.

| Свойство | Тип | Поведение |
|---|---|---|
| `mode` | `app` или `layers` | По умолчанию `app`. Прямой дочерний `LiquidOverlay` без указания режима выбирает `layers`. Явный `background` всегда включает `layers` |
| `background` | `React.ReactNode` | Необязательный явный источник снимка. Предпочтителен непрозрачный фон с деталями |
| `children` | `React.ReactNode` | Дерево приложения или элементы поверх фона |
| `refreshKey` | `string` или `number` | При смене значения запрашивает снимок. По умолчанию отсутствует |
| `refreshIntervalMs` | `number` | По умолчанию 0. Положительное значение включает повторный захват |
| `onCaptureError` | `(error: unknown) => void` | Вызывается при ошибке захвата или пустом снимке. По умолчанию обработчика нет |
| `ref` | `React.Ref<LiquidGLHandle>` | Доступ к `refresh(): void`. Метод запрашивает обновление асинхронно и не возвращает изображение |

### LiquidGL

Принимает `LiquidGLProps`. Вне `LiquidGLScene` доступна полупрозрачная подложка без преломления. В режиме разработки выводится предупреждение. Вложенная сцена задаёт собственный фон. Поддерживаются `style` и `onLayout`. Для разметки содержимого используйте дочерний `View`, для нажатий — `Pressable`.

| Свойство | Тип | По умолчанию | Назначение |
|---|---|---|---|
| `style`, `onLayout` | `ViewProps` | — | Стиль и событие разметки внешнего контейнера |
| `x`, `y` | `number` | — | Переключают линзу в абсолютное положение |
| `width`, `height` | `number` | из разметки | Эффект требует ненулевой ширины и высоты |
| `radius` | `number` | `24` | Ограничен диапазоном от 0 до половины меньшей стороны |
| `refraction` | `number` | `0.01` | Сила преломления по краям относительно размеров сцены |
| `bevelDepth` | `number` | `0.08` | Дополнительное смещение у внешнего края фаски |
| `bevelWidth` | `number` | `0.15` | Ширина фаски как доля меньшей стороны линзы |
| `frost` | `number` | `0` | Положительное значение включает матовость. Радиус выборки до `4 × frost` пикселей снимка |
| `aberration` | `number` | `0` | Положительное значение разводит красный и синий каналы пропорционально смещению |
| `magnify` | `number` | `1` | Масштаб относительно центра. Выше 1 увеличивает, ниже 1 уменьшает. Минимум 0.01 |
| `tint` | `readonly [number, number, number, number]` или `null` | `null` | Множители R, G, B и сила окрашивания. Задавайте каждое число от 0 до 1 |
| `tiltX`, `tiltY` | `number` | `0` | Углы в градусах, ограничены ±85°. X смещает выборку по вертикали, Y по горизонтали |
| `specular` | `boolean` | `true` | Два движущихся блика |
| `specularSpeed` | `number` | `1` | Множитель скорости бликов. При 0 блики неподвижны |
| `shadow` | `boolean` | `true` | Внешняя тень через `boxShadow` с вертикальным смещением 5 и размытием 16 |
| `reveal` | `'fade'`, `'none'` или объект | `'fade'` | Стекло появляется за 250 мс. У всплывающих окон по умолчанию `'none'`. В объекте можно указать `duration`, `delay` и `easing` |
| `children` | `React.ReactNode` | — | Элементы по центру линзы, доступны и во время загрузки |
| `pointerEvents` | `ViewProps['pointerEvents']` | `'box-none'` | По умолчанию касания доступны дочерним элементам. `'none'` отключает их для всего поддерева |
| `testID` | `string` | — | Идентификатор внешнего контейнера линзы |

**Настройка цвета.** При `tint={[0.5, 0.8, 1, 0.6]}` красный канал умножается на 0.7, зелёный на 0.88, синий остаётся прежним. Четвёртое число регулирует силу умножения. Для светлой вуали добавьте полупрозрачную белую подложку внутри линзы. Для отключения искажения по краю обнулите и `refraction`, и `bevelDepth`.

## Обновление фона

| Сценарий | Как обновлять |
|---|---|
| Статичный фон или изменение размера сцены | Автоматически после разметки |
| Перемещение линзы или настройка оптики | Меняйте свойства линзы. Новый снимок не требуется |
| Смена темы, данных или цвета фона | Передайте меняющийся `refreshKey`, например номер ревизии |
| Загрузка `Image` или `ImageBackground` из React Native в JSX сцены (`app`) или фона (`layers`) | После `onLoad` сцена обновляет снимок автоматически. На Android учитывается `fadeDuration` |
| Изображение внутри собственного компонента, экрана навигатора или `expo-image` | Когда изображение стало видимым, вызовите `scene.current?.refresh()` или измените `refreshKey` |
| Завершение анимации | Вызовите `scene.current?.refresh()` после появления содержимого |
| Прокрутка | Обновляйте по окончании жеста и инерции либо временно включайте таймер |
| Постоянное движение | Попробуйте `refreshIntervalMs={100}` и измерьте нагрузку на устройстве |

В режиме `layers` первый захват планируется на ближайший кадр после разметки. Изменение `refreshKey`, вызов `refresh()` и смена интервала перезапускают цикл. Результат устаревшего цикла игнорируется. При неизменных размерах предыдущий снимок остаётся видимым до получения следующего. Слишком частые запросы могут мешать завершению обновления.

При положительном интервале таймер запускается после завершения предыдущей попытки, включая неудачную. Минимальная задержка — 16 мс в `layers` и 100 мс в `app`. Реальный период включает время захвата. Ноль и отрицательные значения выключают повторы. Блики анимируются отдельно.

### Анимации при нажатии

Все готовые компоненты принимают `properties.animation`. Анимируются стекло и содержимое вместе. У самой линзы `LiquidGL` используйте проп `animation`.

```tsx
<LiquidInput properties={{ animation: 'slideUp' }} placeholder="Логин" />
<LiquidButton
  title="Вход"
  onPress={handleLogin}
  properties={{
    frost: 1,
    animation: { preset: 'liquid', duration: 320, delay: 0 },
  }}
/>
```

| Пресет | Эффект |
|---|---|
| `none` | Без анимации компонента (по умолчанию) |
| `subtle` | Сжатие до 98% без отскока за 160 мс вместе с возвратом |
| `fade` | Краткое уменьшение непрозрачности до 55% и восстановление |
| `slideUp` | Сдвиг вверх на 6 единиц и возврат |
| `slideDown` | Сдвиг вниз на 6 единиц и возврат |
| `zoom` | Увеличение до 107% и возврат |
| `pop` | Сжатие с лёгким отскоком |
| `liquid` | Упругое растяжение по горизонтали и вертикали |

Длительность `duration` по умолчанию 360 мс (160 мс для `subtle`), задержка `delay` — 0 мс. С версии 0.8.0 пресеты запускаются при нажатии. Повторное нажатие перезапускает эффект. Монтаж, обновление снимка и ввод текста его не запускают. Параметр `delay` влияет только на эффект. Обработчики нажатий работают без дополнительной задержки. Системное уменьшение движения отключает эти пресеты. Независимый параметр `reveal` управляет появлением слоя стекла после захвата фона. Чтобы отключить оба эффекта, задайте `properties={{ animation: 'none', reveal: 'none' }}`.

Кнопки, поля ввода и вкладки реагируют на `onPressIn`, ползунок — на начало жеста, системный `Switch` — на изменение значения. Карточка, индикатор, лупа и обычная линза реагируют на касание. Для лупы укажите `pointerEvents="auto"`, если она должна принимать касания.

### Изображение по URL

Передайте в `PhotoCard` адрес изображения как `uri`. После каждой успешной загрузки, включая смену источника, сцена сама запрашивает снимок. Это работает для стандартных `Image` и `ImageBackground` из React Native в JSX режима `app`, в `background` и в фоновом слое `mode="layers"`, в том числе внутри `View` и фрагментов. Ваш обработчик `onLoad` сохраняется. Для картинок, которые создаются внутри собственного компонента, используйте `refresh()` или `refreshKey`. Ошибки загрузки изображения и захвата фона обрабатываются отдельно.

```tsx
import React from 'react';
import { Image, Text } from 'react-native';
import { LiquidGL, LiquidGLScene } from 'liquidgl-native';

export function PhotoCard({ uri }: { uri: string }) {
  return (
    <LiquidGLScene
      style={{ width: 300, height: 220 }}
      onCaptureError={error => console.warn('Снимок фона', error)}
      background={
        <Image source={{ uri }} resizeMode="cover"
          style={{ flex: 1, backgroundColor: '#223355' }}
          onError={e => console.warn('Фото', e.nativeEvent.error)} />
      }>
      <LiquidGL x={16} y={140} width={268} height={64}
        tint={[0.2, 0.25, 0.4, 0.8]} frost={2}>
        <Text style={{ color: 'white' }}>Фотография</Text>
      </LiquidGL>
    </LiquidGLScene>
  );
}
```

## Примеры

### Две линзы над прокручиваемым списком

Обе линзы используют один снимок. В ходе прокрутки оптика показывает последний захваченный кадр. Декоративные линзы пропускают касания к списку. Чтобы сделать кнопку, уберите `pointerEvents="none"` и добавьте `Pressable` из первого примера.

```tsx
import React, { useRef } from 'react';
import { ScrollView, Text } from 'react-native';
import { LiquidGL, LiquidGLScene, type LiquidGLHandle } from 'liquidgl-native';

export function ListPanel() {
  const ref = useRef<LiquidGLHandle>(null);
  const refresh = () => ref.current?.refresh();
  return (
    <LiquidGLScene ref={ref} style={{ width: 320, height: 360 }}
      background={
        <ScrollView style={{ flex: 1, backgroundColor: '#172242' }}
          onScrollEndDrag={refresh} onMomentumScrollEnd={refresh}>
          {Array.from({ length: 30 }, (_, i) => (
            <Text key={i} style={{ padding: 18, color: 'white',
              backgroundColor: i % 2 ? '#244688' : '#703565' }}>
              Строка {i + 1}
            </Text>
          ))}
        </ScrollView>
      }>
      <LiquidGL x={12} y={12} width={220} height={64}
        frost={3} pointerEvents="none" specular={false} />
      <LiquidGL x={244} y={12} width={64} height={64}
        radius={32} magnify={1.4} pointerEvents="none" />
    </LiquidGLScene>
  );
}
```

### Настройки для разных элементов

Стартовые значения можно передать как `<LiquidGL x={16} y={20} {...presets.button} />` внутри сцены. Подберите их под размер сцены и контраст фона.

```ts
import type { LiquidGLProps } from 'liquidgl-native';

export const presets = {
  button: { width: 180, height: 56, radius: 28, bevelDepth: 0.04, magnify: 1.04 },
  panel: { width: 280, height: 128, radius: 28, frost: 3,
    tint: [0.35, 0.45, 0.65, 0.7], specular: false },
  loupe: { width: 96, height: 96, radius: 48, magnify: 1.6,
    aberration: 0.04, bevelWidth: 0.12 },
} satisfies Record<string, Omit<LiquidGLProps, 'x' | 'y'>>;
```

### Перенос с браузерного liquidGL

| В браузере | В React Native |
|---|---|
| `target` и размеры DOM-элемента | Экземпляр `LiquidGL` с координатами и размерами |
| `snapshot` | Автоматический фон или свойство `background` у `LiquidGLScene` |
| `content` | Дочерние компоненты линзы |
| `engine`, `resolution` | Рендер через Skia, переключателей движка и разрешения нет |
| `tilt`, `draggable` | Приложение обрабатывает жесты и передаёт `tiltX`, `tiltY`, `x`, `y` |
| `interaction` и деформация поверхности | В версии 0.8.0 отсутствуют |

## Производительность

- Ограничьте сцену областью эффекта. Для снимка RGBA 1080 × 2400 требуется примерно 9.9 МиБ без учёта дополнительных буферов. Размеры для расчёта берутся в физических пикселях.
- Сгруппируйте линзы с одним фоном в одну сцену. У каждой линзы отдельный Canvas. При `specular={true}` каждая готовая линза запускает JS-таймер с интервалом 42 мс.
- Для статичных панелей начните с `specular={false}`, `frost={0}` и `aberration={0}`. При положительном `frost` шейдер использует 16 точек вместо пяти. Цветовое разделение увеличивает число чтений текстуры.
- На невидимом экране отключайте таймер обновления и блики либо размонтируйте сцену. Для режима уменьшенного движения передайте `specular={false}` и `reveal="none"`.
- Проверьте читаемость текста на светлом и тёмном фоне. У интерактивного элемента задайте роль и доступное имя. У декоративного слоя отключите касания.

## Диагностика

Для проверки зависимостей запустите в корне приложения

```sh
npm ls @shopify/react-native-skia liquidgl-native react-native-reanimated react-native-worklets --all
```

- **`Tried to register two views with the same name SkiaPictureView`**. Проверьте, не загружаются ли две копии Skia. Пометка `deduped` означает повторное использование пакета. Если найдены разные версии, выясните источник через `npm explain @shopify/react-native-skia`. В Expo согласуйте версию с SDK через `npx expo install @shopify/react-native-skia`. В монорепозитории проверьте также пути разрешения Metro. [Зависимости в Expo](https://docs.expo.dev/guides/monorepos/)
- **`react-native-reanimated is not installed!`**. Проверьте наличие пакета и самую раннюю ошибку его загрузки. В Expo SDK 55 для Reanimated 4 используйте `npx expo install react-native-reanimated react-native-worklets`. Затем перезапустите Metro через `npx expo start -c`. Если в собственной сборке изменились нативные модули, пересоберите клиент. [Установка Reanimated в Expo](https://docs.expo.dev/versions/latest/sdk/reanimated/)

В v0.1.1 исправлена ошибка Skia о пропущенном параметре `radius`. Если установлена v0.1.0, обновите модуль по команде из раздела «Установка» и полностью перезапустите приложение.

| Симптом | Что проверить |
|---|---|
| `LiquidGL requires LiquidGLScene` | В 0.4.0 укажите `mode="app"` или обновите пакет. Держите линзу внутри сцены, вне её свойства `background`. При потере контекста проверьте дубликаты через `npm ls liquidgl-native` |
| Видна только полупрозрачная подложка | Проверьте размеры сцены, добавьте `onCaptureError`, замените фон на двухцветный `View` из первого примера |
| Снимок пуст или возникла ошибка | При ошибке в `app` сохраняется последний удачный кадр, в `layers` снимок сбрасывается, дети остаются видимыми. После готовности фона вызовите `refresh()` |
| Нет ошибки, но стекло не появилось | Если создание эффекта вернуло `null`, видна та же подложка. `onCaptureError` сообщает только об ошибках снимка. Проверьте логи Skia |
| Искажение почти незаметно | Попробуйте контрастные полосы под краем линзы. На однотонном фоне смещение пикселей незаметно |
| Внутри линзы старое изображение | Обновите снимок после загрузки, смены данных или прокрутки |
| Рисунок сдвинут | Проверьте локальные координаты, обёртки, padding и transform. Не умножайте размеры на плотность экрана |
| Кнопка не нажимается | Используйте дочерний `Pressable` и `pointerEvents="box-none"` у линзы. Проверьте перекрывающие слои |
| Тень обрезана | Оставьте место вокруг линзы и проверьте `overflow` у родителей и поддержку `boxShadow` на устройстве |
| Ошибка установки или нативный модуль не найден | Выполните `npm ls react react-native @shopify/react-native-skia liquidgl-native`, сверьте версии, обновите pods на iOS и пересоберите приложение |

## Ограничения

Модуль захватывает только дерево своей сцены в `app` или выделенный фон в `layers`. Он не читает экран другого приложения, произвольные соседние элементы или нижние линзы. Камера, видео и отдельные нативные поверхности могут отсутствовать на снимке. Синхронный захват видео, автоматические жесты, деформация при касании и веб-рендеринг не реализованы. Распределение выборок матовости и расчёт расстояния до края адаптированы для Skia.

**Проверка на устройстве.** Запустите [демо](example/App.tsx) в приложении с установленным пакетом. Переключите цвет фона, измените матовость ползунком, поверните экран, проверьте совпадение контура с фоном и доступность кнопки. Затем проверьте обновление после загрузки фото и завершения прокрутки. Проверка типов и рендер тестового градиента в CanvasKit не покрывают нативный захват View.

[Сообщить о проблеме](https://github.com/qxezecwry/liquidgl-native/issues) · [Лицензия и авторство](LICENSE) · [К началу](#liquidgl-native)
