/** Cute panda squeaks for touching the login/registration panda.
 *  WebAudio only, no audio file: short pitch-bent sine chirps through a
 *  soft lowpass, kept quiet so repeated pokes stay charming, not annoying.
 *  Each body part sounds a little different:
 *   - belly (angry): low grumpy descending squeak, double grumble
 *   - head: bright happy chirp up
 *   - foot: tiny high squeak
 *   - arm: wavy wave chirp
 *  Fire-and-forget; never throws. */
import { isSoundOn, playChosenSound } from './soundEngine';

export type PandaSoundZone = 'belly' | 'head' | 'foot' | 'arm';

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

const SOUNDS: Record<PandaSoundZone, Chirp[]> = {
  // Grumpy: two low descending grumbles.
  belly: [
    { points: [[0, 340], [0.09, 240], [0.16, 205]], duration: 0.2, volume: 0.11, type: 'triangle' },
    { points: [[0.19, 300], [0.27, 215], [0.34, 180]], duration: 0.38, volume: 0.09, type: 'triangle' },
  ],
  // Happy: quick bright chirp up, like a delighted "eep!".
  head: [
    { points: [[0, 880], [0.06, 1320], [0.12, 1560]], duration: 0.18, volume: 0.09 },
    { points: [[0.13, 1180], [0.19, 1660]], duration: 0.26, volume: 0.06 },
  ],
  // Tiny squeak.
  foot: [{ points: [[0, 1250], [0.05, 980], [0.09, 860]], duration: 0.12, volume: 0.07 }],
  // Wavy chirp, up-down-up like a little wave hello.
  arm: [{ points: [[0, 720], [0.07, 1080], [0.14, 820], [0.21, 1150]], duration: 0.27, volume: 0.08 }],
};

export function playPandaSound(zone: PandaSoundZone, force = false): void {
  if (!force && !isSoundOn('panda')) return;
  if (!force && playChosenSound('panda')) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const play = () => {
      if (ctx.state !== 'running') return;
      // Slight random detune so every poke sounds a tiny bit alive.
      const detune = 0.97 + Math.random() * 0.06;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 3200;
      filter.connect(ctx.destination);
      for (const chirp of SOUNDS[zone]) {
        const t0 = ctx.currentTime + 0.01;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = chirp.type ?? 'sine';
        chirp.points.forEach(([offset, freq], i) => {
          const t = t0 + offset;
          if (i === 0) osc.frequency.setValueAtTime(freq * detune, t);
          else osc.frequency.exponentialRampToValueAtTime(freq * detune, t);
        });
        const start = t0 + chirp.points[0][0];
        const end = t0 + chirp.duration;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(chirp.volume, start + 0.018);
        gain.gain.setValueAtTime(chirp.volume, Math.max(start + 0.018, end - 0.06));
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
