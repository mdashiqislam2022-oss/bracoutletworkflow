/** Per-section sound choices (Preferences → Sound).
 *  Every site sound can be turned on/off individually and can be
 *  replaced with one of these WebAudio presets. 'default' keeps the
 *  sound's original hand-made version in its own module. */
import type { SoundChoice, SoundKey, SoundSetting } from '../types';
import { loadUserPreferences } from './userPreferences';

export const SOUND_CHOICES: SoundChoice[] = ['default', 'chime', 'bell', 'pop', 'soft', 'whoosh'];

export function getSoundSetting(key: SoundKey): SoundSetting {
  try {
    const prefs = loadUserPreferences();
    const setting = prefs.sounds?.[key];
    return {
      enabled: setting?.enabled !== false,
      choice: SOUND_CHOICES.includes(setting?.choice as SoundChoice) ? (setting!.choice as SoundChoice) : 'default',
    };
  } catch {
    return { enabled: true, choice: 'default' };
  }
}

/** Master switch + this sound's own switch. */
export function isSoundOn(key: SoundKey): boolean {
  try {
    const prefs = loadUserPreferences();
    if (prefs.soundEffects === false) return false;
    // Legacy notification toggle stays honoured for the bell chime.
    if (key === 'notification' && prefs.notificationSound === false) return false;
    return getSoundSetting(key).enabled;
  } catch {
    return true;
  }
}

interface PresetNote { freq: number; at: number; decay: number; volume: number; type: OscillatorType; glideFrom?: number }

const PRESETS: Record<Exclude<SoundChoice, 'default'>, PresetNote[]> = {
  // Bright ascending arpeggio.
  chime: [
    { freq: 783.99, at: 0, decay: 0.6, volume: 0.16, type: 'sine' },
    { freq: 1046.5, at: 0.12, decay: 0.65, volume: 0.16, type: 'sine' },
    { freq: 1318.5, at: 0.24, decay: 0.9, volume: 0.18, type: 'sine' },
  ],
  // Warm temple-bell style double strike.
  bell: [
    { freq: 659.25, at: 0, decay: 1.1, volume: 0.2, type: 'triangle' },
    { freq: 987.77, at: 0.02, decay: 0.8, volume: 0.08, type: 'sine' },
    { freq: 659.25, at: 0.45, decay: 1.2, volume: 0.14, type: 'triangle' },
  ],
  // Short playful pop.
  pop: [
    { freq: 620, at: 0, decay: 0.16, volume: 0.18, type: 'sine', glideFrom: 320 },
    { freq: 940, at: 0.09, decay: 0.2, volume: 0.12, type: 'sine', glideFrom: 520 },
  ],
  // Very soft single piano-like note pair.
  soft: [
    { freq: 523.25, at: 0, decay: 0.9, volume: 0.11, type: 'triangle' },
    { freq: 783.99, at: 0.16, decay: 1.0, volume: 0.09, type: 'triangle' },
  ],
  // Gentle rising whoosh tone.
  whoosh: [
    { freq: 880, at: 0, decay: 0.5, volume: 0.1, type: 'sine', glideFrom: 440 },
  ],
};

/** Play a preset. Returns false when audio is unavailable. Never throws. */
export function playSoundPreset(choice: SoundChoice): boolean {
  if (choice === 'default') return false;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx: AudioContext = new AudioCtx();
    const start = () => {
      if (ctx.state !== 'running') {
        void ctx.close().catch(() => undefined);
        return;
      }
      for (const note of PRESETS[choice]) {
        const t = ctx.currentTime + 0.02 + note.at;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = note.type;
        if (note.glideFrom) {
          osc.frequency.setValueAtTime(note.glideFrom, t);
          osc.frequency.exponentialRampToValueAtTime(note.freq, t + Math.min(0.25, note.decay));
        } else {
          osc.frequency.value = note.freq;
        }
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(note.volume, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + note.decay);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + note.decay + 0.05);
        // Quiet glassy overtone.
        const over = ctx.createOscillator();
        const overGain = ctx.createGain();
        over.type = 'sine';
        over.frequency.value = note.freq * 2;
        overGain.gain.setValueAtTime(0, t);
        overGain.gain.linearRampToValueAtTime(note.volume * 0.22, t + 0.015);
        overGain.gain.exponentialRampToValueAtTime(0.0001, t + note.decay * 0.6);
        over.connect(overGain).connect(ctx.destination);
        over.start(t);
        over.stop(t + note.decay);
      }
      window.setTimeout(() => void ctx.close().catch(() => undefined), 2400);
    };
    if (ctx.state === 'suspended') {
      void ctx.resume().then(start).catch(() => undefined);
    } else {
      start();
    }
    return true;
  } catch {
    return false;
  }
}

/** If the user picked a replacement sound for this section, play it
 *  and return true so the original sound stays silent. */
export function playChosenSound(key: SoundKey): boolean {
  const { choice } = getSoundSetting(key);
  if (choice === 'default') return false;
  return playSoundPreset(choice);
}
