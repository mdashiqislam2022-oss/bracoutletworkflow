/** Swipe sounds for manually swiping / bringing forward the dashboard's
 *  stacked bank cards. WebAudio only, no audio file: filtered-noise
 *  sweeps (like a card sliding through air) layered with a gentle tone
 *  gliss, timed to the ~420ms fly-away animation and kept quiet.
 *  The user picks from a swipe-only list in Preferences → Sound
 *  Settings → Bank Card Swipe Sound; 'default' is the classic whoosh.
 *  Manual interaction only — auto-rotation stays silent.
 *  Fire-and-forget; never throws. */
import type { SwipeSoundChoice } from '../types';
import { isSoundOn } from './soundEngine';
import { loadUserPreferences } from './userPreferences';

let sharedCtx: AudioContext | null = null;
let lastPlayedAt = 0;

function getCtx(): AudioContext | null {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx || sharedCtx.state === 'closed') sharedCtx = new AudioCtx();
    return sharedCtx;
  } catch {
    return null;
  }
}

interface SwipePreset {
  duration: number;
  /** Bandpass sweep for a rightward swipe (Hz); leftward mirrors it. */
  from: number;
  to: number;
  q: number;
  volume: number;
  /** Soft tone gliss underneath (rightward). */
  toneFrom: number;
  toneTo: number;
  toneVolume: number;
  toneType?: OscillatorType;
  /** Extra short noise bursts (double swipe / shuffle). */
  bursts?: number;
  burstGap?: number;
  /** Sweep against the swipe direction (reverse swipe). */
  reverse?: boolean;
  /** Little sparkle notes after the sweep (glass / premium / magic). */
  sparkle?: number[];
}

const preset = (p: Partial<SwipePreset> & Pick<SwipePreset, 'from' | 'to'>): SwipePreset => ({
  duration: 0.42, q: 1.1, volume: 0.11,
  toneFrom: 520, toneTo: 780, toneVolume: 0.35,
  ...p,
});

/** The swipe sound list (Preferences → Bank Card Swipe Sound). */
const SWIPE_PRESETS: Record<SwipeSoundChoice, SwipePreset> = {
  // Classic whoosh — the original hand-made swipe.
  default: preset({ from: 380, to: 1900 }),
  // Smooth silk sliding.
  silk: preset({ from: 600, to: 2400, q: 0.8, volume: 0.08, toneFrom: 660, toneTo: 990, toneVolume: 0.22, duration: 0.48 }),
  // Deep, soft velvet glide.
  velvet: preset({ from: 240, to: 900, q: 0.7, volume: 0.1, toneFrom: 392, toneTo: 587, toneVolume: 0.3, toneType: 'triangle', duration: 0.52 }),
  // Dry paper-card rustle.
  paper: preset({ from: 1800, to: 4200, q: 0.6, volume: 0.07, toneFrom: 880, toneTo: 660, toneVolume: 0.08, duration: 0.34 }),
  // Stiff plastic card through a slot.
  plastic: preset({ from: 900, to: 2600, q: 2.6, volume: 0.09, toneFrom: 740, toneTo: 1100, toneVolume: 0.12, toneType: 'square', duration: 0.36 }),
  // Gentle air breeze.
  breeze: preset({ from: 300, to: 1200, q: 0.5, volume: 0.07, toneFrom: 440, toneTo: 659, toneVolume: 0.18, duration: 0.58 }),
  // Stronger wind rush.
  wind: preset({ from: 250, to: 2100, q: 0.9, volume: 0.14, toneFrom: 349, toneTo: 698, toneVolume: 0.2, duration: 0.5 }),
  // Quick, snappy swipe.
  swift: preset({ from: 700, to: 3200, q: 1.4, volume: 0.1, toneFrom: 784, toneTo: 1318, toneVolume: 0.25, duration: 0.24 }),
  // Slow elegant glide.
  slow: preset({ from: 320, to: 1400, q: 0.8, volume: 0.08, toneFrom: 523, toneTo: 784, toneVolume: 0.28, duration: 0.72 }),
  // Two swipes back to back.
  double: preset({ from: 500, to: 2200, q: 1.2, volume: 0.09, toneFrom: 587, toneTo: 880, toneVolume: 0.22, duration: 0.26, bursts: 2, burstGap: 0.2 }),
  // Sweep against the movement.
  reverse: preset({ from: 380, to: 1900, reverse: true }),
  // Feather-light slide.
  feather: preset({ from: 900, to: 3000, q: 0.5, volume: 0.05, toneFrom: 1046, toneTo: 1568, toneVolume: 0.14, duration: 0.46 }),
  // Glassy glide with a clear ring.
  glass: preset({ from: 1200, to: 3600, q: 3.2, volume: 0.06, toneFrom: 1318, toneTo: 1975, toneVolume: 0.2, duration: 0.44, sparkle: [2637] }),
  // Satin sweep — smooth and warm.
  satin: preset({ from: 450, to: 1800, q: 0.9, volume: 0.09, toneFrom: 587, toneTo: 880, toneVolume: 0.3, toneType: 'triangle', duration: 0.5 }),
  // Deep low whoosh.
  deep: preset({ from: 140, to: 650, q: 0.8, volume: 0.13, toneFrom: 262, toneTo: 392, toneVolume: 0.4, toneType: 'triangle', duration: 0.48 }),
  // Tiny light flick.
  flick: preset({ from: 1400, to: 3400, q: 1.6, volume: 0.07, toneFrom: 1174, toneTo: 1760, toneVolume: 0.18, duration: 0.18 }),
  // Card flipping over.
  flip: preset({ from: 800, to: 500, q: 1.8, volume: 0.1, toneFrom: 988, toneTo: 587, toneVolume: 0.22, duration: 0.3, bursts: 2, burstGap: 0.13 }),
  // Cards shuffling together.
  shuffle: preset({ from: 1000, to: 2800, q: 0.7, volume: 0.07, toneFrom: 784, toneTo: 1046, toneVolume: 0.1, duration: 0.16, bursts: 3, burstGap: 0.12 }),
  // Premium banking glide with a soft chime tail.
  premium: preset({ from: 420, to: 2000, q: 1.0, volume: 0.09, toneFrom: 659, toneTo: 1046, toneVolume: 0.3, toneType: 'triangle', duration: 0.5, sparkle: [1318, 1760] }),
  // Magic sweep with twinkling tail.
  magic: preset({ from: 600, to: 3200, q: 1.3, volume: 0.08, toneFrom: 880, toneTo: 1760, toneVolume: 0.24, duration: 0.46, sparkle: [2093, 2637, 3135] }),
};

