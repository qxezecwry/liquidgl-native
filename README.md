# liquidgl-native

Порт [liquidGL от NaughtyDuk](https://github.com/naughtyduk/liquidGL/tree/88f681ab7035fd55b04f63edff1841e32c4199e9) для iOS и Android. MIT. Компоненты TSX и шейдер SkSL для React Native Skia. Исходники обрабатывает Metro.

## Подключение

Для проекта с React Native 0.83.x и React 19.2 выполните в корне приложения

```sh
npm install @shopify/react-native-skia@2.4.18 https://github.com/qxezecwry/liquidgl-native/archive/refs/tags/v0.1.0.tar.gz
```

Для iOS выполните также `cd ios && pod install` на macOS. Пересоберите приложение. Если Skia уже установлена в совместимой версии, можно установить только модуль через `npm install github:qxezecwry/liquidgl-native#v0.1.0`. Для Expo подбирайте версию Skia через `npx expo install @shopify/react-native-skia` и проверьте peerDependencies.

Полный пример без внешних изображений находится в [example/App.tsx](example/App.tsx). Скопируйте его в App.tsx приложения. Нажатие переключает матовость.

```tsx
import { Text, View } from 'react-native';
import { LiquidGLScene, LiquidGL } from 'liquidgl-native';

export default function Card() {
  return (
    <LiquidGLScene style={{ height: 220 }} background={
      <View style={{ flex: 1, backgroundColor: '#183969' }}>
        <View style={{ width: 150, height: 220, backgroundColor: '#ce5472' }} />
      </View>
    }>
      <LiquidGL x={24} y={60} width={240} height={100} radius={32} magnify={1.12}>
        <Text style={{ color: 'white' }}>Liquid Glass</Text>
      </LiquidGL>
    </LiquidGLScene>
  );
}
```

## Фон и координаты

Задайте сцене размер через style или flex. Помещайте линзы непосредственно в сцену без padding, рамок и промежуточных смещений. x и y отсчитываются от её левого верхнего угла в единицах разметки RN. У всех линз общий снимок background. Линзы и их children в него не входят. Для перемещения меняйте x и y из обработчика жестов. Сдвиг через transform не обновит координаты выборки.

Снимок обновляется после разметки и изменения размеров. После загрузки Image, прокрутки или смены данных меняйте refreshKey или вызывайте refresh() через ref сцены типа LiquidGLHandle. Например, передайте `ref={scene}` при `const scene = useRef<LiquidGLHandle>(null)` и `onLoadEnd={() => scene.current?.refresh()}` на Image.

Для движения можно задать refreshIntervalMs={100}. По умолчанию таймер выключен. Интервал отсчитывается после завершения снимка. Частые снимки больших View расходуют память и время. При ошибке захвата вызывается onCaptureError(error), остаётся полупрозрачная подложка. Используйте непрозрачный фон.

## Параметры LiquidGL

| Свойство | По умолчанию | Назначение |
|---|---|---|
| x, y, width, height | обязательны | Положение и размер |
| radius | 24 | Радиус углов, ограничен половиной меньшей стороны |
| refraction | 0.01 | Смещение у края в долях размера сцены |
| bevelDepth, bevelWidth | 0.08, 0.15 | Глубина фаски и ширина в долях меньшей стороны линзы |
| frost | 0 | Матовость, при положительном значении 16 выборок |
| aberration | 0 | Разведение красного и синего каналов |
| magnify | 1 | Увеличение фона относительно центра |
| tint | null | Множитель RGB и сила эффекта в массиве [r,g,b,a], все значения от 0 до 1 |
| tiltX, tiltY | 0 | Углы в градусах для смещения преломления |
| specular | true | Движущиеся блики, около 24 обновлений в секунду через JS |
| shadow | true | Тень средствами RN, зависит от поддержки boxShadow |
| reveal | fade | Появление за 250 мс или none |
| pointerEvents | box-none | Для кнопок внутри используйте Pressable |

## Границы переноса

Skia захватывает только переданный View. Камера, видео и отдельные нативные поверхности могут не попасть в снимок. Синхронный захват видео, преломление соседних линз, автоматическое перетаскивание и деформация от касаний не реализованы. Распределение выборок матовости и расчёт расстояния до края адаптированы для Skia. Веб-версия не поддерживается.

Типы проверены с React Native 0.83.1, React 19.2 и Skia 2.4.18. Оптика проверена на синтетическом градиенте в CanvasKit. Нативный запуск на iOS и Android не проверялся.

