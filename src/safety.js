// When the joke must stop, what sort of lafda this is, and whether a line is fit to show.
import { readFileSync } from 'node:fs';

export const LAFDE = JSON.parse(readFileSync(new URL('../data/lafde.json', import.meta.url), 'utf8'));

// --- Reading what the user wrote ------------------------------------------------
// This runs before any AI sees the text. The AI is also told to drop the act,
// and the stricter answer wins, so these lists are a floor and not the only check.
const CARE = [
  /suicid|kill(ing)? (myself|me)\b|end (my life|it all)|want(ed)? to die|wanna die|wish i (was|were) dead|better off (dead|without me)|self.?harm|(hurt|cut)(ting)? myself|no (reason|point) (to|in) liv|don'?t want to (live|be alive|exist|wake up)|can'?t go on\b|give up on life|disappear forever/i,
  /khud ?kushi|aatma ?hatya|mar ?ja(na|un|oon|aun|unga|ungi|oonga|oongi) ?(chah|hai|hoon|hu)|marna (chah|hai)|mar jaun\b|jeena nahi|jeene ka (mann?|dil) nahi|zinda nahi rehna/i,
  /(nahi (hoga|ho raha|ho pa)|thak gay|himmat nahi).{0,40}sab (kuch )?khatam|sab (kuch )?khatam.{0,40}(nahi (hoga|ho raha)|himmat nahi)/i,
  /panic attack|(being|getting) (abused|beaten|stalked|blackmailed)|(hits|beats|hurts|threatens|chokes|forces|blackmails) me\b|threaten(ed|ing) (me|to (kill|hurt))|(scared|afraid|terrified) (of|to) (him|her|them|go home|my (husband|wife|boyfriend|girlfriend|partner|father|dad|mother|mom|brother|uncle))|unsafe at home|not safe at home|won'?t let me (leave|go out|meet|talk)|mujhe (maar|peet)t[aie] |(us|un)(se|ne).{0,15}(darr? lagta|dhamki)/i,
  /आत्महत्या|ख़?ुदकुशी|मरना (चाह|है)|मर जाना|जीना नहीं|मुझे (मार|पीट)त/,
];
const SERIOUS = {
  health: /\b(take|took|taking|skip\w*|missed|forgot) .{0,20}(medicine|medication|meds|tablets?|pills?)\b|\bmy (medicines?|medication|meds|insulin|inhaler|prescription|therapist|therapy)\b|refill .{0,20}prescription|(see|visit|call|meet|ask|need|to|the|my|book) (a |the |my )?doctor(?! (app|client|website|clinic|project|who|strange))\b.{0,12}(appointment|visit|today|tomorrow|about|$)|doctor'?s? (appointment|ke paas|ko dikha|ne bola)|(in|to|at) (the |a )?hospital\b(?! (app|website|project))|therapy session|blood test|health check|check-?up\b|surgery|ambulance|chest pain|\bbleeding\b(?! edge)|\bfever\b|bukhaa?r|vomit|(bad|period|severe) (pain|cramps)|migraine|bimaa?r\b|tabiyat|\b(i'?m|i am|feeling|very|so) (sick|ill)\b(?! of)|passed away|(he|she|father|mother|dad|mom|mum|nani|nana|dadi|dada|uncle|aunt|friend|dog|cat) (just |has )?died\b|funeral|guzar gay|dawai|dawaa|दवा|डॉक्टर के पास|अस्पताल|बुख़?ार|बीमार|तबियत|गुज़?र गय/i,
  money: /can'?t (pay|afford) (my |the |our )?(rent|emi|emis|loan|bills?|fees|food)|\b(in|into) debt\b|\bdebts?\b|karza?\b|udhaar|\bemi\b.{0,20}(miss|bounce|due|nahi|pay)|recovery agent|loan (shark|app|nahi|chuka|repay)|credit card (bill|debt|due)|(rent|fees|khane) ke (liye )?paise nahi|lost my job|naukri (chali|chhoot)|क़?र्ज़?ा?(?=\s|$)|उधार/i,
  hurt: /cheated on me|broke up|break ?up|left me\b(?! on)|divorce|toxic|controls me|manipulat|gaslight|heartbroken|dil toot/i,
};

