// The three Sarvam calls, and the limit on what they may cost.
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
export const voiceOn = !!KEY && env.VOICE === 'on';
const MAIN = { model: env.TTS_MODEL || 'bulbul:v4-flash', speaker: env.TTS_SPEAKER || 'shalini_hi_companion', pitch: -0.15 }; // the pitch of the sample muskan chose
const WIDE = { model: 'bulbul:v3', speaker: env.TTS_SPEAKER_WIDE || 'simran' };
// How she speaks at each level: 75 but sharp, never slow or frail. Not yet heard by anyone.
export const DELIVERY = {
  calm: { pace: 0.95, temperature: 0.4 },
  1: { pace: 0.92, temperature: 0.6 },
  2: { pace: 1, temperature: 0.8 },
  3: { pace: 1.08, temperature: 0.95 },
};
// The two modes with offered: true are the ones people can pick. The others are kept for
// later: nobody who speaks them has checked her in them.
export const LANGUAGES = {
  hinglish: { name: 'Hindi Aunty', offered: true, code: 'hi-IN', ...MAIN },
  dakhni: { name: 'Hindi + Dakhni Aunty', offered: true, code: 'hi-IN', ...MAIN },
  english: { name: 'Indian English', code: 'en-IN', ...MAIN },
  zoya_en: { name: 'Zoya, English', code: 'en-IN', model: MAIN.model, speaker: env.ZOYA_SPEAKER_EN || 'shalini_en_companion', pitch: 0 },
  zoya_hi: { name: 'Zoya, Hinglish', code: 'hi-IN', model: MAIN.model, speaker: env.ZOYA_SPEAKER_HI || 'shalini_enhi_companion', pitch: 0 },
  zoya_en_sanchita: { name: 'Zoya, English', code: 'en-IN', model: MAIN.model, speaker: 'sanchita_en_companion', pitch: 0 },
  zoya_hi_sanchita: { name: 'Zoya, Hinglish', code: 'hi-IN', model: MAIN.model, speaker: 'sanchita_enhi_companion', pitch: 0 },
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

async function call(route, options) {
  if (!KEY) throw new Fail(503, 'no_key');
  let res;
  try {
    res = await fetch(API + route, {
      ...options, method: 'POST',
      headers: { ...options.headers, 'api-subscription-key': KEY },
      signal: AbortSignal.timeout(20_000),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.error('sarvam', route, e.name);
    throw new Fail(502, 'sarvam_unreachable');
  }
  console.error('sarvam', route, res.status, (await res.text().catch(() => '')).slice(0, 300));
  throw new Fail(502, 'sarvam_error');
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

export async function listen(ip, audio, type) {
  if (audio.length < 1000) throw new Fail(400, 'no_audio');
  if (!KEY) throw new Fail(503, 'no_key');
  await spend(ip, 0.3);
  const ext = ['mp4', 'ogg', 'wav', 'mpeg'].find(x => type.includes(x))?.replace('mpeg', 'mp3') || 'webm';
  const form = new FormData();
  form.append('file', new Blob([audio], { type: type.split(';')[0] }), `voice.${ext}`);
  form.append('model', env.STT_MODEL || 'saaras:v4');
  form.append('mode', 'translit');
  form.append('language_code', 'unknown');
  const out = await call('/speech-to-text', { body: form });
  return String(out.transcript || '').trim();
}
