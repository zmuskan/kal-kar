// Plays Zoya's real voice, and measures how loud it is so that her mouth can follow. Records yours.
import { Problem } from './api.js';
let ctx, now;
export function hush() { now?.stop(); now = null; }
export async function play(url, volume, onLoud) {
  hush(); ctx ??= new AudioContext(); await ctx.resume(); const r = await fetch(url); if (!r.ok) throw new Problem((await r.json().catch(() => ({}))).error); const buffer = await ctx.decodeAudioData(await r.arrayBuffer());
  const src = ctx.createBufferSource(), an = ctx.createAnalyser(), g = ctx.createGain(); g.gain.value = volume; an.fftSize = 512; src.buffer = buffer; src.connect(an).connect(g).connect(ctx.destination); const data = new Float32Array(512); let on = true;
  const loop = () => { if (!on) return; an.getFloatTimeDomainData(data); let s = 0; for (const v of data) s += v * v; onLoud(Math.min(1, Math.sqrt(s / 512) * 5)); requestAnimationFrame(loop); };
  return new Promise(done => { const end = () => { if (!on) return; on = false; onLoud(0); done(); }; src.onended = end; now = { stop() { try { src.stop(); } catch { /* already over */ } end(); } }; src.start(); loop(); });
}
let recorder;
export async function record(onState) {
  if (recorder) { recorder.stop(); return null; } if (!navigator.mediaDevices || !globalThis.MediaRecorder) throw new Error('This browser can\u2019t record. Type instead.'); hush();
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { throw new Error('Allow the microphone, or type instead.'); }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)), parts = []; recorder = new MediaRecorder(stream, type ? { mimeType: type } : {}); const limit = setTimeout(() => recorder?.stop(), 25_000);
  return new Promise(done => { recorder.ondataavailable = e => parts.push(e.data); recorder.onstop = () => { clearTimeout(limit); stream.getTracks().forEach(t => t.stop()); const b = new Blob(parts, { type: recorder.mimeType }); recorder = null; onState(false); done(b); }; recorder.start(); onState(true); });
}
