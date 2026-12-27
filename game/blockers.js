// Why someone is stuck. The page and the server share this file, so it works when Sarvam doesn't.
// It only reads what was said. When nothing fits, nothing is assumed, and the person can pick a reason themselves.

export const BLOCKERS = {
  phone: {
    chip: { en: 'Stuck on my phone', hi: 'Phone pe atka hoon' },
    like: /\b(doom|insta\w*|reels?|tik ?tok|you ?tube|shorts|snapchat|twitter|reddit|netflix|web series|whatsapp)\b|\bscroll\w*|\bdoom ?scroll\w*|\b(on|to|my|the|mera|apna|by) (my |the )?(phone|mobile|screen)\b|\bphone (dekh|chala|pe|par|mein|addict|chhod|nahi chhoot)|\bscreen ?time\b|फ़?ोन|रील/i,
    // Doing something about, or with, a phone or an app is a task and not a trigger.
    not: /\b(repair|fix|buy|sell|recharge|charge|return|order|build|code|design|develop|pay|update|edit|make|post|upload|record|publish|script|write|plan)\w* (?:(?!\b(but|keep|and|instead|i)\b).){0,30}(phone|mobile|screen|app|reels?|insta\w*|you ?tube|shorts|twitter|reddit|clone)\b|\b(phone|mobile) (bill|recharge|call|interview|number|repair)|\bcall .{0,20} on (the|my) phone/i,
    say: { en: 'Okay, phone first. Put it face down, somewhere you have to stand up to reach.', hi: 'Pehle phone. Usse ulta rakho, itna door ki uthna pade.' },
    how: 'They are caught in their phone. First break the scroll with the body: phone face down and out of reach, or stand up. Then two minutes of one real thing.',
    plan: { en: ['When I reach for my phone', 'I will put it face down across the room and do two minutes first'], hi: ['Jab haath phone ki taraf jaaye', 'pehle usse door rakhna, phir do minute kaam'] },
  },
  overwhelm: {
    chip: { en: 'It’s too much', hi: 'Bahut zyada hai' },
    like: /\boverwhelm\w*|\btoo much\b|\bso much (to do|work|going on|left|pending)|\btoo (big|many)\b|\beverything (at once|is due|is pending)|\bso many (things|tasks|deadlines|assignments)|\bdrowning in (work|tasks|assignments|emails)|bahut (kuch |saara |sara |zyada )?(kaam|karna|pending)|bahut zyada (hai|lag)|\bitna (saara|sara|zyada) (kaam|hai)|\bsab kuch (karna|baaki|pending)/i,
    say: { en: 'That is a lot. We are only looking at one piece of it.', hi: 'Haan, bahut hai. Hum sirf ek tukda dekhenge.' },
    how: 'It feels like too much at once. Agree, then choose one piece for them and leave everything else out.',
    plan: { en: ['When it all feels like too much', 'I will write down three things and do the smallest'], hi: ['Jab sab bahut zyada lage', 'teen cheezein likhna aur sabse chhoti karna'] },
  },
  perfect: {
    chip: { en: 'It has to be perfect', hi: 'Perfect hona chahiye' },
    like: /\bperfect\w*|\b(isn'?t|not|never) good enough\b(?! for me to)|\bkeep (re-?writing|re-?doing|editing|changing|deleting)|\bjust right\b|\bpolish(ing)? it (again|forever)|\bflawless|\bbaar baar (likh|badal|delete)/i,
    say: { en: 'Then we make a bad version on purpose. Nobody sees it but you.', hi: 'Toh jaan-boojh ke kharab version banate hain. Sirf tum dekhoge.' },
    how: 'They want it to be perfect. Ask for a deliberately rough version that nobody else will see.',
    plan: { en: ['When I want it to be perfect', 'I will write one bad version first'], hi: ['Jab perfect karne ka mann kare', 'pehle ek kharab version likhna'] },
  },
  fear: {
    chip: { en: 'Scared it’ll go badly', hi: 'Darr hai kharab hoga' },
    like: /\b(scared|afraid|terrified|fear\w*|nervous|anxious|worried)\b.{0,40}\b(fail\w*|wrong|bad|badly|reject\w*|mess\w*|mark\w*|result\w*|exam\w*|judge\w*|interview\w*|start\w*|open\w*|send\w*|apply\w*|submit\w*|not|email|test)\b|\b(i('| wi)ll|going to|gonna|might) (just )?(fail|mess (it|this) up|embarrass)|\bwhat if (i|it|they)\b.{0,30}(fail|wrong|bad|reject|say no|laugh)|\bnot (smart|ready|capable) enough|\bfear of fail|\bfail (ho|hone)|\bdarr? (lag|hai|raha)/i,
    say: { en: 'Makes sense that it feels risky. So we do a part that cannot go wrong.', hi: 'Darr lagna samajh aata hai. Toh woh hissa karte hain jo galat ho hi nahi sakta.' },
    how: 'They are afraid it will go badly. Do not argue with the fear or promise success. Offer a step that cannot be failed and that nobody will see.',
    plan: { en: ['When I am scared it will go badly', 'I will only open it and look for two minutes'], hi: ['Jab kharab hone ka darr lage', 'bas kholna aur do minute dekhna'] },
  },
  confused: {
    chip: { en: 'I don’t understand it', hi: 'Samajh nahi aa raha' },
    like: /\bconfus\w*|\b(don'?t|do not|didn'?t|can'?t) (understand|get (it|this|what)|follow|figure)|\bmakes no sense|\bunclear\b|\bwhat (does|do) (it|they|this) (even )?(mean|want)|\bsamajh (nahi|nhi|mein nahi)/i,
    say: { en: 'Then the task is not the work yet. It is finding the one question to ask.', hi: 'Toh abhi kaam karna nahi hai. Bas woh ek sawaal dhoondhna hai.' },
    how: 'They do not understand it yet. The move is to find the exact part that is unclear and write it as one question, or ask one person.',
    plan: { en: ['When I don’t understand something', 'I will write down the one question I would ask'], hi: ['Jab samajh na aaye', 'woh ek sawaal likhna jo poochhna hai'] },
  },
  start: {
    chip: { en: 'Don’t know where to start', hi: 'Kahan se shuru karun?' },
    like: /\b(don'?t|do not|no idea|not sure|dunno|can'?t (tell|figure out)) (know )?(where|how|what) (to|do i|should i) (start|begin|do first)|\bwhere (do i|to|should i) (start|begin)|\bno (clear )?first step|\bkeep staring at|\bcan'?t (get )?start(ed)?\b|\b(kahan|kaha|kaise) se (shuru|start)|\bkaise (shuru|start)/i,
    say: { en: 'You don’t need the plan. You need the first thing your hands do.', hi: 'Plan nahi chahiye. Bas pehli cheez jo haath karenge.' },
    how: 'They have no clear first step. Give one physical step, such as opening or finding something, with nothing to decide.',
    plan: { en: ['When I don’t know where to start', 'I will open it and write what I see'], hi: ['Jab samajh na aaye kahan se shuru', 'usse kholna aur jo dikhe woh likhna'] },
  },
  bored: {
    chip: { en: 'It’s boring', hi: 'Boring hai' },
    like: /\bbor(ed|ing|edom)\b|\bdull\b|\btedious\b|\bnot in the mood\b|\b(don'?t|do not) feel like\b|\bno (motivation|mood)\b|\bunmotivated\b|\blazy\b|\bmood nahi|\bmann? nahi|मूड|मन नहीं/i,
    say: { en: 'Fair, it is boring. So we make it short enough to not matter.', hi: 'Haan, boring hai. Toh itna chhota karte hain ki fark na pade.' },
    how: 'It bores them. Do not pretend it is fun. Make it very short, a race against two minutes, or pair it with music or another place.',
    plan: { en: ['When it feels boring', 'I will put on one song and do it until the song ends'], hi: ['Jab boring lage', 'ek gaana lagana aur uske khatam hone tak karna'] },
  },
  tired: {
    chip: { en: 'I’m tired', hi: 'Thak gaya/gayi' },
    like: /\btired\b|\bsleepy\b|\bexhaust\w*|\bdrained\b|\bno energy\b|\bburn(t|ed) out\b|\bthak (g|raha|rahi|chuk)\w*|\bneend\b|\bnind\b|थक|नींद/i,
    say: { en: 'Then rest might be the real answer. If you want it off your mind, two minutes and stop.', hi: 'Toh shayad aaram hi sahi hai. Agar dimaag se hatana hai, toh do minute aur bas.' },
    how: 'They are tired. Say plainly that resting is a fine choice. Offer something of two minutes at most, or one thing that makes tomorrow easier.',
    plan: { en: ['When I am tired', 'I will set it out for tomorrow and go and rest'], hi: ['Jab thakaan ho', 'kal ke liye saamne rakhna, phir aaram'] },
  },
};
export const BLOCKER_IDS = Object.keys(BLOCKERS);
// The first that fits, in the order above, or undefined. "Phone" comes first because it is the quickest to break.
export const blockerOf = text => { const t = String(text || '').replace(/[’‘]/g, "'"); return BLOCKER_IDS.find(k => BLOCKERS[k].like.test(t) && !BLOCKERS[k].not?.test(t)); };
export const howTo = id => BLOCKERS[id]?.how;

// Two minutes, by reason, for a task that has a name. They need no Sarvam. `task` is the person's own words.
const SHAPE = {
  phone: ['Two minutes of it, phone away', 'Put the phone face down, out of reach'],
  overwhelm: ['Write three pieces of it and circle one', 'Take a pen or open a note'],
  perfect: ['Write one bad line of it on purpose', 'Open a blank page nobody will see'],
  fear: ['Open it and only look', 'Open it. You don’t have to do anything yet'],
  confused: ['Write the one question that would unstick it', 'Find the first line you don’t understand'],
  start: ['Open it and write what you see', 'Open the file, page or drawer'],
  bored: ['Race it for two minutes', 'Pick one song and press play'],
  tired: ['Set it out ready for tomorrow', 'Put the thing where you will see it'],
};
export const shapeFor = id => SHAPE[id] && { title: SHAPE[id][0], first_step: SHAPE[id][1], minutes: 2 };
