// The voice catalogue. Characters and voices are separate lists, so any character can use any voice.
// `sarvam` holds Sarvam's own voice names, by language. Nobody has auditioned these for Kal Kar yet.
export const VOICES = [
  { id: 'shalini', name: 'Shalini', about: 'Warm, steady', sarvam: { en: 'shalini_en_companion', hi: 'shalini_enhi_companion' }, pitch: 205 },
  { id: 'simran', name: 'Simran', about: 'Bright, excitable', sarvam: { en: 'simran_en_conversation', hi: 'simran_enhi_companion' }, pitch: 250 },
  { id: 'ishita', name: 'Ishita', about: 'Crisp, social', sarvam: { en: 'ishita_en_social', hi: 'ishita_enhi_companion' }, pitch: 225 },
  { id: 'shubh', name: 'Shubh', about: 'Easy, close', sarvam: { hi: 'shubh_enhi_companion' }, pitch: 118 },
  { id: 'sunny', name: 'Sunny', about: 'Quick, punchy', sarvam: { en: 'sunny_en_social', hi: 'sunny_hi_reels' }, pitch: 140 },
  { id: 'ojas', name: 'Ojas', about: 'Relaxed, light', sarvam: { en: 'ojas_en_social' }, pitch: 128 },
];

// One sound at a time. This prototype plays a synthesised murmur in place of a Sarvam voice, so it costs nothing.
// The mouth is driven by the measured loudness of whatever is playing, so a real voice file will work the same way.
let ctx, now;
export function hush() { now?.(); now = null; }
export function murmur(text, voice, volume, onLevel, onEnd) {
  hush();
  ctx ??= new AudioContext(); ctx.resume();
  const meter = ctx.createAnalyser(), out = ctx.createGain(), osc = ctx.createOscillator(), env = ctx.createGain(), low = ctx.createBiquadFilter();
  meter.fftSize = 512; out.gain.value = volume; osc.type = 'sawtooth'; low.type = 'lowpass'; low.Q.value = 5; env.gain.value = 0;
  osc.connect(low).connect(env).connect(meter); env.connect(out).connect(ctx.destination);
  let t = ctx.currentTime + .04;
  for (const w of text.split(/\s+/)) {
    for (let i = 0; i < Math.max(1, Math.round(w.length / 3)); i++) {
      const len = .085 + Math.random() * .05;
      osc.frequency.setValueAtTime(voice.pitch * (.9 + Math.random() * .28), t);
      low.frequency.setValueAtTime(420 + Math.random() * 1100, t);
      env.gain.setValueAtTime(.0001, t); env.gain.linearRampToValueAtTime(.12 + Math.random() * .12, t + .025); env.gain.linearRampToValueAtTime(.0001, t + len);
      t += len + .015;
    }
    t += /[.?!,]$/.test(w) ? .2 : .035;
  }
  osc.start(); osc.stop(t);
  const buf = new Float32Array(meter.fftSize); let raf;
  const tick = () => { meter.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; onLevel(Math.min(1, Math.sqrt(e / buf.length) * 11)); raf = requestAnimationFrame(tick); };
  tick();
  let over = false;
  const stop = () => { if (over) return; over = true; cancelAnimationFrame(raf); osc.onended = null; try { osc.stop(); } catch { /* already stopped */ } osc.disconnect(); out.disconnect(); now = null; onEnd(); };
  osc.onended = stop; now = stop;
}
