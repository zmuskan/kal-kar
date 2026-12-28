// The three Sarvam calls, and the limit on what they may cost.
import { voiceFor } from './access.js';
const env = process.env;
const KEY = env.SARVAM_API_KEY || '';
const API = env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
const DAILY = Number(env.DAILY_RUPEES || 100);
const PER_VISITOR = Number(env.VISITOR_RUPEES || 10);
export const live = !!KEY;

export class Fail extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

// muskan chose Shalini, but live voice stays off until they approve it. With VOICE unset,
// nothing here can spend a credit on speech. See docs/first-prototype/VOICE.md before turning it on.
export const voiceOn = !!KEY && voiceFor(env); // off in the browser; see access.js
const MAIN = { model: env.TTS_MODEL || 'bulbul:v4-flash', speaker: env.TTS_SPEAKER || 'shalini_hi_companion', pitch: -0.15 }; // the pitch of the sample muskan chose
const WIDE = { model: 'bulbul:v3', speaker: env.TTS_SPEAKER_WIDE || 'simran' };
// How she speaks at each level: 75 but sharp, never slow or frail. Not yet heard by anyone.
export const DELIVERY = {
  calm: { pace: 0.95, temperature: 0.4 },
  1: { pace: 0.92, temperature: 0.6 },
  2: { pace: 1, temperature: 0.8 },
  3: { pace: 1.08, temperature: 0.95 },
  // Zoya starts from Sarvam's own defaults, and is slower and steadier when things are serious.
  zoya: { pace: 1, temperature: 0.6, speech_sample_rate: 24000 },
  zoya_soft: { pace: 0.93, temperature: 0.4, speech_sample_rate: 24000 },
};
// Zoya's preset voices, from Sarvam's list of companions. Ishita and Simran only come as a mixed Hindi and English
// voice, so they use it for both. Sarvam lists none of them as having a regional accent, so the game doesn't either.
export const ZOYAS = { shalini: ['shalini_en_companion', 'shalini_enhi_companion'], sanchita: ['sanchita_en_companion', 'sanchita_enhi_companion'], ishita: ['ishita_enhi_companion', 'ishita_enhi_companion'], simran: ['simran_enhi_companion', 'simran_enhi_companion'] };
function zoyas() {
  const one = (name, code, speaker) => ({ name, code, model: MAIN.model, speaker, pitch: 0 });
  return Object.fromEntries(Object.entries(ZOYAS).flatMap(([who, [en, hi]]) => [[`zoya_en_${who}`, one('Zoya, English', 'en-IN', en)], [`zoya_hi_${who}`, one('Zoya, Hinglish', 'hi-IN', hi)]]));
}
// The two modes with offered: true are the ones people can pick. The others are kept for
// later: nobody who speaks them has checked her in them.
export const LANGUAGES = {
  hinglish: { name: 'Hindi Aunty', offered: true, code: 'hi-IN', ...MAIN },
  dakhni: { name: 'Hindi + Dakhni Aunty', offered: true, code: 'hi-IN', ...MAIN },
  english: { name: 'Indian English', code: 'en-IN', ...MAIN },
  ...zoyas(),
  telugu: { name: 'Telugu', code: 'te-IN', ...WIDE },
  kannada: { name: 'Kannada', code: 'kn-IN', ...WIDE },
  tamil: { name: 'Tamil', code: 'ta-IN', ...WIDE },
  malayalam: { name: 'Malayalam', code: 'ml-IN', ...WIDE },
  marathi: { name: 'Marathi', code: 'mr-IN', ...WIDE },
  bengali: { name: 'Bengali', code: 'bn-IN', ...WIDE },
  gujarati: { name: 'Gujarati', code: 'gu-IN', ...WIDE },
  punjabi: { name: 'Punjabi', code: 'pa-IN', ...WIDE },
};

// Estimated rupees, a little above list price. The day's total goes through
// store.spend, so it survives a restart. Each visitor's share is kept in memory.
let ledger = async () => true, day = '', visitors = new Map();
export const useLedger = fn => { ledger = fn; };
async function spend(ip, rupees) {
  const now = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  if (now !== day) { day = now; visitors = new Map(); }
  const mine = (visitors.get(ip) || 0) + rupees;
  if (mine > PER_VISITOR) throw new Fail(429, 'visitor_limit');
  if (!await ledger(now, rupees, DAILY)) throw new Fail(429, 'daily_limit');
  visitors.set(ip, (visitors.get(ip) || 0) + rupees);
}

// How long each service takes and how often it fails. Counts and times only, never words, and only since the last restart.
const seen = {};
const note = (route, ms, ok, again) => { const k = { '/speech-to-text': 'hearing', '/text-to-speech': 'speaking' }[route] || 'thinking', n = seen[k] ??= { calls: 0, failed: 0, retried: 0, times: [] }; n.calls++; if (!ok) n.failed++; if (again) n.retried++; if (ok) { n.times.push(ms); if (n.times.length > 200) n.times.shift(); } };
export const timings = () => Object.fromEntries(Object.entries(seen).map(([k, { times, ...n }]) => { const t = [...times].sort((a, b) => a - b), at = q => t[Math.min(t.length - 1, Math.floor(t.length * q))] ?? null; return [k, { ...n, middle_ms: at(.5), slow_ms: at(.95) }]; }));