function playSwipe(choice: SwipeSoundChoice, direction: 1 | -1, strength: number, bypassThrottle: boolean): void {
  try {
    const now = Date.now();
    if (!bypassThrottle && now - lastPlayedAt < 160) return; // avoid stacking on rapid swipes
    lastPlayedAt = now;
    const ctx = getCtx();
    if (!ctx) return;
    const spec = SWIPE_PRESETS[choice] || SWIPE_PRESETS.default;
    const play = () => {
      if (ctx.state !== 'running') return;
      const t0 = ctx.currentTime + 0.01;
      const volume = spec.volume * (0.45 + 0.55 * Math.min(1, Math.max(0, strength)));
      const forward = (direction > 0) !== Boolean(spec.reverse);
      const bursts = spec.bursts || 1;
      const gap = spec.burstGap || spec.duration;

      for (let b = 0; b < bursts; b++) {
        const start = t0 + b * gap;
        const duration = spec.duration;
        // Noise whoosh: white noise through a bandpass that sweeps with
        // the card's direction, swelling then fading like moving air.
        const noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.Q.value = spec.q;
        band.frequency.setValueAtTime(forward ? spec.from : spec.to, start);
        band.frequency.exponentialRampToValueAtTime(forward ? spec.to : spec.from, start + duration * 0.75);
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0, start);
        noiseGain.gain.linearRampToValueAtTime(volume, start + duration * 0.32);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        noise.connect(band).connect(noiseGain).connect(ctx.destination);
        noise.start(start);
        noise.stop(start + duration + 0.05);

        // Soft tone underneath: gentle gliss so it feels musical, not harsh.
        const osc = ctx.createOscillator();
        osc.type = spec.toneType || 'sine';
        osc.frequency.setValueAtTime(forward ? spec.toneFrom : spec.toneTo, start);
        osc.frequency.exponentialRampToValueAtTime(forward ? spec.toneTo : spec.toneFrom, start + duration * 0.8);
        const toneGain = ctx.createGain();
        toneGain.gain.setValueAtTime(0, start);
        toneGain.gain.linearRampToValueAtTime(volume * spec.toneVolume, start + 0.07);
        toneGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(toneGain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration + 0.05);
      }

      // Sparkle tail for the glassy / premium / magic swipes.
      (spec.sparkle || []).forEach((freq, i) => {
        const start = t0 + spec.duration * 0.55 + i * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(volume * 0.35, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.5);
      });
    };
    if (ctx.state === 'suspended') {
      void ctx.resume().then(play).catch(() => undefined);
    } else {
      play();
    }
  } catch {
    // Sound is decorative; ignore failures.
  }
}

/** Preview one swipe sound (Preferences play buttons).
 *  Plays regardless of the on/off switches, like other previews. */
export function previewCardSwipeSound(choice: SwipeSoundChoice): void {
  playSwipe(choice, 1, 1, true);
}

/**
 * @param direction 1 = card flies right, -1 = flies left (sweep follows).
 * @param strength  0..1 — swipe fly-away is fuller, click bring-to-front softer.
 */
export function playCardSwipeSound(direction: 1 | -1 = 1, strength = 1, force = false): void {
  if (!force && !isSoundOn('cardSwipe')) return;
  let choice: SwipeSoundChoice = 'default';
  try {
    choice = loadUserPreferences().cardSwipeSound || 'default';
  } catch {
    choice = 'default';
  }
  playSwipe(choice, direction, strength, force);
}
