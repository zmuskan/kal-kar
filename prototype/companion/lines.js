// Sample lines for the prototype. In the real app Sarvam 105B writes these from the person's own history.
// {n} is counted by the app, never by the model. Two languages, three tones.
export const LINES = {
  en: {
    hello:   { playful: "Okay so. One thing today. I'm not even asking for two.", sarcastic: "Oh good, you opened the app. The assignment's thrilled.", savage: "You've got a plan, a laptop and zero receipts. Let's fix one of those." },
    caught:  { playful: "Wait, wait. That's {n} times now. Kal is getting crowded.", sarcastic: "{n} times. At this point kal should be paying you rent.", savage: "{n} times. You're not planning this, you're just moving furniture." },
    first:   { playful: "First time moving this one. Sneaky. I saw it, though.", sarcastic: "Kal, sure. I'll let it know you're coming.", savage: "Day one and it's already kal's problem. Fast work." },
    smaller: { playful: "Tiny version: just open it and write one bad line. Bad is allowed.", sarcastic: "Fine. Open the file. Look at it. Type one line. Heroic stuff.", savage: "One line. If that's too much, we need to talk about your thumbs' screen time." },
    start:   { playful: "Go go go. I'll sit here and look supportive.", sarcastic: "Ten minutes. I'll hold your phone, emotionally.", savage: "Clock's on. Go be annoyingly productive." },
    done:    { playful: "You did the thing! I'm being so normal about it.", sarcastic: "Finished. I had a whole speech ready. Rude.", savage: "Okay, that was clean. I've got nothing. Enjoy it." },
    partway: { playful: "Partway counts. The file's open now, that was the hard bit.", sarcastic: "Halfway is further than kal ever got.", savage: "Not finished, but you started. I'll take the L on that one." },
    stopped: { playful: "That's okay. It didn't happen this time. Want the tiny version?", sarcastic: "Alright, not this round. It's still here, and so am I.", savage: "No speech. Pick a smaller piece when you're ready." },
    moved:   { playful: "Okay, it's in kal. I'll bring it up nicely.", sarcastic: "Moved. Kal says hi, by the way.", savage: "Done. Kal has {n} from you now. Just saying the number." },
    serious: "No jokes for now. If today is a lot, it's fine to leave this. If you want to try, one small step is enough.",
  },
  hi: {
    hello:   { playful: "Sun na, aaj bas ek kaam. Do ka toh maine bola hi nahi.", sarcastic: "Oh wow, app khol liya. Assignment bahut emotional ho gaya hai.", savage: "Plan ready, laptop ready, bas tu hi missing hai. Chal." },
    caught:  { playful: "Ruk ruk, {n} baar ho gaya. Kal mein jagah kam pad rahi hai.", sarcastic: "{n} baar. Ab toh kal ko tujhse rent lena chahiye.", savage: "{n} baar shift kiya hai. Yeh planning nahi, packers and movers hai." },
    first:   { playful: "Pehli baar taala isko. Par dekh liya maine.", sarcastic: "Kal? Theek hai, bata deti hoon kal ko, mehmaan aa rahe hain.", savage: "Pehle hi din kal pe daal diya. Speed toh hai." },
    smaller: { playful: "Chhota version: file khol aur ek kharab si line likh de. Kharab chalega.", sarcastic: "Bas file khol, ek line type kar. Itna toh ho jayega na?", savage: "Ek line. Isse lambe toh tere replies hote hain." },
    start:   { playful: "Chal shuru kar, main yahin baithi hoon.", sarcastic: "Das minute. Phone ko main dekh lungi.", savage: "Time chalu. Dikha de ab." },
    done:    { playful: "Ho gaya! Main bilkul normal hoon. Bilkul.", sarcastic: "Kar bhi diya? Meri poori speech waste ho gayi.", savage: "Theek hai, yeh solid tha. Mere paas kuch nahi hai bolne ko." },
    partway: { playful: "Aadha bhi count hota hai. File khul gayi, wahi mushkil tha.", sarcastic: "Aadha kiya, kal ne toh utna bhi nahi kiya tha.", savage: "Poora nahi hua, par shuru toh hua. Yeh round tera." },
    stopped: { playful: "Koi baat nahi, is baar nahi hua. Chhota wala try karein?", sarcastic: "Chalo, yeh round nahi. Kaam yahin hai, main bhi.", savage: "Koi speech nahi. Jab mann ho, chhota piece utha lena." },
    moved:   { playful: "Okay, kal mein daal diya. Pyaar se yaad dilaungi.", sarcastic: "Shift ho gaya. Kal ne hi bola hai tujhe.", savage: "Ho gaya. Kal ke paas ab tere {n} hain. Bas number bata rahi hoon." },
    serious: "Abhi koi mazaak nahi. Aaj bhaari lag raha hai toh isko rehne de, sach mein. Try karna ho toh ek chhota step kaafi hai.",
  },
};
// Hindi verbs carry gender, so male characters need their own endings.
const HE = [[/baithi hoon/g, 'baitha hoon'], [/dekh lungi/g, 'dekh lunga'], [/deti hoon/g, 'deta hoon'], [/dilaungi/g, 'dilaunga'], [/bata rahi hoon/g, 'bata raha hoon']];
export function lineFor(moment, { lang, tone, male, n = 0 }) {
  const l = LINES[lang][moment];
  let t = (typeof l === 'string' ? l : l[tone]).replaceAll('{n}', n);
  if (male && lang === 'hi') for (const [a, b] of HE) t = t.replace(a, b);
  return t;
}