// One more try after a dropped line or a busy moment at Sarvam's end, and never more than one.
async function call(route, options) {
  if (!KEY) throw new Fail(503, 'no_key');
  for (let attempt = 0; ; attempt++) {
    const from = Date.now(); let res, code = '';
    try {
      res = await fetch(API + route, {
        ...options, method: 'POST',
        headers: { ...options.headers, 'api-subscription-key': KEY },
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) { const out = await res.json(); note(route, Date.now() - from, true, attempt); return out; }
      // Only the kind of error is logged. Sarvam's message can repeat what the person said.
      code = String((await res.json().catch(() => ({})))?.error?.code || '').replace(/[^\w.-]/g, '').slice(0, 60);
    } catch (e) { code = e.name; }
    note(route, Date.now() - from, false, attempt); console.error('sarvam', route, res?.status || 'no answer', code);
    if (res?.status === 402) throw new Fail(503, 'no_credit');
    if (attempt || code === 'TimeoutError' || (res && res.status !== 429 && res.status < 500)) throw new Fail(502, res ? 'sarvam_error' : 'sarvam_unreachable');
    await new Promise(r => setTimeout(r, 400));
  }
}
const post = (route, body) =>
  call(route, { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// Now and then a reply stops before its last brackets and trails off in blank space. What was said is still whole.
export function parse(text) {
  const from = text.slice(text.indexOf('{')).trimEnd().replace(/,$/, '');
  for (const end of ['', '}', '}}']) { try { return JSON.parse(from + end); } catch { /* try the next ending */ } }
  return JSON.parse(from.slice(0, from.lastIndexOf('}') + 1));
}

// schema: the fields the reply must have, as JSON Schema properties. Sarvam holds the model to it.
// small: a short, steady answer, for sorting a message and not for writing a line.
export async function think(ip, messages, properties, valid, small = false) {
  if (!KEY) throw new Fail(503, 'no_key');
  for (let attempt = 0; attempt < 2; attempt++) {
    await spend(ip, small ? 0.02 : 0.06);
    const out = await post('/v2/chat/completions', {
      model: env.CHAT_MODEL || 'sarvam-105b',
      messages,
      reasoning_effort: 'none',
      temperature: small ? 0.01 : 0.8,
      max_tokens: small ? 60 : 700,
      response_format: { type: 'json_schema', json_schema: { name: 'aunty', schema: {
        type: 'object', properties, required: Object.keys(properties).filter(k => k !== 'used'), additionalProperties: false,
      } } },
    });
    const text = out.choices?.[0]?.message?.content || '';
    try {
      const json = parse(text);
      if (valid(json)) return json;
    } catch { /* ask once more */ }
    console.error('sarvam: unusable reply'); if (env.SHOW_REPLIES) console.error(text);
  }
  throw new Fail(502, 'bad_reply');
}

export async function speak(ip, text, language, level = 1) {
  const v = LANGUAGES[language];
  if (!voiceOn) throw new Fail(503, KEY ? 'voice_off' : 'no_key');
  await spend(ip, text.length * 0.0036);
  const out = await post('/text-to-speech', {
    text, language_code: v.code, model: v.model, speaker: v.speaker, pitch: v.pitch,
    ...(DELIVERY[level] || DELIVERY[1]), enable_preprocessing: true, output_audio_codec: 'mp3',
  });
  if (!out.audios?.[0]) throw new Fail(502, 'no_audio');
  return Buffer.from(out.audios[0], 'base64');
}

// Names and everyday words that Saaras should expect here.
const KEYTERMS = ['Zoya', 'Kal Kar', 'assignment', 'deadline', 'reels', 'Instagram', 'procrastinate', 'overwhelmed', 'perfectionist', 'internship', 'resume', 'LinkedIn', 'viva', 'lab report', 'mock test', 'syllabus', 'focus'];

export async function listen(ip, audio, type) {
  if (audio.length < 1000) throw new Fail(400, 'no_audio');
  if (!KEY) throw new Fail(503, 'no_key');
  // The page records at 32 kbit a second. Counting it as 24 errs on the dear side, and no clip is longer than 30 seconds.
  await spend(ip, Math.max(0.02, Math.min(30, audio.length / 3000) * 0.0085));
  const ext = ['mp4', 'ogg', 'wav', 'mpeg'].find(x => type.includes(x))?.replace('mpeg', 'mp3') || 'webm';
  const form = new FormData();
  form.append('file', new Blob([audio], { type: type.split(';')[0] }), `voice.${ext}`);
  form.append('model', env.STT_MODEL || 'saaras:v4');
  form.append('mode', 'translit');
  form.append('language_code', 'unknown');
  form.append('keyterms', JSON.stringify(KEYTERMS));
  const out = await call('/speech-to-text', { body: form });
  return String(out.transcript || '').trim();
}
