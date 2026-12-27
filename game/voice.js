// Zoya's real voice, a sentence at a time, and the recorder for yours.
import { Problem } from './api.js';
import { cutOff, whyNoMic, QUIET, LONGEST } from './hearing.js';

// How long each part took, for tests and for finding out what is slow. Times only, and only on this page.
export const took = { heard: 0, thought: 0, first: 0, all: 0 };

let now = null, last = null;
export const speaking = () => now?.state || 'idle';
export const canReplay = () => !!last?.length;
export function hush() { now?.stop(); }
export const forget = () => { hush(); last = null; };
export const pause = () => now?.pause();
export const resume = () => now?.resume();

const load = async (url, c) => { const r = await fetch(url); if (!r.ok) throw new Problem((await r.json().catch(() => ({}))).error); try { return await c.decodeAudioData(await r.arrayBuffer()); } catch { throw new Error('Her voice didn\u2019t load.'); } };
// How loud each fortieth of a second is, for her mouth.
const loudness = buffer => { const d = buffer.getChannelData(0), hop = buffer.sampleRate / 25 | 0; return Float32Array.from({ length: d.length / hop | 0 }, (_, i) => { let s = 0; for (let k = i * hop; k < (i + 1) * hop; k += 4) s += d[k] * d[k]; return Math.min(1, Math.sqrt(s * 4 / hop) * 5); }); };

// Plays one address or several, in order. Whatever was playing stops first, so two lines never overlap.
// The next sentence is fetched while this one plays, and a line that is cut off never pays for the rest.
export async function play(urls, sound, onLoud, onState = () => {}) { return start([].concat(urls).map(url => ({ url })), sound, onLoud, onState); }
// The same line again, from memory: it costs nothing.
export async function replay(sound, onLoud, onState = () => {}) { if (last) return start(last, sound, onLoud, onState); }

async function start(parts, sound, onLoud, onState) {
  hush(); sound.open(); const c = sound.ctx; if (!c) throw new Error('This browser can\u2019t play sound.');
  const from = performance.now(); let src = null, wake = null, on = true;
  const me = now = { state: 'loading', stop() { if (!on) return; on = false; try { src?.stop(); } catch { /* already over */ } if (now === me) now = null; onLoud(0); sound.speaking(false); me.state = 'idle'; onState('idle'); wake?.(); },
    pause() { if (me.state !== 'playing') return; me.state = 'paused'; onLoud(0); sound.speaking(false); onState('paused'); try { src?.stop(); } catch { /* between sentences */ } },
    resume() { if (me.state !== 'paused') return; me.state = 'playing'; sound.speaking(true); onState('playing'); wake?.(); } };
  onState('loading'); last = parts;
  const get = p => p && (p.buffer ? null : p.coming ??= load(p.url, c).then(b => { p.buffer = b; p.loud = loudness(b); }).finally(() => { p.coming = null; }));
  try {
    for (const [i, p] of parts.entries()) {
      await get(p); if (!on) return; get(parts[i + 1])?.catch(() => {}); // it is asked for again if this fails
      let at = 0;
      while (on && at < p.buffer.duration - .02) {
        if (me.state === 'paused') { await new Promise(r => { wake = r; }); wake = null; continue; }
        if (me.state === 'loading') { me.state = 'playing'; took.first = Math.round(performance.now() - from); sound.speaking(true); onState('playing'); }
        at = await one(p, at);
      }
      if (!on) return;
    }
    took.all = Math.round(performance.now() - from);
  } finally { me.stop(); }
  // One stretch of a sentence, from `at` until it ends, is paused or is cut off. Gives back how far it got.
  function one(p, at) {
    return new Promise(done => {
      src = c.createBufferSource(); src.buffer = p.buffer; src.connect(sound.bus.voice); const began = sound.now(), tooLong = performance.now() + (p.buffer.duration - at) * 1000 + 4000; src.start(began, at);
      const loop = () => { const t = at + sound.now() - began; if (!on || me.state === 'paused') return done(t); if (t >= p.buffer.duration || (!sound.clock && c.state === 'running' && performance.now() > tooLong)) return done(p.buffer.duration); onLoud(p.loud[t * 25 | 0] || 0); (document.hidden ? f => setTimeout(f, 100) : requestAnimationFrame)(loop); }; loop();
    });
  }
}

// Recording starts only from a press, and stops by itself at 25 seconds, when the page is hidden, or when the box is closed.
// Gives back { stop, cancel, done }. `done` is the recording, or null if it was cancelled.
export async function record(sound, { onLevel }) {
  hush(); const missing = whyNoMic({ secure: globalThis.isSecureContext, devices: navigator.mediaDevices, recorder: globalThis.MediaRecorder }); if (missing) throw new Error(missing);
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch (e) { throw new Error(whyNoMic({ error: e.name })); }
  sound.open(); const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)), parts = [], c = sound.ctx, free = () => { for (const t of stream.getTracks()) t.stop(); };
  let recorder; try { recorder = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 32_000 }); recorder.start(250); } catch { free(); throw new Error('This browser can\u2019t record. Type instead.'); }
  const from = performance.now(), ear = c?.createAnalyser(), mic = c?.createMediaStreamSource(stream), data = new Float32Array(1024); if (ear) { ear.fftSize = 1024; mic.connect(ear); } sound.speaking(true); // the city steps back while you talk
  let peak = 0, thrown = false, over = false;
  const listen = setInterval(() => { let level = 0; if (ear) { ear.getFloatTimeDomainData(data); for (const v of data) level += v * v; level = Math.sqrt(level / data.length); peak = Math.max(peak, level); } const t = (performance.now() - from) / 1000; onLevel(Math.min(1, level * 9), t); if (t >= LONGEST) stop(); }, 70);
  const stop = () => { if (recorder.state !== 'inactive') recorder.stop(); }, cancel = () => { thrown = true; stop(); }, away = () => document.hidden && cancel(); document.addEventListener('visibilitychange', away); stream.getAudioTracks()[0].addEventListener('ended', stop);
  recorder.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise((ok, no) => {
    const end = f => { if (over) return; over = true; clearInterval(listen); document.removeEventListener('visibilitychange', away); mic?.disconnect(); free(); sound.speaking(false); f(); };
    recorder.onerror = () => end(() => no(new Error('The recording stopped by itself. Try again, or type instead.')));
    recorder.onstop = () => end(() => { if (thrown) return ok(null); const t = (performance.now() - from) / 1000, why = cutOff({ seconds: t, peak: ear && c.state === 'running' ? peak : QUIET }); if (why) return no(new Error(why)); ok(new Blob(parts, { type: recorder.mimeType || type || 'audio/webm' })); });
  });
  return { stop, cancel, done };
}
