import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useServices } from '@/services/ServicesProvider';

export type Cue = 'page' | 'pencil';

// Two cues closer than this sound as one.
const minGapMs = 320;

const Sounds = createContext({
  enabled: false,
  choose: (_on: boolean) => {},
  play: (_cue: Cue) => {},
});
export const useJournalSounds = () => useContext(Sounds);

// Opt-in paper sounds: a page turn between sections and a pencil tap on save. Silent mode and other audio win.
export function JournalSoundsProvider({ children }: { children: ReactNode }) {
  const { preferences } = useServices();
  const [enabled, setEnabled] = useState(false);
  const preference = useRef<boolean | null>(null);
  const ready = useRef(false);
  const last = useRef(0);
  const page = useAudioPlayer(require('../../assets/sounds/page.wav'));
  const pencil = useAudioPlayer(require('../../assets/sounds/pencil.wav'));
  useEffect(() => {
    let mounted = true;
    void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' })
      .then(() => {
        ready.current = mounted;
      })
      .catch(() => {});
    void preferences.get('journalSounds').then(value => {
      if (mounted && preference.current === null) {
        preference.current = value === 'on';
        setEnabled(preference.current);
      }
    });
    return () => {
      mounted = false;
      ready.current = false;
    };
  }, [preferences]);

  const audible = () =>
    ready.current && preference.current && AppState.currentState !== 'background';

  async function play(cue: Cue) {
    if (!audible()) return;
    const now = Date.now();
    const player = cue === 'page' ? page : pencil;
    if (now - last.current < minGapMs) return;
    last.current = now;
    try {
      if (player.currentTime > 0) await player.seekTo(0);
      if (audible()) player.play();
    } catch {
      // Audio failures must not interrupt a save or page change.
    }
  }
  function choose(on: boolean) {
    preference.current = on;
    setEnabled(on);
    void preferences.set('journalSounds', on ? 'on' : 'off');
    if (on) void play('page');
    else {
      page.pause();
      pencil.pause();
    }
  }
  return <Sounds.Provider value={{ enabled, choose, play }}>{children}</Sounds.Provider>;
}
