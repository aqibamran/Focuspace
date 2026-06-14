// src/services/feedback.ts — haptics + chime on slot switches. The chime is a
// small bundled wav; loading is guarded so a missing/failed asset never crashes.
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';

let chime: Audio.Sound | null = null;
let loadTried = false;

async function loadChime(): Promise<Audio.Sound | null> {
  if (chime || loadTried) return chime;
  loadTried = true;
  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false });
    const { sound } = await Audio.Sound.createAsync(require('../../assets/chime.wav'), { volume: 0.6 });
    chime = sound;
  } catch {
    chime = null;
  }
  return chime;
}

async function playChime(): Promise<void> {
  const s = await loadChime();
  if (!s) return;
  try {
    await s.replayAsync();
  } catch {
    // ignore
  }
}

export const feedback = {
  async slotSwitch(): Promise<void> {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await playChime();
  },
  async rest(): Promise<void> {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await playChime();
  },
  async finish(): Promise<void> {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await playChime();
  },
  async tap(): Promise<void> {
    Haptics.selectionAsync().catch(() => {});
  },
};
