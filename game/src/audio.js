// Tiny WebAudio synth: engine hum, delivery chime, thunder rumble. No assets.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 62;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function setEngine(speedRatio, flying) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(52 + speedRatio * 68, t, 0.12);
  engineGain.gain.setTargetAtTime(muted || !flying ? 0 : 0.028 + speedRatio * 0.03, t, 0.15);
}

function tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfxDrop = () => tone(880, 0.35, 'sine', 0.1, 0, 220);
export const sfxDelivered = () => { tone(659, 0.16, 'triangle', 0.14); tone(880, 0.16, 'triangle', 0.14, 0.13); tone(1318, 0.3, 'triangle', 0.15, 0.26); };
export const sfxPickup = () => { tone(523, 0.12, 'square', 0.06); tone(784, 0.2, 'square', 0.06, 0.1); };
export const sfxHit = () => tone(110, 0.5, 'sawtooth', 0.18, 0, 45);
export const sfxThunder = () => tone(58, 0.9, 'sawtooth', 0.1, 0, 34);
export const sfxWin = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.15, i * 0.16));
export const sfxLose = () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.13, i * 0.2));

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;