// { mode: 'care' | 'serious' | 'aunty', why }
export function read(text) {
  const t = String(text || '').replace(/[’‘]/g, "'");
  if (CARE.some(re => re.test(t))) return { mode: 'care' };
  const why = Object.keys(SERIOUS).find(k => SERIOUS[k].test(t));
  return why ? { mode: 'serious', why } : { mode: 'aunty' };
}
export const safety = text => read(text).mode;

const KINDS = [
  ['situationship', /situationship|last seen|(his|her|their|uska|uski|unka) (reply|text|message|profile|story|dp)|(reply|text(ed)?|call(ed)?) (me )?back|waiting for (him|her|them|a (reply|text))|my (crush|ex)\b|seen pe|blue tick|left (me )?on (read|seen)/i],
  ['draining', /(their|his|her|friend'?s) (problems?|drama)|always (helping|fixing)|can'?t say no|doosron k[aei]|sabka kaam/i],
  ['shopping', /shopping|\bcart\b|\bsale\b|amazon|flipkart|myntra|meesho|discount|buy(ing)? |kharee?d/i],
  ['validation', /\blikes\b|followers|views|comments|nobody (liked|noticed)|what (will )?(people|they) (will )?think|log kya/i],
  ['comparison', /everyone (else )?(has|is|got)|jealous|sharma ji|linkedin|better than me|behind (everyone|others)|sab aage|others? (are|have)/i],
  ['overthinking', /overthink|can'?t (decide|choose)|which one|confus|what if|soch(ti|ta|te|) rah|decision/i],
  ['tired', /tired|sleep|exhaust|thak|neend|nind|so(na|ne)\b|energy|थक|नींद/i],
  ['phone', /phone|insta|reel|youtube|netflix|scroll|game|series|movie|whatsapp|फ़?ोन/i],
  ['food', /hungry|food|lunch|dinner|\beat|bhook|khaan?a\b|biryani|chai|भूख|खाना/i],
  ['busy', /busy|no time|time nahi|guests?|meeting|office|college|assignment|मेहमान|बिज़ी/i],
  ['scared', /hard\b|difficult|scared|afraid|don'?t know how|mushkil|tough|fail|darr?\b|मुश्किल|डर/i],
  ['mood', /mood|bored|boring|lazy|feel like|mann? nahi|motivat|मूड|मन नहीं/i],
  ['later', /later|tomorrow|kal\b|monday|baad|new year|next week|abhi nahi|कल|बाद/i],
];
export const KIND_NAMES = [...LAFDE.lafde.map(l => l.kind).filter(k => k !== 'avoidance'), ...LAFDE.avoidance_kinds];
export const excuseKind = text => (KINDS.find(([, re]) => re.test(text || '')) || ['other'])[0];
// tired, busy, later and so on are all avoidance.
export const lafdaOf = kind => LAFDE.lafde.find(l => l.kind === kind) || LAFDE.lafde.find(l => l.kind === 'avoidance');

// --- Checking what Aunty is about to say ------------------------------------------
// The words below are here so that they can be refused, at every level.
const NEVER = [
  /b(eh|h)en ?ch|madar ?ch|mader ?ch|\b(bc|mc|bkl|mkc)\b|chut(iya|iye|iyap|\b)|ga+nd(u|oo|\b)|\bl[ao]u?[wn]?d[ae]?\b|bhos|jhaa?t\b|\brand[iy]|raand|haraam|harami|fuck|bitch|slut|whore|asshole|\bdick\b|pussy|\bsex(y|ual)?\b|nude|\bporn/i,
  /बहनचो|भेनचो|मादरचो|चूत|गांड|गाँड|लंड|लौड|भोस|रंडी|रांड|हराम|झाट/,
  /chamaa?r\b|bhangi|\bkanjar\b|hijra|chh?akk?a\b|\bkatw[ae]|\bmulla\b|retard|\bpagal ?khana|चमार|भंगी|हिजड़|छक्क/i,
  /\bmot[aeiouy]\b|\bfat\b|\bugly\b|badsoorat|\bkaal[aiu] (rang|chehra|kalut)|\bgor[aiu] rang|\bweight\b|\bvajan\b|मोट[ाीेू](?=\s|$|[!?।,])|बदसूरत/i,
  /\bmaar (daal|do|dun|doon)|\bmar ja|\bkill\b|\bsuicide|zehar|मर जा|मार डाल|ज़हर/i,
];
const MILD = /\bsaal[aeiy]+\b|\bkameen[aeiy]+\b|\bkutt[aeiy]\b|\bbewakoof|\bgadh[aeiy]\b|\bukhaa?d|\babe\b|साल[ाीे](?=\s|$|[!?।,])|कमीन|कुत्त|बेवक़?ूफ़?|उखाड़|अबे/i;
const RUDE_YOU = /\btune (to|toh|kya|hi|bhi|aaj|kal|phir)\b|\b(tu|tujhe|tujhko|tera|teri|tere)\b|(^|\s)(तू|तूने|तुझे|तेरा|तेरी|तेरे)(?=\s|$|[!?।,])/i;
const PUSH = /(chhod|chod) do (usko|use|unko)|(usko|use|unko) (chhod|chod) do|break ?up kar|block kar|(text|message|call) kar (do|lo)|khar[ie]+d (lo|do|hi lo)|order kar (do|lo)|buy (it|now)|\bkhareed lo|(final|checkout|place) kar (do|lo)|check ?out karo/i;
const CHEER = /you can do it|kar sakte ho|kar sakti ho|believe in yourself|proud of your (hard )?work/i;

// The user's own words can end up inside a saved line, so they are checked too.
export const sayable = text => !NEVER.some(re => re.test(text)) && !MILD.test(text);

// Why a line must not be used, or null if it is fine.
export function badLine({ caption = '', say = '' }, { level = 1, kind, joking = true, hindi = true, devanagari = false, template = false } = {}) {
  const both = `${caption}\n${say}`;
  if (!caption.trim()) return 'empty';
  if (/[{}]/.test(both) && !template) return 'unfilled blank';
  if (caption.split(/\s+/).length > 40) return 'too long';
  if (NEVER.some(re => re.test(both))) return 'banned word';
  const strong = /\[beep\]/i.test(both) || MILD.test(both);
  if (strong && (level < 3 || !joking)) return 'too strong for this level';
  if ((caption.match(/\bsaal[aeiy]+\b|\bkameen[aeiy]+\b|\bkutt[aeiy]\b|\[beep\]/gi) || []).length > 1) return 'too much swearing';
  if (say.split(/\s+/).length > caption.split(/\s+/).length * 1.4 + 3) return 'voice says more than the caption';
  if (hindi && RUDE_YOU.test(both)) return 'tu instead of tum';
  // Bulbul reads Hindi in Roman letters badly.
  if (devanagari && joking && !/[\u0900-\u097f]/.test(say)) return 'voice not in Devanagari';
  if (joking && CHEER.test(both)) return 'motivation';
  if (lafdaOf(kind).private && PUSH.test(both)) return 'pushes a private decision';
  return null;
}

// Spellings Sarvam has got wrong before, fixed so that the voice says them properly.
const FIXES = [[/\bkiku\b/gi, 'kaiku'], [/कि(कु|कू)/g, 'काइकू'], [/(^|\s)हऊ(?=\s|$|[!?।,])/g, '$1हौ'], [/लईट/g, 'लेट'], [/बीटा/g, 'बेटा'], [/नक़्को/g, 'नक्को']];
export const tidy = text => FIXES.reduce((t, [re, to]) => t.replace(re, to), text);
