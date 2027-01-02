/** Cute panda touch sounds for the login/registration panda.
 *  WebAudio only, no audio file: short pitch-bent chirps through a soft
 *  lowpass, kept quiet so repeated pokes stay charming, not annoying.
 *  Every body part (head, ears, cheeks/nose, belly, each arm, each foot)
 *  can have its own sound, chosen in Preferences → Sound Settings →
 *  Panda Touch Sound from the panda sound list below. 'default' keeps
 *  that part's original hand-made squeak.
 *  Fire-and-forget; never throws. */
import type { PandaPart, PandaSoundChoice } from '../types';
import { loadUserPreferences } from './userPreferences';
import { isSoundOn } from './soundEngine';

export type PandaSoundZone = PandaPart | 'foot' | 'arm';

let sharedCtx: AudioContext | null = null;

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

interface Chirp {
  /** [timeOffset, frequency] pitch-bend points. */
  points: Array<[number, number]>;
  duration: number;
  volume: number;
  type?: OscillatorType;
}

const chirp = (points: Array<[number, number]>, duration: number, volume = 0.09, type?: OscillatorType): Chirp =>
  ({ points, duration, volume, type });

/** Each part's original ('default') sound. */
const PART_SOUNDS: Record<PandaPart, Chirp[]> = {
  // Happy: quick bright chirp up, like a delighted "eep!".
  head: [
    chirp([[0, 880], [0.06, 1320], [0.12, 1560]], 0.18),
    chirp([[0.13, 1180], [0.19, 1660]], 0.26, 0.06),
  ],
  // Ears: tiny twinkly double tickle.
  ears: [
    chirp([[0, 1560], [0.05, 1980]], 0.1, 0.06),
    chirp([[0.11, 1760], [0.16, 2210]], 0.22, 0.05),
  ],
  // Cheeks/nose: soft little kiss-pop.
  cheek: [chirp([[0, 520], [0.05, 980], [0.1, 760]], 0.14, 0.08)],
  // Belly (angry): two low descending grumbles.
  belly: [
    chirp([[0, 340], [0.09, 240], [0.16, 205]], 0.2, 0.11, 'triangle'),
    chirp([[0.19, 300], [0.27, 215], [0.34, 180]], 0.38, 0.09, 'triangle'),
  ],
  // Arms: wavy chirp, up-down-up like a little wave hello.
  armL: [chirp([[0, 720], [0.07, 1080], [0.14, 820], [0.21, 1150]], 0.27, 0.08)],
  armR: [chirp([[0, 790], [0.07, 1180], [0.14, 900], [0.21, 1260]], 0.27, 0.08)],
  // Feet: tiny high squeaks, slightly different per foot.
  footL: [chirp([[0, 1250], [0.05, 980], [0.09, 860]], 0.12, 0.07)],
  footR: [chirp([[0, 1380], [0.05, 1080], [0.09, 940]], 0.12, 0.07)],
};

