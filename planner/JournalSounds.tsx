import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import storage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';

type Cue = 'page' | 'pencil';
const key = 'tvacha.journalSounds';
const Sounds = createContext({ enabled: false, choose: (_on: boolean) => {}, play: (_cue: Cue) => {} });
export const useJournalSounds = () => useContext(Sounds);

export function JournalSoundsProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const preference = useRef<boolean | null>(null);
  const ready = useRef(false);
  const last = useRef(0);
  const page = useAudioPlayer(require('./assets/sounds/page.wav'));
  const pencil = useAudioPlayer(require('./assets/sounds/pencil.wav'));
  useEffect(() => {
    let mounted = true;
    void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' })
      .then(() => { ready.current = mounted; }).catch(() => {});
    void storage.getItem(key).then(value => {
      if (mounted && preference.current === null) {
        preference.current = value === 'on';
        setEnabled(preference.current);
      }
    }).catch(() => {});
    return () => { mounted = false; ready.current = false; };
  }, []);

  async function play(cue: Cue) {
    if (!ready.current || !preference.current || AppState.currentState === 'background') return;
    const now = Date.now();
    const player = cue === 'page' ? page : pencil;
    if (now - last.current < 320) return;
    last.current = now;
    try {
      if (player.currentTime > 0) await player.seekTo(0);
      if (ready.current && preference.current && AppState.currentState !== 'background') player.play();
    } catch { /* Audio failures must not interrupt a save or page change. */ }
  }
  function choose(on: boolean) {
    preference.current = on;
    setEnabled(on);
    void storage.setItem(key, on ? 'on' : 'off').catch(() => {});
    if (on) play('page');
    else { page.pause(); pencil.pause(); }
  }
  return <Sounds.Provider value={{ enabled, choose, play }}>{children}</Sounds.Provider>;
}
