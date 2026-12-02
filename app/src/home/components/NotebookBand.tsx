import { StyleSheet, View } from 'react-native';

import { appName } from '@/brand/identity';
import { usePalette, white } from '@/theme';
import { Heading, Section } from '@/ui';

import { Band } from './Band';
import { NotebookTile } from './NotebookTile';

// One deep-ink footer anchors the journal; no competing border ornaments.
export function NotebookBand({
  recipeCount,
  routineCount,
  openRecipes,
  openRoutines,
}: {
  recipeCount?: number;
  routineCount: number;
  openRecipes: () => void;
  openRoutines: () => void;
}) {
  const t = usePalette();
  return (
    <Band color={t.deep}>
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
  notebook: { paddingTop: 20, paddingBottom: 48, gap: 20 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
