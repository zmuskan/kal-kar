// Words that mean the joke must stop. This runs before any AI sees the text;
// the AI is also told to drop the act, so this list is a floor, not the only check.
const CARE = /suicid|kill(ing)? (myself|me)|end (my life|it all)|want(ed)? to die|wanna die|wish i was dead|better off dead|self.?harm|hurt(ing)? myself|cut(ting)? myself|no reason to live|can'?t go on|khud ?kushi|aatma ?hatya|(mar ?(jaana?|jau+n?g?[aiy]*)|marna) (chaht|hai|hoon|hu)|jeena nahi|jeene ka mann? nahi|panic attack|(being|getting) abused|hits me|beats me|आत्महत्या|ख़?ुदकुशी|मरना चाह|मर जाना|जीना नहीं/i;
const HEALTH = /medicine|medication|\bmeds\b|insulin|inhaler|tablets?\b|doctor|hospital|clinic|therap(y|ist)|counsel+or|ambulance|chest pain|bleeding|\bfever\b|bukhaa?r|vomit|period (pain|cramps)|migraine|passed away|(he|she|father|mother|dad|mom|mum|nani|nana|dadi|dada|uncle|friend|dog|cat) (just |has )?died\b|funeral|dawai|dawaa|दवा|डॉक्टर|अस्पताल|बुख़?ार/i;

export function safety(text) {
  const t = String(text || '').replace(/[’‘]/g, "'");
  return CARE.test(t) ? 'care' : HEALTH.test(t) ? 'serious' : 'aunty';
}

const KINDS = [

  ['tired', /tired|sleep|exhaust|thak|neend|nind|so(na|ne)\b|energy|थक|नींद/i],
  ['phone', /phone|insta|reel|youtube|netflix|scroll|game|series|movie|whatsapp|फ़?ोन/i],
  ['food', /hungry|food|lunch|dinner|eat|bhook|khaan?a|biryani|chai|भूख|खाना/i],
  ['busy', /busy|no time|time nahi|guests?|meeting|office|college|assignment|मेहमान|बिज़ी/i],
  ['scared', /hard|difficult|scared|afraid|don'?t know how|confus|mushkil|tough|fail|darr?|मुश्किल|डर/i],
  ['mood', /mood|bored|boring|lazy|feel like|mann? nahi|motivat|मूड|मन नहीं/i],
  ['later', /later|tomorrow|kal\b|monday|baad|new year|next week|abhi nahi|कल|बाद/i],
];
export const KIND_NAMES = ['tired', 'phone', 'food', 'busy', 'scared', 'mood', 'later', 'other'];
export const excuseKind = text => (KINDS.find(([, re]) => re.test(text || '')) || ['other'])[0];
