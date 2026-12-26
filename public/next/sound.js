// All sound goes through here: one voice at a time, and effects step aside for it.
// Every effect is made from oscillators and noise, so there are no sound files and no licences.
let ctx, out, fx, talkBus, meter, playing, noiseBuffer;
const on = { voice: true, effects: true };
try { on.voice = localStorage.kkMuted !== '1'; on.effects = localStorage.kkEffects !== '0'; } catch {}
export const settings = () => ({ ...on });

// Called from a tap or a key press only. Browsers refuse sound before that, and so do we.
export function wake() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    fx = ctx.createGain(); fx.gain.value = .5; fx.connect(out);
    talkBus = ctx.createGain(); meter = ctx.createAnalyser(); meter.fftSize = 1024; talkBus.connect(meter); meter.connect(out);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0); let x = 7; for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; }
  }
  if (ctx.state === 'suspended') ctx.resume();
}
const tone = (at, f, dur, { type = 'sine', gain = .3, to = f, soft = .004 } = {}) => {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur * .7);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + soft); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g).connect(fx); o.start(t); o.stop(t + dur + .02);
};
const hiss = (at, dur, f, { q = 1, gain = .3, to = f, soft = .01 } = {}) => {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
  s.buffer = noiseBuffer; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + soft); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(b).connect(g).connect(fx); s.start(t); s.stop(t + dur + .02);
};
const dhol = (at, gain = .8, f = 150) => { tone(at, f, .34, { to: f * .36, gain }); hiss(at, .05, 1900, { gain: gain * .5 }); };
const bell = (at, f, gain = .16, dur = 1.1) => [1, 2.76, 5.4].forEach((m, i) => tone(at, f * m, dur / (i + 1), { gain: gain / (i * 1.6 + 1) }));
const pluck = (at, f, gain = .16, dur = .5) => { tone(at, f, dur, { type: 'triangle', gain }); tone(at, f * 2.003, dur * .6, { type: 'sawtooth', gain: gain * .18 }); };
export const CUES = {
  open: () => [0, .16, .32, .5].forEach((t, i) => pluck(t, [146.8, 220, 293.7, 440][i], .16, .9)),
  notice: () => { dhol(0, .4, 120); bell(.09, 1240, .05, .5); },
  file: () => { hiss(0, .26, 900, { to: 3800, q: .7, gain: .34, soft: .09 }); hiss(.27, .09, 420, { gain: .55 }); tone(.27, 95, .16, { gain: .45, to: 60 }); },
  // The serial moment: three hits, one for each cut of the camera (see REACTION in app.js).
  sting: () => [0, .27, .54].forEach((t, i) => { dhol(t, .75 + i * .12, 150 - i * 14); [1, 1.189, 1.498].forEach(m => tone(t, 220 * m * [1, 1.06, 1.335][i], i === 2 ? 1.1 : .24, { type: 'sawtooth', gain: .055, soft: .012 })); }),
  taunt: () => { bell(0, 1860, .07, .6); bell(.07, 2090, .05, .5); },
  stamp: () => { tone(0, 130, .2, { gain: .9, to: 48 }); hiss(0, .07, 700, { gain: .7 }); },
  start: () => { for (let i = 0; i < 7; i++) hiss(i * .055, .025, 2600 + i * 180, { q: 4, gain: .32 }); bell(.46, 1318, .16, 1); },
  pause: () => { pluck(0, 440, .14, .3); pluck(.13, 293.7, .14, .5); },
  resume: () => { pluck(0, 293.7, .14, .3); pluck(.13, 440, .14, .5); },
  done: () => { [293.7, 370, 440, 587.3].forEach((f, i) => pluck(i * .11, f, .18, .7)); dhol(.44, .6); dhol(.62, .45, 170); dhol(.74, .7); bell(.74, 1174, .12, 1.4); },
  verdict: () => { bell(0, 523, .22, 2.4); bell(.5, 523, .14, 2); },
};
export function cue(name) {
  if (!ctx || !on.effects || !CUES[name] || playing) return; // her voice always wins
  CUES[name]();
}
export function stopVoice() {
  if (!playing) return;
  const p = playing; playing = null;
  p.gain.gain.setTargetAtTime(0, ctx.currentTime, .025); p.source.stop(ctx.currentTime + .12);
  fx.gain.setTargetAtTime(.5, ctx.currentTime, .15);
  p.done();
}
// Plays one recording. shape() gets 'shut', 'half' or 'open' from how loud the voice is at that instant.
export async function speak(bytes, shape) {
  const audio = await ctx.decodeAudioData(bytes);
  stopVoice();
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = audio; source.connect(gain).connect(talkBus);
  fx.gain.setTargetAtTime(.06, ctx.currentTime, .04); // duck
  await new Promise(done => {
    const me = playing = { source, gain, done };
    source.onended = () => { if (playing === me) stopVoice(); };
    source.start();
    const wave = new Float32Array(meter.fftSize); let peak = .05, now = 'shut', since = 0;
    (function listen(t = 0) {
      if (playing !== me) return shape('shut');
      meter.getFloatTimeDomainData(wave);
      let sum = 0; for (const v of wave) sum += v * v;
      const loud = Math.sqrt(sum / wave.length); peak = Math.max(peak * .998, loud, .05);
      const r = loud / peak, to = r > (now === 'open' ? .5 : .6) ? 'open' : r > (now === 'shut' ? .26 : .18) ? 'half' : 'shut';
      if (to !== now && t - since > 55) { now = to; since = t; shape(to); }
      requestAnimationFrame(listen);
    })();
  });
}
export function toggle(which) {
  on[which] = !on[which];
  try { if (which === 'voice') localStorage.kkMuted = on.voice ? '' : '1'; else localStorage.kkEffects = on.effects ? '1' : '0'; } catch {}
  if (which === 'voice' && !on.voice) stopVoice();
  return on[which];
}
