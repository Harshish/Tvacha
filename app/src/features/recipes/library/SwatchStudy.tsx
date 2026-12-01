import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { amountLabel, type LibraryRecipe } from '@/domain/library';
import { usePalette } from '@/theme';
import { Blob, hidden } from '@/ui';

import { goalColor } from './goalStyle';
import { MixSwatch } from './MixSwatch';
import { studyLabels } from './swatchArt';

// Labels need this much room beside the bowl, or they are left out.
const minLabelRoom = 64;

// The swatch with pen leader lines out to each ingredient, like a labelled sketchbook study.
export function SwatchStudy({ recipe }: { recipe: LibraryRecipe }) {
  const t = usePalette();
  const [width, setWidth] = useState(0);
  const size = Math.min(176, width * 0.42);
  const height = size + 48;
  const [cx, cy] = [width / 2, height / 2];
  const room = (width - size) / 2 - 20;
  const labels = studyLabels(recipe, cx, cy, size, height);
  return (
    <View
      {...hidden}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      style={{ height: width ? height : 220 }}
    >
      {width > 0 && (
        <>
          <Blob
            color={goalColor(t, recipe.goal)}
            size={size * 1.35}
            variant={1}
            opacity={t.dark ? 0.25 : 0.45}
            style={{ left: cx - size * 0.62, top: cy - size * 0.7 }}
          />
          <View style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2 }}>
            <MixSwatch recipe={recipe} size={size} />
          </View>
          {room >= minLabelRoom && (
            <>
              <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
                {labels.map(({ item, x, y, ly, dir }) => {
                  const edge = cx + dir * (size / 2 + 14);
                  return (
                    <G key={item.id}>
                      <Circle cx={x} cy={y} r={1.8} fill={t.ink} />
                      <Path
                        d={`M${x} ${y}L${edge - dir * 8} ${ly}L${edge} ${ly}`}
                        fill="none"
                        stroke={t.ink}
                        strokeOpacity={0.6}
                        strokeWidth={1}
                      />
                    </G>
                  );
                })}
              </Svg>
              {labels.map(({ item, ly, dir }) => (
                <View
                  key={item.id}
                  style={[
                    s.label,
                    { top: ly - 17, width: room },
                    dir > 0
                      ? { left: cx + size / 2 + 18 }
                      : { left: cx - size / 2 - 18 - room, alignItems: 'flex-end' },
                  ]}
                >
                  <Text
                    numberOfLines={2}
                    style={[s.name, { color: t.ink, textAlign: dir > 0 ? 'left' : 'right' }]}
                  >
                    {item.name.split(',')[0]}
                  </Text>
                  <Text style={[s.amount, { color: t.muted }]}>{amountLabel(item)}</Text>
                </View>
              ))}
            </>
          )}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  label: { position: 'absolute' },
  name: { fontSize: 13, lineHeight: 17, fontWeight: '700' },
  amount: { fontSize: 12, lineHeight: 16 },
});
