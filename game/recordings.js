// Real recordings, laid over the sounds the game makes for itself. Each file is fetched only when a place needs it, after
// sound has been switched on, and never when the device asks to save data. If one can't load, the made sounds carry on alone.
// Who recorded each one, and under what licence, is in public/game/sounds/CREDITS.md and in Settings.
const rand = (a, b) => a + Math.random() * (b - a);

// air: long recordings that loop under a place, as [file, loudness, when]. now: short ones that stand in for a made sound.
// `when` is day or night, by the light outside. Nothing here is needed to understand the game.
export const FILES = { cutlery: { by: 'thore (PDSounds)', licence: 'Public domain', page: 'https://commons.wikimedia.org/wiki/File:Cutlery_on_table.ogg' } };
export const AIR = {};
export const CALLS = { steel: { file: 'cutlery', gain: .1, takes: [[.3, .95], [1.86, .5], [2.88, .5], [4.03, .5]] } };
// How far the made version of the same air steps back once a recording is playing.
export const UNDER = .4;
export const airOf = (place, day) => (AIR[place] || []).filter(([file, , when]) => FILES[file] && (!when || (when === 'day') === day)).map(([file, gain]) => ({ file, gain }));

export class Recordings {
  constructor(get = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })) { this.get = get; this.kept = new Map(); this.playing = new Map(); }
  get spare() { return !globalThis.navigator?.connection?.saveData; }
  // One request for each file, once. A file that fails is left alone for the rest of the visit.
  load(c, file) {
    if (!FILES[file] || !this.spare) return null; const had = this.kept.get(file); if (had) return had.buffer || null; const k = {}; this.kept.set(file, k);
    k.wait = this.get(`sounds/${file}.mp3`).then(d => c.decodeAudioData(d)).then(b => { k.buffer = FILES[file].loop ? seamless(c, b) : b; }, () => { k.failed = true; }); return null;
  }
  // Called now and then: starts what this place should have, and lets go of what it should not.
  settle(c, out, place, day) {
    const want = airOf(place, day), t = c.currentTime; let on = false;
    for (const [file, p] of this.playing) if (!want.some(w => w.file === file)) { p.gain.gain.setTargetAtTime(0, t, .6); p.source.stop(t + 3.5); this.playing.delete(file); }
    for (const { file, gain } of want) { const b = this.load(c, file); if (!b) continue; on = true; let p = this.playing.get(file); if (!p) { const source = c.createBufferSource(), g = c.createGain(); source.buffer = b; source.loop = true; g.gain.value = 0; source.connect(g).connect(out); source.start(t, rand(0, b.duration - .1)); this.playing.set(file, p = { source, gain: g }); } if (p.level !== gain) { p.level = gain; p.gain.gain.setTargetAtTime(gain, t, 1.2); } }
    return on;
  }
  // Plays one of the takes in a short recording. False means it isn't here yet, so the made sound should play instead.
  call(c, out, name, level, pan) {
    const one = CALLS[name]; if (!one) return false; const b = this.load(c, one.file); if (!b) return false;
    const [from, len] = one.takes[Math.random() * one.takes.length | 0], t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), v = level * one.gain; s.buffer = b; s.playbackRate.value = rand(.96, 1.04);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + Math.max(.04, len - .12)); g.gain.linearRampToValueAtTime(0, t + len); p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, from, len); return true;
  }
}
// The end of a recording is blended into its beginning, so the loop has no seam and no gap.
export function seamless(c, b, seconds = 2) {
  const rate = b.sampleRate, fade = Math.min(Math.floor(seconds * rate), Math.floor(b.length / 4)), n = b.length - fade, out = c.createBuffer(b.numberOfChannels, n, rate);
  for (let ch = 0; ch < b.numberOfChannels; ch++) { const x = b.getChannelData(ch), y = out.getChannelData(ch); y.set(x.subarray(0, n)); for (let i = 0; i < fade; i++) { const u = i / fade; y[i] = x[i] * Math.sqrt(u) + x[n + i] * Math.sqrt(1 - u); } }
  return out;
}
