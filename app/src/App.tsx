import { isRunningInExpoGo } from 'expo';
import { useFonts } from 'expo-font';
import * as NativeSplash from 'expo-splash-screen';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrandSplash } from '@/brand/BrandSplash';
import { MotionProvider } from '@/motion';
import { ServicesProvider, type Services } from '@/services/ServicesProvider';
import { Planner } from '@/shell/Planner';
import { JournalSoundsProvider } from '@/sound/JournalSounds';
import { BrandFontsLoaded, brandFonts, ThemeProvider } from '@/theme';

// Keep the native bindu up until BrandSplash has drawn its first frame over it.
void NativeSplash.preventAutoHideAsync().catch(() => {});
if (!isRunningInExpoGo()) NativeSplash.setOptions({ fade: true, duration: 200 });

// Composition root: app-wide providers, the planner, and the brand splash over it until the plan has opened.
// `services` replaces the production I/O boundaries, for tests and previews.
export default function App({ services }: { services?: Services }) {
  const [loaded, fontError] = useFonts(brandFonts);
  const [opened, setOpened] = useState(false);
  const [splash, setSplash] = useState(true);
  return (
    <SafeAreaProvider>
      <ServicesProvider services={services}>
        <BrandFontsLoaded.Provider value={loaded}>
          <JournalSoundsProvider>
            <ThemeProvider>
              <MotionProvider>
                <View style={{ flex: 1 }}>
                  <Planner onReady={() => setOpened(true)} />
                  {splash && (
                    <BrandSplash
                      ready={opened && (loaded || !!fontError)}
                      onDone={() => setSplash(false)}
                    />
                  )}
                </View>
              </MotionProvider>
            </ThemeProvider>
          </JournalSoundsProvider>
        </BrandFontsLoaded.Provider>
      </ServicesProvider>
    </SafeAreaProvider>
  );
}
