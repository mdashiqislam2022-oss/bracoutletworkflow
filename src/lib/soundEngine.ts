/** Per-section sound choices (Preferences → Sound).
 *  Every site sound can be turned on/off individually and can be
 *  replaced with one of these WebAudio presets. 'default' keeps the
 *  sound's original hand-made version in its own module. */
import type { SoundChoice, SoundKey, SoundSetting } from '../types';
import { loadUserPreferences } from './userPreferences';

export const SOUND_CHOICES: SoundChoice[] = ['default', 'chime', 'bell', 'pop', 'soft', 'whoosh', 'sunrise', 'crystal', 'harp', 'piano', 'marimba', 'sparkle', 'ocean', 'forest', 'royal', 'dream', 'morning', 'golden', 'silver', 'welcome'];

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

/** A gentle login-style melody: notes rise one after another and ring out. */
const melody = (freqs: number[], step: number, decay: number, volume: number, type: OscillatorType = 'sine'): PresetNote[] =>
  freqs.map((freq, i) => ({ freq, at: i * step, decay, volume: volume * (i === freqs.length - 1 ? 1.15 : 1), type }));

/** Two soft notes sounding together (a warm welcome chord). */
const chord = (freqs: number[], at: number, decay: number, volume: number, type: OscillatorType = 'triangle'): PresetNote[] =>
  freqs.map((freq) => ({ freq, at, decay, volume, type }));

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
  // Warm sunrise welcome — slow major rise (C–E–G–C).
  sunrise: melody([523.25, 659.25, 783.99, 1046.5], 0.16, 1.1, 0.14, 'triangle'),
  // Bright crystal sparkle — high pentatonic shimmer.
  crystal: melody([1318.5, 1567.98, 1760, 2093], 0.09, 0.8, 0.1),
  // Flowing harp glissando.
  harp: melody([587.33, 739.99, 880, 1174.66, 1479.98], 0.08, 1.0, 0.11, 'triangle'),
  // Calm piano welcome — two soft chords.
  piano: [...chord([523.25, 659.25], 0, 1.2, 0.11), ...chord([587.33, 783.99, 1046.5], 0.32, 1.4, 0.1)],
  // Cheerful wooden marimba bounce.
  marimba: melody([659.25, 783.99, 659.25, 1046.5], 0.13, 0.45, 0.16, 'triangle'),
  // Twinkling star sparkle.
  sparkle: melody([1567.98, 2093, 1760, 2637.02], 0.07, 0.7, 0.08),
  // Slow ocean wave — soft notes swelling up and settling.
  ocean: [
    { freq: 440, at: 0, decay: 1.2, volume: 0.09, type: 'sine', glideFrom: 392 },
    { freq: 659.25, at: 0.28, decay: 1.3, volume: 0.1, type: 'sine', glideFrom: 523.25 },
    { freq: 880, at: 0.56, decay: 1.5, volume: 0.1, type: 'sine', glideFrom: 659.25 },
  ],
  // Fresh forest morning — gentle bird-like two-tone.
  forest: melody([987.77, 1318.5, 1174.66, 1567.98], 0.14, 0.6, 0.1),
  // Royal bank welcome — proud, warm chord rise.
  royal: [...chord([392, 523.25], 0, 1.1, 0.12), ...chord([523.25, 659.25, 783.99], 0.3, 1.5, 0.11)],
  // Dreamy lullaby arpeggio.
  dream: melody([783.99, 987.77, 1174.66, 987.77, 1567.98], 0.18, 1.2, 0.09),
  // Bright good-morning greeting.
  morning: melody([659.25, 880, 1046.5, 1318.5], 0.12, 0.9, 0.13),
  // Golden premium chime — rich, slow and elegant.
  golden: melody([587.33, 880, 1174.66, 1760], 0.2, 1.4, 0.12, 'triangle'),
  // Silver bell trio — clear and classy.
  silver: melody([1174.66, 1567.98, 2093], 0.18, 1.2, 0.1),
  // Friendly welcome-home melody.
  welcome: melody([523.25, 783.99, 659.25, 1046.5, 1318.5], 0.14, 1.0, 0.13),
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
      window.setTimeout(() => void ctx.close().catch(() => undefined), 3200);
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
