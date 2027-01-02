/** Elegant login-success chime: soft ascending major arpeggio
 *  (E5 → G#5 → B5 → E6), sine with a quiet triangle overtone.
 *  WebAudio only, no audio file. Fire-and-forget; never throws. */
import { isSoundOn, playChosenSound } from './soundEngine';
export function playLoginSuccessSound(force = false): void {
  if (!force && !isSoundOn('login')) return;
  if (!force && playChosenSound('login')) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx: AudioContext = new AudioCtx();
    const start = () => {
      if (ctx.state !== 'running') {
        void ctx.close().catch(() => undefined);
        return;
      }
      const notes = [659.25, 830.61, 987.77, 1318.5];
      notes.forEach((freq, i) => {
        const t = ctx.currentTime + 0.02 + i * 0.13;
        const last = i === notes.length - 1;
        const decay = last ? 1.1 : 0.65;
        // Main sine tone
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(last ? 0.22 : 0.17, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + decay + 0.05);
        // Quiet overtone for a glassy, premium feel
        const over = ctx.createOscillator();
        const overGain = ctx.createGain();
        over.type = 'triangle';
        over.frequency.value = freq * 2;
        overGain.gain.setValueAtTime(0, t);
        overGain.gain.linearRampToValueAtTime(0.045, t + 0.02);
        overGain.gain.exponentialRampToValueAtTime(0.0001, t + decay * 0.7);
        over.connect(overGain).connect(ctx.destination);
        over.start(t);
        over.stop(t + decay);
      });
      window.setTimeout(() => void ctx.close().catch(() => undefined), 2200);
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
