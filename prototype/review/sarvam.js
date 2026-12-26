// Stands in for src/sarvam.js in the review copy. It never calls Sarvam. It can replay three
// replies that Sarvam really wrote on 25 December 2026 for muskan's demo video, with Shalini's
// recording of each. Anything else gets the app's saved lines, as when Sarvam is offline.
export class Fail extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
export const live = true, voiceOn = true;
export const LANGUAGES = { hinglish: { name: 'Hindi Aunty', offered: true }, dakhni: { name: 'Hindi + Dakhni Aunty', offered: true }, english: { name: 'Indian English' } };
export const DELIVERY = {}, useLedger = () => {}, listen = async () => { throw new Fail(503, 'no_key'); };
export const CLIPS = {
  first: 'Mood nahi hai? Aise hi chheh mahine mein AI engineer ban jayega? Chal, bas pehle 2 minute dekh le.',
  repeat: 'Mood! 1974 mein jab maine pehli baar gas chulha jalaya tha tab mera mood kahan tha, par kaam toh karna pada na. Aaj phir wahi naatak. Chal, bas do minute dekh le, uthna mat.',
  postponed: 'Chheh mahine mein AI engineer? Beta, yeh koi pakode ka kaam thodi hai jo kal kar loge, abhi pehla video chala ke dekh le.',
};
// The words for the voice, which the app's reply check wants in Devanagari.
const SAY = {
  first: 'Mood नहीं है? ऐसे ही छह महीने में AI engineer बन जाएगा? चल, बस पहले 2 minute देख ले।',
  repeat: 'Mood! 1974 में जब मैंने पहली बार gas चूल्हा जलाया था तब मेरा mood कहाँ था, पर काम तो करना पड़ा ना। आज फिर वही नाटक। चल, बस दो minute देख ले, उठना मत।',
  postponed: 'छह महीने में AI engineer? बेटा, ये कोई पकोड़े का काम थोड़ी है जो कल कर लोगे, अभी पहला video चला के देख ले।',
};
export const SAMPLE = { first: 'Aaj mood nahi hai, kal pakka', repeat: 'Mood hi nahi ban raha yaar' };
const used = new Set();
export async function think(ip, messages, properties, valid) {
  const data = JSON.parse(messages.at(-1).content), says = Object.values(SAMPLE);
  if (properties.kind?.enum?.includes('ordinary')) { if (says.includes(data.message)) return { kind: 'ordinary' }; throw new Fail(503, 'no_key'); }
  const which = data.excuse === SAMPLE.first && !data.last_time ? 'first' : data.excuse === SAMPLE.repeat && data.last_time ? 'repeat' : !data.excuse && data.times_postponed !== undefined && /tomorrow\. Give/.test(messages[0].content) ? 'postponed' : null;
  if (!which || used.has(which)) throw new Fail(503, 'no_key');
  const reply = { mode: 'aunty', kind: data.kind, lines: [{ caption: CLIPS[which], say: SAY[which] }] };
  for (let i = 0; i < 2; i++) if (valid(reply)) { used.add(which); return reply; } // the app's own reply check still decides
  throw new Fail(502, 'bad_reply');
}
export const speak = async () => { throw new Fail(503, 'voice_off'); };
export const forget = () => used.clear();
