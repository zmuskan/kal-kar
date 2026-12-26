// Plays Zoya's real voice, and measures how loud it is so that her mouth can follow. Records yours.
import { Problem } from './api.js';
let now;
export function hush() { now?.stop(); now = null; }
// `sound` holds the one audio context and the voice volume. The mouth follows the loudness of the words themselves.
export async function play(url, sound, onLoud) {
  hush(); sound.open(); const c = sound.ctx; if (!c) throw new Error('This browser can\u2019t play sound.'); const r = await fetch(url); if (!r.ok) throw new Problem((await r.json().catch(() => ({}))).error); let buffer; try { buffer = await c.decodeAudioData(await r.arrayBuffer()); } catch { throw new Error('Her voice didn\u2019t load.'); }
  hush(); const src = c.createBufferSource(), d = buffer.getChannelData(0), hop = buffer.sampleRate / 25 | 0, loud = Float32Array.from({ length: d.length / hop | 0 }, (_, i) => { let s = 0; for (let k = i * hop; k < (i + 1) * hop; k += 4) s += d[k] * d[k]; return Math.min(1, Math.sqrt(s * 4 / hop) * 5); });
  src.buffer = buffer; src.connect(sound.bus.voice); sound.speaking(true); const start = sound.now(), tooLong = performance.now() + buffer.duration * 1000 + 4000; let on = true;
  return new Promise(done => { const end = () => { if (!on) return; on = false; onLoud(0); sound.speaking(false); done(); }, loop = () => { if (!on) return; const t = sound.now() - start; if (t > buffer.duration || (!sound.clock && performance.now() > tooLong)) return end(); onLoud(loud[t * 25 | 0] || 0); requestAnimationFrame(loop); }; now = { stop() { try { src.stop(); } catch { /* already over */ } end(); } }; src.start(start); loop(); });
}
let recorder;
export async function record(onState) {
  if (recorder) { recorder.stop(); return null; } if (!navigator.mediaDevices || !globalThis.MediaRecorder) throw new Error('This browser can\u2019t record. Type instead.'); hush();
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { throw new Error('Allow the microphone, or type instead.'); }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)), parts = []; recorder = new MediaRecorder(stream, type ? { mimeType: type } : {}); const limit = setTimeout(() => recorder?.stop(), 25_000);
  return new Promise(done => { recorder.ondataavailable = e => parts.push(e.data); recorder.onstop = () => { clearTimeout(limit); stream.getTracks().forEach(t => t.stop()); const b = new Blob(parts, { type: recorder.mimeType }); recorder = null; onState(false); done(b); }; recorder.start(); onState(true); });
}