/** The panda sound list the user can pick per body part. */
const PANDA_PRESETS: Record<Exclude<PandaSoundChoice, 'default'>, Chirp[]> = {
  // Classic toy squeak.
  squeak: [chirp([[0, 1100], [0.06, 1600], [0.12, 1150]], 0.16, 0.09)],
  // Tiny surprised "eep!".
  eep: [chirp([[0, 1500], [0.05, 2100]], 0.1, 0.08)],
  // Three falling giggles.
  giggle: [
    chirp([[0, 1350], [0.06, 1050]], 0.09, 0.08),
    chirp([[0.11, 1450], [0.17, 1120]], 0.2, 0.08),
    chirp([[0.22, 1550], [0.29, 1200]], 0.32, 0.07),
  ],
  // Springy boing.
  boing: [chirp([[0, 300], [0.1, 900], [0.18, 480], [0.26, 760], [0.34, 560]], 0.4, 0.09, 'triangle')],
  // Bubble pop.
  bubble: [chirp([[0, 420], [0.05, 1150]], 0.09, 0.1)],
  // Contented low purr.
  purr: [0, 0.09, 0.18, 0.27, 0.36].map((at) => chirp([[at, 190], [at + 0.05, 150]], at + 0.08, 0.07, 'triangle')),
  // Happy bird-like chirp.
  chirp: [chirp([[0, 1200], [0.06, 1750], [0.12, 1400], [0.18, 1900]], 0.24, 0.07)],
  // Soft baby mew.
  mew: [chirp([[0, 950], [0.1, 1250], [0.22, 820]], 0.3, 0.08)],
  // Cute hiccup.
  hiccup: [chirp([[0, 700], [0.04, 1350], [0.08, 900]], 0.12, 0.09)],
  // Sleepy snore.
  snore: [
    chirp([[0, 240], [0.18, 170]], 0.24, 0.07, 'triangle'),
    chirp([[0.3, 210], [0.46, 150]], 0.52, 0.06, 'triangle'),
  ],
  // Big slow yawn.
  yawn: [chirp([[0, 620], [0.22, 880], [0.45, 460]], 0.55, 0.08)],
  // Nom-nom munching.
  nom: [0, 0.14, 0.28].map((at) => chirp([[at, 560], [at + 0.05, 340]], at + 0.1, 0.09, 'triangle')),
  // Joyful trill.
  trill: [0, 0.07, 0.14, 0.21].map((at, i) => chirp([[at, 1400 + i * 160], [at + 0.05, 1750 + i * 160]], at + 0.08, 0.06)),
  // Surprised gasp up.
  surprise: [chirp([[0, 650], [0.09, 1500], [0.16, 1700]], 0.22, 0.09)],
  // Ticklish wiggle.
  tickle: [chirp([[0, 1000], [0.05, 1450], [0.1, 1050], [0.15, 1500], [0.2, 1100], [0.25, 1550]], 0.32, 0.07)],
  // Bouncy hop.
  bounce: [
    chirp([[0, 520], [0.08, 980], [0.14, 640]], 0.18, 0.09),
    chirp([[0.18, 620], [0.25, 1120], [0.31, 760]], 0.36, 0.08),
  ],
  // Tiny sneeze.
  sneeze: [
    chirp([[0, 800], [0.12, 1050]], 0.16, 0.05),
    chirp([[0.17, 1700], [0.24, 700]], 0.3, 0.1),
  ],
  // Kissy mwah.
  kiss: [chirp([[0, 480], [0.07, 1050], [0.13, 620]], 0.17, 0.09)],
  // Soft paw tap.
  pawtap: [chirp([[0, 380], [0.05, 260]], 0.1, 0.1, 'triangle')],
};

function playChirps(chirps: Chirp[]): void {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const play = () => {
      if (ctx.state !== 'running') return;
      // Slight random detune so every poke sounds a tiny bit alive.
      const detune = 0.97 + Math.random() * 0.06;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 3400;
      filter.connect(ctx.destination);
      for (const c of chirps) {
        const t0 = ctx.currentTime + 0.01;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = c.type ?? 'sine';
        c.points.forEach(([offset, freq], i) => {
          const t = t0 + offset;
          if (i === 0) osc.frequency.setValueAtTime(freq * detune, t);
          else osc.frequency.exponentialRampToValueAtTime(freq * detune, t);
        });
        const start = t0 + c.points[0][0];
        const end = t0 + c.duration;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(c.volume, start + 0.018);
        gain.gain.setValueAtTime(c.volume, Math.max(start + 0.018, end - 0.06));
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        osc.connect(gain).connect(filter);
        osc.start(start);
        osc.stop(end + 0.05);
      }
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

const toPart = (zone: PandaSoundZone): PandaPart =>
  zone === 'foot' ? 'footL' : zone === 'arm' ? 'armL' : zone;

/** Preview one panda sound for a part (Preferences play buttons).
 *  Plays regardless of the on/off switches, like other previews. */
export function previewPandaSound(choice: PandaSoundChoice, part: PandaPart = 'head'): void {
  playChirps(choice === 'default' ? PART_SOUNDS[part] : PANDA_PRESETS[choice]);
}

export function playPandaSound(zone: PandaSoundZone, force = false): void {
  if (!force && !isSoundOn('panda')) return;
  const part = toPart(zone);
  let choice: PandaSoundChoice = 'default';
  try {
    choice = loadUserPreferences().pandaPartSounds?.[part] ?? 'default';
  } catch {
    choice = 'default';
  }
  playChirps(choice === 'default' ? PART_SOUNDS[part] : PANDA_PRESETS[choice]);
}
