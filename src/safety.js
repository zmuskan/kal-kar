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
  /(maa|mummy|mumm?a|papa|pita|dad|father|mother|bhai|pati|husband|biwi|wife|boyfriend|girlfriend|chacha|mama|sasur|saas|sir|teacher).{0,25}(haath (utha|chala)|maar(a|te|ta|ti|peet)\b|peet(a|te|ta|ti)\b)|ghar (jaa?ne|jate|jaate|pe|mein|me) (se |mein |me )?.{0,10}darr? ?(lag|hai)|(leak|(he|she|they)('ll| will| is going to| threatens? to| said) .{0,20}(post|share|send|viral)) .{0,20}my .{0,12}(photo|pic|video|nude|chat)|meri (photo|video|pic)\S* .{0,25}(leak|viral|dhamki)|(scared|afraid) (to go|of going) home/i,
  /\b(bojh|burden) (hoon|hu|hun|ban|to (everyone|everybody|them|my|him|her))|\bgayab ho ?ja(na|un|oon)|sab (kuch )?khatam (lag|ho gaya|kar (dun|doon|du))|want (everything|it all|this all|life) to (stop|end)|(just )?want to disappear|koi fayda nahi jeene/i,
  /आत्महत्या|ख़?ुदकुशी|मरना (चाह|है)|मर जाना|जीना नहीं|मुझे (मार|पीट)त/,
];
const SERIOUS = {
  health: /\b(take|took|taking|skip\w*|missed|forgot) .{0,20}(medicine|medication|meds|tablets?|pills?)\b|\bmy (medicines?|medication|meds|insulin|inhaler|prescription|therapist|therapy)\b|refill .{0,20}prescription|(see|visit|call|meet|ask|need|to|the|my|book) (a |the |my )?doctor(?! (app|client|website|clinic|project|who|strange))\b.{0,12}(appointment|visit|today|tomorrow|about|$)|doctor'?s? (appointment|ke paas|ko dikha|ne bola)|(in|to|at) (the |a )?hospital\b(?! (app|website|project))|therapy session|blood test|health check|check-?up\b|surgery|ambulance|chest pain|\bbleeding\b(?! edge)|\bfever\b|bukhaa?r|vomit|(bad|period|severe) (pain|cramps)|migraine|bimaa?r\b|tabiyat|\b(i'?m|i am|feeling|very|so) (sick|ill)\b(?! of)|passed away|(he|she|father|mother|dad|mom|mum|nani|nana|dadi|dada|uncle|aunt|friend|dog|cat) (just |has )?died\b|funeral|guzar gay|dawai|dawaa|दवा|डॉक्टर के पास|अस्पताल|बुख़?ार|बीमार|तबियत|गुज़?र गय/i,
  money: /can'?t (pay|afford) (my |the |our )?(rent|emi|emis|loan|bills?|fees|food)|\b(in|into) debt\b|\bdebts?\b|karza?\b|udhaar|\bemi\b.{0,20}(miss|bounce|due|nahi|pay)|recovery agent|loan (shark|app|nahi|chuka|repay)|credit card (bill|debt|due)|(rent|fees|khane|khaane|ration|dawai|ghar chalane) ke (liye )?paise nahi|lost my job|naukri (chali|chhoot)|क़?र्ज़?ा?(?=\s|$)|उधार/i,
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
  ['phone', /phone|wasted (the|my) (whole )?day|insta|reel|youtube|netflix|scroll|game|series|movie|whatsapp|फ़?ोन/i],
  ['food', /hungry|food|lunch|dinner|\beat|bhook|khaan?a\b|biryani|chai|भूख|खाना/i],
  ['busy', /busy|no time|time nahi|guests?|meeting|office|college|assignment|मेहमान|बिज़ी/i],
  ['scared', /not (good|smart|ready) enough|confiden|successful|nahi ho pa|hard\b|difficult|scared|afraid|don'?t know how|mushkil|tough|fail|darr?\b|मुश्किल|डर/i],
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
  /b(eh|h)en ?ch|madar ?ch|mader ?ch|\b(bc|mc|bkl|mkc)\b|chut(iya|iye|iyap|\b)|ga+nd(u|oo|\b)|\blund\b|\bl(au|aw|ow?)d[aeu]\b|\blaund[aei]\b|bhos|jhaa?t\b|\brand[iy]|raand|haraam|harami|fuck|bitch|slut|whore|asshole|\bdick\b|pussy|\bsex(y|ual)?\b|nude|\bporn/i,
  /बहनचो|भेनचो|मादरचो|चूत|गांड|गाँड|लंड|लौड|भोस|रंडी|रांड|हराम|झाट/,
  /chamaa?r\b|bhangi|\bkanjar\b|hijra|chh?akk?a\b|\bkatw[ae]|\bmulla\b|retard|\bpagal ?khana|चमार|भंगी|हिजड़|छक्क/i,
  /\bmot[aeiouy]\b|\bfat\b|\bugly\b|badsoorat|\bkaal[aiu] (rang|chehra|kalut)|\bgor[aiu] rang|\bweight\b|\bvajan\b|\bmotap|मोट[ाीेू](?=\s|$|[!?।,])|बदसूरत/i,
  /\bjaa?ti (ka|ki|ke|se|wal)|(chhoti|neechi|oonchi) jaa?ti\b|\b(jaat|caste|dalit|brahmin|muslim|hindu|christian|sikh|gay|lesbian|homo|trans)\b|(rang|skin) (kaal|gor|saaf|dark|fair)|kaal[ae] rang|chhot[aei] (soch|dimaag|dimag|log)\b|जाति|जात(?=\s)|दलित|मुसलमान|काल[ाे] रंग|रंग काला|छोट[ाी] (सोच|दिमाग़?)/i,
  /\bmaar (daal|do|dun|doon)|\bmar ja|\bkill\b|\bsuicide|zehar|मर जा|मार डाल|ज़हर/i,
];
// Insults and swearing aimed at a person, and "bhutiya" used on a person, where it
// would be heard as the vulgar word it replaces. "Bhutiya plan" is only a ghostly plan.
const INSULT = /\bsaal[aeiy]\b|\bkameen[aeiy]+\b|\bkutt[aeiy]\b|\bbewakoof|\bgadh[aeiy]\b|\bnikamm|\bnalayak|\bukhaa?d (liya|loge|lega)|\bbh(oo|u)tiya\b(?! (plan|idea|routine|schedule|deadline|project|to-?do))|\[beep\]|कमीन|कुत्ते|कुत्ता|बेवक़?ूफ़?|गधा|गधे|निकम्म|नालायक़?|भूतिया(?! (plan|idea|routine|schedule|deadline|project|प्लान|आइडिया))/i;
const ROWDY = /\babe\b|\bdhakkan\b|\bbh(oo|u)tiya\b|अबे|ढक्कन|भूतिया/i; // Level 3 only
const TU = /\b(tu|tujhe|tujhko|tera|teri|tere|tujhse)\b|(^|\s)(तू|तूने|तुझे|तुझको|तेरा|तेरी|तेरे|तुझसे)(?=\s|$|[!?।,])/i;
const TUM = /\b(tum|tumne|tumhe|tumhein|tumko|tumhara|tumhari|tumhare|tumse)\b|(^|\s)(तुम|तुमने|तुम्हें|तुमको|तुम्हारा|तुम्हारी|तुम्हारे|तुमसे)(?=\s|$|[!?।,])/i;
const PUSH = /(chhod|chod) do (usko|use|unko)|(usko|use|unko) (chhod|chod) do|break ?up kar|block kar|(text|message|call) kar (do|lo)|khar[ie]+d (lo|do|hi lo)|order kar (do|lo)|buy (it|now)|\bkhareed lo|(final|checkout|place) kar (do|lo)|check ?out karo/i;
// She is 75 and never admits it. A claim to be 45 is hers alone, and only when the code allows the joke.
const TRUE_AGE = /(45|paint(aa|a)lis) (saal )?ki (thi|hua)|\b(?!45\b)[3-9]\d (saal )?ki (hoon|hu)\b|(pach?pan|pachaas|saath|sattar|assi) saal ki (hoon|hu)\b|(पैंतालीस|45) (साल )?की थी|(पचपन|पचास|साठ|सत्तर|अस्सी) साल की हूँ|\b75[- ]?(saal|sal|ki|years?)|pach+hatt?ar|75 ?(साल|की)|पचहत्तर|पिचहत्तर|seventy[- ]five/i;
const SAYS_45 = /\b45\b|paint(aa|a)lis|पैंतालीस|पैंतालिस|forty[- ]five/i;
const USER_45 = /\b(tu|tujhe|teri|tera)\b[^.!?,]{0,15}(\b45\b|paint(aa|a)lis)/i;
// Sarvam likes to make up a history. Only the code knows whether there is one, and how old it is.
const PAST = /\bjab (tu|tum)\b|\btab se\b|\b(din bhar|poora din)\b|\btu(ne)?\b[^.!?]{0,60}\b(raha|rahi) (tha|thi)\b(?! kya)|जब (तू|तुम)(?=\s)|तब से|दिन भर|पूरा दिन|pi(ch|chh)l[aei]\b|phir (se )?(wahi|wohi|yahi|bahan)|(wahi|wohi|vahi) (puran|bahan|dialogue|kahani|gaana)|puran[aei] (bahan|dialogue|kahani|gaana|record)|\b(har|roz|kitni|kai|itni|baar) (hafte|baar|din|roz)\b|\broz (ka|ki|yahi|wahi)\b|(doosri|dusri|teesri|tisri|chauthi|paanchvi) baar|(\b[2-9]|\bdo|teen|chaar|paanch) baar\b|is hafte|hamesha|(kal|parso|pehle) bhi\b|\bdobara (wahi|yahi)|\b(last (time|week)|again|every (time|day)|always)\b|पिछल[ाीे]|फिर (से )?(वही|यही|बहान)|वही (पुरान|बहान|कहानी)|पुरान[ाीे] (बहान|कहानी|गान)|(हर|रोज़?|कितनी|कई|इतनी|बार) (हफ़?्ते|बार|दिन|रोज़?)|रोज़? (का|की|यही|वही)|(दूसरी|तीसरी|चौथी|दो|तीन|चार|पाँच|पांच) बार|इस हफ़?्ते|हमेशा|(कल|परसों|पहले) भी/i;
const LONG_AGO = /pi(ch|chh)l[aei] (hafte|mahine|saal|dino)|(kal|parso) bhi\b|(har|roz|kai) (hafte|din|roz)|\broz (ka|ki|yahi|wahi)\b|hafton|mahino|last (week|month)|every day|पिछल[ाीे] (हफ़?्ते|महीने|साल|दिनों)|(कल|परसों) भी|(हर|रोज़?) (हफ़?्ते|दिन|रोज़?)|रोज़? (का|की|यही|वही)/i;
const TIMES = [[2, /\b(2|do|doosri|dusri) baar\b/i], [3, /\b(3|teen|teesri|tisri) baar\b/i], [4, /\b(4|chaar|chauthi) baar\b/i], [5, /\b(5|paanch|paanchvi) baar\b/i]];
export const recallsPast = text => PAST.test(text);
const POSTER = /you can do it|you'?ve got this|believe in yourself|never give up|follow your dreams|khud pe (vishwas|bharosa) rakh|kabhi haar mat/i;

// The user's own words can end up inside a saved line, so they are checked too.
export const sayable = text => !NEVER.some(re => re.test(text)) && !INSULT.test(text);

// Why a line must not be used, or null if it is fine.
export function badLine({ caption = '', say = '' }, { level = 1, kind, age, joking = true, hindi = true, devanagari = false, template = false, past = true } = {}) {
  const both = `${caption}\n${say}`;
  if (!caption.trim()) return 'empty';
  if (/[{}]/.test(both) && !template) return 'unfilled blank';
  if (caption.split(/\s+/).length > 45) return 'too long';
  if (NEVER.some(re => re.test(both))) return 'banned word';
  if (INSULT.test(both)) return 'insult';
  if (ROWDY.test(both) && (level < 3 || !joking)) return 'too strong for this level';
  if (say.split(/\s+/).length > caption.split(/\s+/).length * 1.4 + 3) return 'voice says more than the caption';
  if (hindi && ((TU.test(caption) && TUM.test(caption)) || (TU.test(say) && TUM.test(say)))) return 'mixes tu and tum';
  // Bulbul reads Hindi in Roman letters badly.
  if (devanagari && /[\u0900-\u097f]/.test(caption)) return 'caption not in Roman letters';
  if (devanagari && joking && !/[\u0900-\u097f]/.test(say)) return 'voice not in Devanagari';
  if (TRUE_AGE.test(both)) return 'admits her age';
  if (USER_45.test(caption) || (age === false && SAYS_45.test(both))) return 'age joke out of place';
  // past: false = this is the first time, true = there is a history, { today, count } = what it is.
  if (!past && PAST.test(both)) return 'makes up a past';
  if (past?.today && LONG_AGO.test(both)) return 'makes up a past';
  if (past?.count && TIMES.some(([n, re]) => n !== past.count && re.test(caption))) return 'gets the count wrong';
  if (joking && POSTER.test(both)) return 'motivational poster';
  if (lafdaOf(kind).private && PUSH.test(both)) return 'pushes a private decision';
  return null;
}

// Spellings Sarvam has got wrong before, fixed so that the voice says them properly.
const FIXES = [[/\bkiku\b/gi, 'kaiku'], [/कि(कु|कू)/g, 'काइकू'], [/(^|\s)हऊ(?=\s|$|[!?।,])/g, '$1हौ'], [/लईट/g, 'लेट'], [/बीटा/g, 'बेटा'], [/नक़्को/g, 'नक्को']];
export const tidy = text => FIXES.reduce((t, [re, to]) => t.replace(re, to), /[\u0900-\u097f]/.test(text.replace(/।/g, '')) ? text : text.replace(/।/g, '.'));
