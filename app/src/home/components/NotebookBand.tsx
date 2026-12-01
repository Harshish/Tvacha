import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { appName } from '@/brand/identity';
import { usePalette, white } from '@/theme';
import { Heading, Ribbon, ribbonBox, Section, Sprig } from '@/ui';

import { Band, waveHeight } from './Band';
import { NotebookTile } from './NotebookTile';

// The indigo notebook band. A sage ribbon rides its top wave; sky-blue ashwagandha at its foot.
export function NotebookBand({
  wide,
  recipeCount,
  routineCount,
  openRecipes,
  openRoutines,
}: {
  wide: boolean;
  recipeCount?: number;
  routineCount: number;
  openRecipes: () => void;
  openRoutines: () => void;
}) {
  const t = usePalette();
  const { width } = useWindowDimensions();
  return (
    <Band
      color={t.deep}
      decor={
        <>
          <Ribbon
            color={t.sage}
            opacity={t.dark ? 0.45 : 0.75}
            length={width + 80}
            thickness={18}
            amplitude={6}
            wavelength={Math.max(260, width * 0.6)}
            angle={2}
            period={13000}
            style={{ left: -40, top: waveHeight * 0.5 - ribbonBox(18, 6) / 2 }}
            seed={4}
          />
          <Sprig
            kind="ashwagandha"
            width={wide ? 150 : 104}
            color={t.sky}
            opacity={0.8}
            rotate={-8}
            style={{ left: wide ? 40 : -18, bottom: wide ? 24 : 14 }}
          />
        </>
      }
    >
      <Section style={s.notebook}>
        <Heading size="lg" color={white}>
          Your notebook
        </Heading>
        <View style={s.tiles}>
          <NotebookTile
            icon="recipes"
            title="Recipe box"
            detail={recipeCount ? `${recipeCount} ${appName} recipes` : 'Fresh preparations'}
            onPress={openRecipes}
          />
          <NotebookTile
            icon="routines"
            title="Routines"
            detail={`${routineCount} ${routineCount === 1 ? 'routine' : 'routines'}`}
            onPress={openRoutines}
          />
        </View>
      </Section>
    </Band>
  );
}

const s = StyleSheet.create({
  notebook: { paddingTop: 8, paddingBottom: 120, gap: 18 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
