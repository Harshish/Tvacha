import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useEffect, useMemo, useRef } from 'react';
import { Platform, Vibration } from 'react-native';

// The alarm when a step's timer runs out: a chime on repeat, with vibration on phones, until stopped or for a minute.

const chime = require('../../assets/sounds/chime.wav');
const limit = 60_000;
const buzz = [0, 600, 400, 600];

export function useAlarm() {
  const player = useRef<AudioPlayer | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const alarm = useMemo(() => {
    const stop = () => {
      clearTimeout(timer.current);
      timer.current = undefined;
      player.current?.pause();
      if (Platform.OS !== 'web') Vibration.cancel();
    };
    const ring = () => {
      stop();
      const sound = player.current;
      if (sound) {
        sound.loop = true;
        void sound.seekTo(0).catch(() => {});
        sound.play();
      }
      if (Platform.OS !== 'web') Vibration.vibrate(buzz, true);
      timer.current = setTimeout(stop, limit);
    };
    return { ring, stop };
  }, []);

  // Loads the chime with the screen, and silences and releases it on leaving.
  useEffect(() => {
    // Rings with the phone on silent too: the person set this timer.
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    player.current = createAudioPlayer(chime);
    return () => {
      alarm.stop();
      player.current?.remove();
      player.current = null;
    };
  }, [alarm]);

  return alarm;
}
