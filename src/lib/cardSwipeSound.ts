/** Soft whoosh for manually swiping / bringing forward the dashboard's
 *  stacked bank cards. WebAudio only, no audio file: a filtered-noise
 *  sweep (like a card sliding through air) layered with a gentle sine
 *  gliss, timed to the ~420ms fly-away animation and kept quiet.
 *  Manual interaction only — auto-rotation stays silent.
 *  Fire-and-forget; never throws. */
import { isSoundOn, playChosenSound } from './soundEngine';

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

/**
 * @param direction 1 = card flies right, -1 = flies left (sweep follows).
 * @param strength  0..1 — swipe fly-away is fuller, click bring-to-front softer.
 */
export function playCardSwipeSound(direction: 1 | -1 = 1, strength = 1, force = false): void {
  if (!force && !isSoundOn('cardSwipe')) return;
  if (!force && playChosenSound('cardSwipe')) return;
  try {
    const now = Date.now();
    if (now - lastPlayedAt < 160) return; // avoid stacking on rapid swipes
    lastPlayedAt = now;
    const ctx = getCtx();
    if (!ctx) return;
    const play = () => {
      if (ctx.state !== 'running') return;
      const t0 = ctx.currentTime + 0.01;
      const duration = 0.42;
      const volume = 0.05 + 0.07 * Math.min(1, Math.max(0, strength));

      // Noise whoosh: white noise through a bandpass that sweeps with
      // the card's direction, swelling then fading like moving air.
      const noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 1.1;
      const sweepFrom = direction > 0 ? 380 : 1900;
      const sweepTo = direction > 0 ? 1900 : 380;
      band.frequency.setValueAtTime(sweepFrom, t0);
      band.frequency.exponentialRampToValueAtTime(sweepTo, t0 + duration * 0.75);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0, t0);
      noiseGain.gain.linearRampToValueAtTime(volume, t0 + duration * 0.32);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      noise.connect(band).connect(noiseGain).connect(ctx.destination);
      noise.start(t0);
      noise.stop(t0 + duration + 0.05);

      // Soft tone underneath: gentle gliss so it feels musical, not harsh.
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(direction > 0 ? 520 : 780, t0);
      osc.frequency.exponentialRampToValueAtTime(direction > 0 ? 780 : 520, t0 + duration * 0.8);
      const toneGain = ctx.createGain();
      toneGain.gain.setValueAtTime(0, t0);
      toneGain.gain.linearRampToValueAtTime(volume * 0.35, t0 + 0.07);
      toneGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(toneGain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.05);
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
