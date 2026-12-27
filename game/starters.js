// Small first moves that work without Sarvam: on the page that has no server, or when Zoya can't be reached.
// They are suggestions kept in the game, and the page says so. They are never shown as Zoya's own words.
import { readTask } from '../src/danger.js';
import { blockerOf, shapeFor } from './blockers.js';
export const STARTERS = [
  // Errands about health and money come first: they are easy to mistake for something else, and often the most avoided.
  { like: /\b(doctor|dentist|clinic|hospital|check-?up|blood tests?|scan|vaccin\w*|therapist|counsell?or|appointment)\b/i, goal: 'Get my health errands done', place: 'flat', steps: [['Find the number and book it', 'Search for the clinic', 5, 'Find the number and save it'], ['Write what I want to ask', 'Write one question', 5, 'Write one question'], ['Put the date where I will see it', 'Open the calendar', 2, 'Open the calendar']] },
  { like: /\b(prescriptions?|medicines?|medication|tablets|pills|inhaler|refill|dawai|dawaa)\b/i, goal: 'Get my health errands done', place: 'flat', steps: [['Order the refill', 'Find the prescription', 5, 'Take a photo of the prescription'], ['Put it where I will see it', 'Pick one spot', 2, 'Pick one spot']] },
  { like: /\b(loan|scholarship|passport|aadhaa?r|pan card|visa|certificate|licen[cs]e)\b/i, goal: 'Sort out my paperwork', place: 'flat', steps: [['List the papers it needs', 'Open the official page', 5, 'Open the official page'], ['Fill in the first section', 'Open the form', 10, 'Write my name on it']] },
  { like: /\b(weights?|strength|lifting|dumb-?bells?|muscle|push-?ups?|squats?)\b/i, goal: 'Move my body more', place: 'gym', steps: [['Do one easy set', 'Put my shoes on', 5, 'Put my shoes on'], ['Do one more set', 'Stand up', 5, 'Stand up']] },
  { like: /\b(newspapers?|the hindu|editorials?|current affairs|articles?)\b/i, goal: 'Read properly every day', place: 'class', steps: [['Read one article', 'Open the page', 10, 'Read one headline and its first paragraph'], ['Write what it said in two lines', 'Close the page', 5, 'Write one line']] },
  { like: /\b(jobs?|career|resume|cv|interview|apply(ing)?|applications?|intern(ship)?|naukri|placement)\b/i, goal: 'Get a job I want', place: 'cowork', steps: [['Open my resume', 'Find the file', 5, 'Find where my resume is saved'], ['Fix one line in my resume', 'Pick the oldest line', 5, 'Read the first line of my resume'], ['Open one job listing', 'Search for one role', 10, 'Open the jobs page'], ['Write two lines for one application', 'Copy the job title into a note', 10, 'Write the first line']] },
  { like: /\b(e-?mail|mail|message|reply to|write to) (?:to )?(?:my|the|our|sir|a|back|him|her|them)\b/i, goal: 'Clear the replies I owe', place: 'cowork', steps: [['Write two lines of the message', 'Open a blank one', 5, 'Write only the greeting'], ['Read it once and press send', 'Open the draft', 5, 'Open the draft']] },
  { like: /\b(assignment|essay|homework|study|studies|studying|exams?|college|syllabus|revis\w*|lab report|thesis|padh\w*)\b/i, goal: 'Get my studies moving', place: 'class', steps: [['Open the assignment and read the question', 'Open the file', 5, 'Open the file and look at it'], ['Write three rough lines', 'Write one bad sentence', 10, 'Write one bad sentence'], ['Do the easiest part', 'Find the easiest part', 15, 'Find the easiest part'], ['Do one more part', 'Open where I stopped', 15, 'Open where I stopped']] },
  { like: /\b(fit|gym|exercis\w*|work ?outs?|yoga|run(ning)?|stamina|kasrat|stretch\w*)\b/i, goal: 'Move my body more', place: 'gym', steps: [['Stretch for five minutes', 'Stand up', 5, 'Stand up and reach for the ceiling'], ['Do ten slow squats', 'Put my shoes on', 5, 'Put my shoes on'], ['Walk for ten minutes', 'Open the front door', 10, 'Stand outside for two minutes']] },
  { like: /\b(mornings?|wak(e|ing)|sleep|late night|alarm|subah|neend|uthna)\b/i, goal: 'Get my mornings back', place: 'flat', steps: [['Set my wake-up time', 'Pick one time', 5, 'Pick one time'], ['Put my charger away from the bed', 'Unplug it', 5, 'Unplug it'], ['Lay out clothes for tomorrow', 'Open the cupboard', 5, 'Pick one shirt']] },
  { like: /\b(portfolio|website|project|code|coding|app|design|startup|business|github)\b/i, goal: 'Finish my project', place: 'cowork', steps: [['Open the project and look at it', 'Open the folder', 5, 'Open the folder'], ['Fix the smallest thing in it', 'Write down one small thing', 10, 'Write down one small thing'], ['Do one part of it', 'Open where I stopped', 15, 'Open where I stopped']] },
  { like: /\b(emails?|inbox|repl(y|ies)|messages?|mails?)\b/i, goal: 'Clear the replies I owe', place: 'cowork', steps: [['Reply to one email', 'Open the oldest one', 5, 'Open the oldest one'], ['Reply to the scary one', 'Write one honest line', 5, 'Read it once']] },
  { like: /\b(bills?|rent|emi|loan|credit card|recharge|money|bank|tax|paperwork|documents?|insurance|forms?|paisa|paise)\b/i, goal: 'Sort out my paperwork', place: 'flat', steps: [['Open one bill', 'Find it', 5, 'Find it'], ['Put my documents in one place', 'Pick a drawer', 10, 'Pick a drawer']] },
  { like: /\b(clean\w*|laundry|dishes|room|kapde|mess|tidy|kitchen|safai)\b/i, goal: 'Make my place livable', place: 'flat', steps: [['Clear one corner of my desk', 'Pick up one thing', 5, 'Pick up one thing'], ['Start one load of laundry', 'Collect the clothes', 10, 'Collect the clothes'], ['Wash five things', 'Turn on the tap', 5, 'Wash one cup']] },
  { like: /\b(read(ing)?|books?|chapter|learn(ing)?|course|lecture|skills?|language|kitaab|seekh\w*)\b/i, goal: 'Learn something properly', place: 'class', steps: [['Read two pages', 'Open the book', 5, 'Open the book'], ['Watch ten minutes of the lecture', 'Open the lecture', 10, 'Open the lecture'], ['Write what I remember in three lines', 'Close the book', 5, 'Write one line']] },
  { like: /\b(friends?|family|call|mummy|papa|mom|dad|dost|people|hobby|guitar|paint\w*|music)\b/i, goal: 'Make time for people and things I like', place: 'park', steps: [['Message one person', 'Pick one name', 5, 'Pick one name'], ['Do ten minutes of something I like', 'Take it out', 10, 'Take it out']] },
  { like: /(so much|too much|everything|don'?t know where|overwhelm\w*|bahut kuch|bahut kaam|sab kuch)/i, goal: 'Get my head clear', place: 'flat', steps: [['Write down three things on my mind', 'Find paper or open notes', 5, 'Write down one thing'], ['Pick the one that matters most', 'Read the three things', 5, 'Read the list']] },
];
const clean = s => s.split(/[,.;]|\bbut\b|\bbecause\b|\band (i|it)\b/i)[0].replace(/\s+/g, ' ').replace(/^(so|well|okay|ok|hi|hey)[, ]+/i, '').replace(/^(i|i'?ve|i'?m|mujhe|mera)\b.{0,12}?\b(need to|have to|want to|should|must|been avoiding|avoiding|keep putting off|putting off|been putting off|been meaning to|karna hai)\s*/i, '').replace(/[.!?]+$/, '').trim();
const build = (s, i) => { const [title, first_step, minutes, easier] = s.steps[Math.min(i, s.steps.length - 1)]; return { goal: s.goal, why: '', place: s.place, title, first_step, done_when: '', minutes, easier, send_off: '' }; };

// What the sentence is about once the reason for being stuck is taken out of it, or '' if it named no task.
const ABOUT = /\b(need to|have to|want to|should|must|supposed to|trying to|avoiding|putting off|meant to|meaning to|karna hai|likhna hai|bharna hai)\b/i;

// { care }, { serious }, { unsure }, { rescue, task } or a move. `done`: titles they have already finished.
export function suggest(said, done = [], blocker = blockerOf(said)) {
  const { mode } = readTask(said); if (mode !== 'ok') return { [mode]: true };
  const s = STARTERS.find(x => x.like.test(said)), known = s && build(s, Math.max(0, s.steps.findIndex(x => !done.includes(x[0]))));
  if (blocker === 'phone') return { rescue: true, task: known || null };
  // Tired, bored and the rest change the first step, not the goal.
  if (known) return blocker && blocker !== 'overwhelm' ? { ...known, ...(known.minutes > 5 || ['perfect', 'confused', 'fear'].includes(blocker) ? shapeFor(blocker) : { minutes: 2 }), easier: known.easier, blocker } : { ...known, blocker };
  const goal = clean(said).slice(0, 60).replace(/^./, c => c.toUpperCase());
  // A feeling or a greeting is not a task. Ask, instead of making one up.
  if (!goal || (!blocker && !ABOUT.test(said) && !VERB.test(goal))) return { ask: true };
  if (blocker && !ABOUT.test(said)) return { ask: true, blocker, ...BARE[blocker] };
  return { goal, why: '', place: 'flat', title: 'Do two minutes of it', first_step: 'Take it out or open it', done_when: '', minutes: 2, easier: 'Put it in front of me', send_off: '', ...(blocker ? shapeFor(blocker) : {}), blocker };
}
const VERB = /^(apply|ask|book|build|buy|call|cancel|check|clean|clear|collect|complete|cook|do|draft|edit|email|file|fill|find|finish|fix|get|go|iron|learn|make|organi[sz]e|pack|pay|plan|practi[sc]e|prepare|print|read|record|register|renew|repair|reply|return|revise|send|sort|start|study|submit|take|tidy|update|visit|wash|water|write)\b/i;
// A reason without a task still gets one small thing, so nobody is left with only a question.
const BARE = Object.fromEntries([['overwhelm', 'Get my head clear', 'Write down three things on my mind', 'Open a note or take paper'], ['tired', 'Rest properly', 'Set one thing out for tomorrow', 'Pick the thing'], ['start', 'Get my head clear', 'Write down the thing I keep avoiding', 'Open a note or take paper']].map(([id, goal, title, first_step]) => [id, { move: { goal, why: '', place: 'flat', title, first_step, done_when: '', minutes: 2, easier: '', send_off: '', blocker: id } }]));
// What comes after what they already did, for a goal that began here.
export const nextFor = (goal, done) => { const s = STARTERS.find(x => x.goal === goal), i = s ? s.steps.findIndex(x => !done.includes(x[0])) : -1; return i < 0 ? null : build(s, i); };
// What each place offers, a few at a time.
export const OFFERS = {
  dhaba: { place: 'flat', ask: 'And the real one?', list: [['Eat one meal without a screen', 15], ['Drink a glass of water', 2], ['Cook one simple thing', 25], ['Wash up what is in the sink', 10], ['Write tomorrow\u2019s shopping list', 5]] },
  chai: { place: 'park', ask: 'A real break, with an end', list: [['Tea without the phone', 10], ['Step outside for five minutes', 5], ['Call someone while the water boils', 10], ['Sit and do nothing', 5]] },
  class: { ask: 'What are we studying?', list: [['Open the assignment', 10], ['Read two pages', 5], ['Three practice questions', 15], ['Rewrite one page of notes', 10], ['Watch ten minutes of a lecture', 10], ['Start the lab report', 15]] },
  books: { ask: 'Pick something to read', place: 'class', list: [['Read two pages', 5], ['Finish one chapter', 25], ['Read one article I saved', 10], ['Write three lines about what I read', 5]] },
  cowork: { ask: 'What are we getting done?', list: [['Reply to one email', 5], ['Open one job listing', 10], ['Fix one line in my resume', 5], ['One slide of the presentation', 10], ['Send one invoice', 10], ['Work on my portfolio', 15]] },
  papers: { ask: 'One thing, read to the end', place: 'class', list: [['Read one news story to the end', 5], ['Read the editorial', 10], ['Read one saved article, phone on silent', 10]] },
  letterbox: { ask: 'Who are you keeping waiting?', place: 'cowork', list: [['Reply to one message I owe', 5], ['Write the email, send it later', 10], ['Say thank you to one person', 5]] },
  birds: { ask: 'Two quiet minutes', place: 'park', list: [['Look out of a window, no phone', 2], ['Stand outside and listen', 5], ['Put out water for the birds', 5]] },
  plant: { ask: 'And something real at home?', place: 'flat', list: [['Water a real plant', 2], ['Drink a glass of water', 2], ['Open a window and stand there', 2], ['Clear one shelf', 10]] },
  notices: { ask: 'On the noticeboard', place: 'cowork', list: [['Open one job listing', 10], ['Ask one person about their work', 5], ['Write two lines for one application', 10], ['Update one line of my profile', 5]] },
  gym: { ask: 'What does your body feel like?', list: [['Stretching', 5], ['Squats', 5], ['Jumping jacks', 5], ['Walk', 10]] },
  flat: { ask: 'What\u2019s waiting at home?', list: [['Clear one corner of my desk', 5], ['Start the laundry', 10], ['Wash the dishes', 10], ['Open one bill', 5], ['Lay out clothes for tomorrow', 5], ['Call home', 10]] },
  park: { ask: 'A break counts too', list: [['Walk without my phone', 10], ['Message one friend', 5], ['Sit and do nothing', 5], ['Read outside', 10]] },
};
