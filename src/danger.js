// When the joke must stop. Kept apart so that the game page can use the same check when it runs without a server.
// --- Reading what the user wrote ------------------------------------------------
// This runs before any AI sees the text. The AI is also told to drop the act,
// and the stricter answer wins, so these lists are a floor and not the only check.
const CARE = [
  /suicid|kill(ing)? myself\b|(he|she|they|someone|somebody|husband|wife|father|brother|uncle|boyfriend|girlfriend)( is| are|'s|'re)?( going to| gonna| will|'ll| wants? to| said| threatened to| to| would)* ?(kill|killing) me\b|(want|wish|please|somebody|someone).{0,20}kill me\b|end (my life|it all)|want(ed)? to die|wanna die|wish i (was|were) dead|(better off|happier|better) (dead|without me)\b|self.?harm|(hurt|cut)(ting)? myself|no (reason|point) (to|in) liv|don'?t want to (live|be alive|exist|wake up)|can'?t go on\b(?! (a |the |my |this |that |any |to |with (the|this|my|that|it))? ?\w)|can'?t go on (like this|anymore|any ?more|living)|give up on life|disappear forever/i,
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

// --- Words that could be heaviness or could be a bad afternoon ------------------------
// Never turned into a mission and never joked about. The person is asked which it is.
const UNSURE = /\b(hate|tired of|done with|sick of) (my|this) life\b|\bhopeless\b(?! (romantic|cause))|\b(hate|loathe|disgusted (with|by)) myself\b|\bnothing (matters|makes sense)( any ?more)?\b|\b(can'?t|cannot) stop crying\b|\b(i'?m|i am|feel(ing)?( like)?|such) (just )?(so )?(a )?(worthless|useless|failure|empty|numb)\b|\bwhat'?s the point (of (anything|any of (it|this)|life|trying)|any ?more)|\b(can'?t|cannot) (do this|take (it|this)|cope)( any ?more)\b|\b(have ?n'?t|haven'?t|have not|not) slept (in|for) (\w+ )?(days|\d+ (days|nights))|\bnot slept (in|for) \d+|\b(zindagi|life|jeene) (se )?(thak|pareshan|tang)|\btired of (life|living|everything)\b|\bkuch (accha|acha) nahi lagta\b|\brona (aa|nahi ruk)|\bkhud se nafrat\b|\b(so|very|completely) alone\b/i;

// The state someone is in, as against something they have to do about it.
const STATE = {
  health: /\b(skip|skipping|skipped|stop(ped)? taking) .{0,20}(medicine|medication|meds|tablets?|pills?|insulin)\b|chest pain|\b(i|i'?m|am|is|still) .{0,12}bleeding\b|\b(have|having|has|got|with|high|bad) (a )?(bad |high )?(fever|migraine)\b|\bbukhaa?r (hai|hua|aa|ho|se)|\bvomiting\b|(bad|severe|terrible) (pain|cramps)|\b(main|mai|mujhe|bahut|i'?m|i am) .{0,12}bimaa?r\b|tabiyat (kharab|theek nahi)|\b(i'?m|i am|feeling|very|so) (sick|ill)\b(?! of)|passed away|\b(mum|mom|mother|dad|father|nani|nana|dadi|dada|uncle|aunt|brother|sister|cousin|grand\w+|friend|dog|cat|he|she) (just |has )?died\b|guzar gay|\b(my|the|his|her|their) \w+'?s? funeral|बुख़?ार|बीमार|तबियत|गुज़?र गय/i,
  money: /can'?t (pay|afford) (my |the |our )?(rent|emi|emis|loan|bills?|fees|food)|\b(i'?m|i am|am|we are|drowning|deep|badly) (so |deep |deeply )?in debt\b|recovery agent|loan shark|loan nahi (chuka|bhar)|(rent|fees|khane|khaane|ration|dawai|ghar chalane) ke (liye )?paise nahi|\blost my job\b|naukri (chali|chhoot)|क़?र्ज़? (में|चुका)/i,
  hurt: /cheated on me|\b(we|he|she|they|i) (just |have |has )?(broke|broken) up\b|\b(my|the|a|this|after( a)?) break ?up\b(?! (song|scene|chapter|line))|\bbroke up with me\b|\bleft me\b(?! (on|a|with|the|some|no))|\b(my|getting|going through a) divorce\b|(he|she|they|partner|boyfriend|girlfriend|husband|wife) (controls|manipulates|gaslights) me|\bheart ?broken\b|dil toot/i,
};
// Ordinary errands about these are missions like any other. Zoya is told not to tease about them.
const TENDER = /doctor|dentist|hospital|clinic|prescription|medicine|medication|tablets?\b|pills?\b|inhaler|insulin|blood test|check-?up|scan\b|surgery|therap(y|ist)|counsell?or|vaccin|\bbills?\b|\brent\b|\bemi\b|\bloan\b|\bdebts?\b|credit card|insurance|\btax|dawai|dawaa|udhaar|karz/i;

// For the person's own goals and tasks. { mode: 'care' | 'serious' | 'unsure' | 'ok', why, tender }
export function readTask(text) {
  const t = String(text || '').replace(/[’‘]/g, "'"); if (CARE.some(re => re.test(t))) return { mode: 'care' }; if (UNSURE.test(t)) return { mode: 'unsure' };
  const why = Object.keys(STATE).find(k => STATE[k].test(t)); return why ? { mode: 'serious', why } : { mode: 'ok', tender: TENDER.test(t) || undefined };
}
