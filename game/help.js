// The first two minutes of a real task: which kind it is, and a plain starting point the game can always give.
// Shared by the server and the page, so it works with Sarvam, without it, and on a page with no server.
export const KINDS = ['email', 'list', 'application', 'assignment', 'read', 'other'];
const has = (re, t) => re.test(t);
// Separate things in one message: lines, bullets or commas. A sentence with one comma is not a list.
export function itemsOf(text) {
  const lines = text.split(/\n|;|•/).map(s => s.trim()).filter(Boolean), parts = lines.length > 2 ? lines : text.replace(/^[^:]{0,40}:/, '').split(/,|\n|;| and then | aur phir |(?<=,.{0,200}) (?:and|aur) /i);
  return [...new Set(parts.map(s => s.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').replace(/^(?:and|aur|also|then|i (?:have|need|want) to|i must|mujhe)\s+/i, '').replace(/[.\s]+$/, '').trim()).filter(s => s.length > 2 && s.length <= 120))].slice(0, 10);
}
export function kindOf(text) {
  const t = text || '';
  if (itemsOf(t).length >= 3 && !has(/\b(requirements?|eligib|cover letter|job description)\b/i, t)) return 'list';
  if (has(/\b(e-?mail|mail|gmail|message|reply|letter to|write to|text (?:my|the)|dm)\b/i, t) && !has(/\b(cover letter|inbox)\b/i, t)) return 'email';
  if (has(/\b(job|intern(?:ship)?s?|apply|applying|application|cover letter|resume|cv|scholarship|visa|admission|naukri)\b/i, t)) return 'application';
  if (has(/\b(essay|assignment|report|thesis|dissertation|project|homework|paper|presentation|write[- ]?up|lab record|case study|chapter summary)\b/i, t)) return 'assignment';
  if (has(/\b(read|reading|book|novel|chapter|article|newspaper|editorial|pdf|padhna|padhai|revise|syllabus)\b/i, t)) return 'read';
  return 'other';
}
// Things people are asked for. Only the ones they mention are listed back to them.
const ASKED = [[/\b(cv|resume|résumé)\b/i, 'CV'], [/cover letter/i, 'Cover letter'], [/portfolio/i, 'Portfolio'], [/\b(references?|recommendation)\b/i, 'References'], [/\b(transcripts?|marksheets?|mark sheets?)\b/i, 'Marksheets'], [/\b(statement of purpose|sop)\b/i, 'Statement of purpose'], [/\b(id proof|aadhaar|passport|pan card)\b/i, 'ID proof'], [/\bphoto(graph)?s?\b/i, 'Photo'], [/\b(fee|fees)\b/i, 'Fee (you pay it yourself)'], [/\bform\b/i, 'The form']];
const SOON = /\b(today|tonight|tomorrow|now|urgent|due|deadline|overdue|last date|aaj|kal|abhi)\b/i, QUICK = /^(?:call|phone|pay|send|reply|book|order|text|email|mail|submit|print|sign|renew|refill)\b/i;
export const sortItems = list => list.map((t, i) => [t, i]).sort(([a, i], [b, j]) => SOON.test(b) - SOON.test(a) || QUICK.test(b) - QUICK.test(a) || i - j).map(([t]) => t);
const after = (re, t) => (t.match(re)?.[1] || '').replace(/[.!?\s]+$/, '').slice(0, 80), about = t => after(/\b(?:about|regarding|for|ke baare mein)\s+(.{3,80}?)(?=[.!?\n]|$)/i, t);
const nameOf = (t, max = 60) => { const s = t.replace(/^\s*(?:please|pls|i (?:have|need|want|should|must)(?: to| got to)?|i keep (?:putting off|avoiding)|help me(?: to)?|mujhe)\s+/i, '').split(/[.!?\n]/)[0].trim(); return s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, '')}…` : s; };

// { kind, draft, steps, line, start: { title, first_step } }. Blanks for the person to fill in are in [brackets].
export function firstTwo(text, kind = kindOf(text), lang = 'en') {
  const hi = lang === 'hi', say = (en, h) => (hi ? h : en), out = (o, title, first_step) => ({ kind, draft: '', steps: [], line: '', ...o, start: { title: (title[0].toUpperCase() + title.slice(1)).slice(0, 90), first_step } });
  if (kind === 'email') {
    const who = after(/\b(?:e-?mail|mail|message|reply|write|letter|text)\s+(?:to )?(?:my |the |our )?((?!(?:about|for|to|a|an|and|back|my)\b)[a-z]+)/i, text), topic = about(text);
    return out({ draft: `Subject: ${topic ? topic[0].toUpperCase() + topic.slice(1) : '[what this is about]'}\n\nHello [${who || 'name'}],\n\nI’m writing about ${topic || '[what this is about]'}. [One sentence: what you need from them.]\n\nCould you let me know by [day]?\n\nThank you,\n[your name]` }, say('Fill in the blanks of one email', 'Email ke blanks bharo'), say('Write the one sentence that says what you need', 'Ek line likho: tumhe kya chahiye'));
  }
  if (kind === 'list') { const steps = sortItems(itemsOf(text)); return out({ steps }, steps[0] || say('Write the list down', 'List likho'), say('Do only this one. The rest can wait', 'Bas yeh ek. Baaki ruk sakta hai')); }
  if (kind === 'application') { const asked = ASKED.filter(([re]) => re.test(text)).map(([, n]) => n); return out({ steps: asked.length ? asked : say(['Copy what they ask for into one list', 'Tick what you already have', 'Do the smallest thing that is missing'], ['Jo maanga hai uski ek list banao', 'Jo ready hai us pe tick karo', 'Jo sabse chhota baaki hai woh karo']) }, asked.length ? say(`Find your ${asked[0].replace(/ \(.*| form$/, '').replace(/^The$/, 'form')}`, `${asked[0].replace(/ \(.*/, '')} dhoondo`) : say('List what they ask for', 'Kya kya maanga hai, list karo'), say('Open the page with the requirements', 'Requirements wala page kholo')); }
  if (kind === 'assignment') return out({ steps: say(['Copy the question to the top of a blank page', 'Write three rough points under it, one line each', 'Turn the easiest point into a paragraph'], ['Question ko khaali page ke upar likho', 'Uske neeche teen rough points, ek ek line', 'Sabse aasaan point ka paragraph banao']), line: say(`This piece looks at ${about(text) || '[the topic]'}, and the main thing I want to show is [your point].`, `Yeh ${about(text) || '[topic]'} ke baare mein hai, aur main dikhana chahta/chahti hoon ki [tumhara point].`) }, say('Write three rough points', 'Teen rough points likho'), say('Copy the question onto a blank page', 'Question khaali page pe likho'));
  if (kind === 'read') return out({ steps: say(['Find the page where you stopped, or the first one', 'Read one paragraph, slowly', 'Write one line about what it said'], ['Jahan chhoda tha woh page kholo, ya pehla', 'Ek paragraph aaram se padho', 'Ek line likho ki usme kya tha']) }, say('Read one paragraph', 'Ek paragraph padho'), say('Open it at the page you need', 'Sahi page pe kholo'));
  return out({ steps: say(['Get out the one thing you need for it', 'Do the first part badly, for two minutes', 'Stop there, or carry on if it is moving'], ['Uske liye jo ek cheez chahiye woh nikaalo', 'Pehla hissa do minute, kharab hi sahi', 'Wahin ruko, ya chal raha hai toh chalne do']) }, nameOf(text) ? say(`Two minutes of: ${nameOf(text)}`, `Do minute: ${nameOf(text)}`) : say('Get out what you need', 'Jo chahiye woh nikaalo'), say('Get out the one thing you need', 'Jo ek cheez chahiye woh nikaalo'));
}
