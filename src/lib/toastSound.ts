/** Pleasant toast popup sound: a soft, short "pop" chime.
 *  Success = gentle two-note rise, info = single soft note,
 *  error = lower, calmer two-note fall. WebAudio only, no file.
 *  Fire-and-forget; never throws. */
import { isSoundOn, playChosenSound } from './soundEngine';

let lastKey = '';
let lastAt = 0;

export function playToastSound(type: 'success' | 'error' | 'info', message: string, force = false): void {
  if (!force && !isSoundOn('toast')) return;
  if (!force && playChosenSound('toast')) return;
  try {
    // Guard against double-mount / duplicate triggers for the same toast.
    const key = `${type}:${message}`;
    const now = Date.now();
    if (key === lastKey && now - lastAt < 600) return;
    lastKey = key;
    lastAt = now;

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx: AudioContext = new AudioCtx();

    const notes =
      type === 'success'
        ? [880, 1318.5] // A5 -> E6, bright and happy
        : type === 'error'
          ? [523.25, 392] // C5 -> G4, soft warning
          : [987.77]; // B5, single gentle ping

    const start = () => {
      if (ctx.state !== 'running') {
        void ctx.close().catch(() => undefined);
        return;
      }
      notes.forEach((freq, i) => {
        const t = ctx.currentTime + 0.01 + i * 0.09;
        const decay = 0.45;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.94, t);
        osc.frequency.exponentialRampToValueAtTime(freq, t + 0.04);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + decay + 0.05);

        // Quiet glassy overtone
        const over = ctx.createOscillator();
        const overGain = ctx.createGain();
        over.type = 'triangle';
        over.frequency.value = freq * 2;
        overGain.gain.setValueAtTime(0, t);
        overGain.gain.linearRampToValueAtTime(0.03, t + 0.015);
        overGain.gain.exponentialRampToValueAtTime(0.0001, t + decay * 0.6);
        over.connect(overGain).connect(ctx.destination);
        over.start(t);
        over.stop(t + decay);
      });
      window.setTimeout(() => void ctx.close().catch(() => undefined), 1200);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(start).catch(() => undefined);
    } else {
      start();
    }
  } catch {
    // Sound is decorative; ignore failures.
  }
}
