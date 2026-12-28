// The Player Manual. The words live here once: the game shows them, and `npm run docs` writes the same words to
// docs/PLAYER_MANUAL.md. A test fails if the two ever differ. Write only what has been seen to work.
import { el } from './panels.js';
import { MAX_OPEN, MINUTES, EARN_A_DAY, EARN_SECONDS, LINES, LINE_SECONDS } from './rules.js';
import { MODES } from './focus.js';
import { HOLLOW } from './hollow/gate.js';
import { FLOORS, THRONES } from './hollow/floors.js';
import { THEMES } from './hollow/settings.js';
import { WORKS, NEEDS, STEPS, APART, SAME } from './install.js';
import { ADVISORY, CONFIRM, SUPPORT, SUPPORT_NOTE, GROUPS, reach } from './advice.js';

/* A chapter is { id, title, parts }. A part is one of:
     'text'                    a paragraph          { h: 'text' }        a small heading
     { list: ['text'] }        a list               { keys: [[keys, what]] }   controls; keys is a list, or plain words
     { steps: ['text'] }       numbered steps       { soft: 'text' }     a quiet note
     { places: true }          a button to the City Directory            { hidden: 'title', parts }   closed until it is opened */
// The Hollow's chapter is made from its own floors and themes, so it never promises a floor that isn't built.
const lower = s => s[0].toLowerCase() + s.slice(1), built = FLOORS.filter(f => f.built && f.n), whole = built.length === FLOORS.length - 1;
const DO = { delayed: 'Clear the blocked passage, turn off the alarms and reach the great clock', mirrors: 'Find the mirror you aren\u2019t in, and go through it', scarcity: 'Get the tap to run, find the wire and join the power lines', crowd: 'Find the three guests who stand alone', confined: 'Walk calmly and open the shutters. The very narrow way is optional', drowning: 'Start the pumps, the last one with a neighbour', emotions: 'Do one small thing in each of eight moods, in any order', creatures: 'Finish seven small things, in any order. Each takes a chain off the great door' };
const hollow = [
  'The Hollow is an optional horror building at the far end of Studio Row. Nothing in it affects your goals, your missions or the city, and you never need to go in.',
  { h: 'Before you go in' },
  'It is the tall dark building with its name in red. Choose The Hollow on the Map, or in the City directory, to be shown the way or taken to its door. Then press E or tap Enter. You can\u2019t go in during a focus session, so finish or pause that first. A warning always comes first, and Not now leaves you on the street.',
  `It is meant to be disturbing: darkness, distorted figures, mirrors that show you wrongly, tight and flooded rooms, and unsettling sound.${whole ? ' It also has jump scares, some blood, faces full of holes and a ghostly child.' : ''} Its themes are avoidance, self-image, money worries, loneliness, being trapped and being overwhelmed${whole ? ', and also jealousy, grief, shame and dread' : ''}. Nothing inside can hurt you, and creatures never block your way.`,
  { h: 'Making it easier' },
  'Set these before you go in, or at any time from Comfort at the top of the screen.',
  { list: ['How frightening: Gentle, Unsettling or Full. It starts at Unsettling.', `Creatures: All, Fewer or None.${whole ? ' The Little Guide: Often, Now and then or Never.' : ''}`, `Themes you can switch off: ${Object.values(THEMES).map(lower).join('; ')}.`, 'Flickering lights, less movement, brightness, captions for sounds, quieter overall, and separate volumes.', 'Floors to skip: any of them.'] },
  { h: 'Leaving' },
  `Press X, or the Leave now button at the top, and you are back on the street at once.${whole ? ' During the ending, Skip jumps past a scene.' : ''} Movement, the camera, E and the action button work as they do in the city.`,
  { h: 'The floors' },
  'The elevator lists every floor. You can choose one once you have been on it, or once every floor below it is reached or skipped. Stairs join neighbouring floors, and you don\u2019t have to finish anything to go on.',
  ...(whole ? [`To go straight to the ending, use the elevator and choose ${THRONES.name}. It is open from your first visit, says what is coming and asks before it takes you there. Then walk forward.`] : []),
  { list: built.map(f => `Floor ${f.n}, ${f.name}. ${DO[f.id] || f.hint}.`) },
  ...(whole ? [{ h: 'Who you may meet' }, 'The Little Guide is a small Victorian boy who turns up a little way ahead and behaves differently on each floor. He never touches you, never stands in your way, and is never the only way on.', 'The Corridor of Doors, off Floor 7, holds the phobia rooms. Every door says what is behind it and asks first. A theme you switched off has no door.', { hidden: 'How it ends (spoiler)', parts: ['When all eight feelings on Floor 7 are let go, its knot opens and there is a key. Behind the great door on Floor 8 is the Imperial Court, with its King and Queen, which the elevator also goes to. A ritual there is stopped before anyone is hurt. Afterwards you wake up in bed at home, with everything as it was.'] }] : [{ soft: 'Floors 7 and 8 are not open yet.' }]),
  { h: 'What it remembers' },
  'The floors you reached, what you found and your comfort settings are kept in this browser only. Forget everything I did here, inside the building, clears them.',
  { soft: 'It is in English only, has no spoken voices, and has not been tried on a real phone.' },
];
export const CHAPTERS = [
  { id: 'start', title: 'Getting started', parts: [
    'KAL KAR is a small Indian city you walk around in, and a way to start things you keep putting off. You tell Zoya, your friend in the city, what you are avoiding. She offers one small mission. You do it in real life, come back and say how it went, and the city grows a little.',
    'Walking, talking, shopping and cooking in the game are there to enjoy. Only real work that you record changes the city.',
    { h: 'Your first five minutes' },
    { steps: ['Press Enter the city. There is no account and nothing to pay.', 'If you are new, Zoya comes to meet you. You can give a name or skip it, and you can ask to see the controls.', 'Tell her one thing you keep postponing, in your own words.', 'Press Let\u2019s go on the mission she offers, then Start now at the top of the screen.', 'Do it for real. Come back and press Done, Did some or Not now.'] },
    'If your phone has you stuck, press I\u2019m stuck scrolling on the opening screen instead. It asks you to move first, then gives you one two-minute mission.',
    { h: 'Your saved game' },
    'Your game is made the first time you open the page, and it loads by itself when you come back in the same browser. The opening button then says Back to the city once you have a goal.',
    { soft: 'Your save belongs to one browser on one device. Clearing the site\u2019s cookies, using a private window or changing device starts a new game. There is no way to move a save yet.' },
    'To start over, open Settings, find What Zoya remembers, and choose Delete everything of mine. It asks you to tap twice, and it can\u2019t be undone.',
  ] },
  { id: 'controls', title: 'Controls', parts: [
    { h: 'Keyboard and mouse' },
    { keys: [[['W', 'S'], 'Walk forward and back. The up and down arrows work too'], [['A', 'D'], 'Turn left and right. The left and right arrows work too'], [['Shift'], 'Hold to run'], ['Drag', 'Look around without turning'], [['Q', 'R'], 'Look left and right with the keys'], ['Scroll', 'Move the camera closer or further away'], ['Double-click', 'Look around without holding a button. A and D then step sideways. Press Esc to let the mouse go'], [['E'], 'Use, talk, sit, get up, or go through the door in front of you'], [['M'], 'Map'], [['T'], 'Talk to Zoya'], [['J'], 'Your world, with your goals and missions'], [['F'], 'Friends'], [['N'], 'Sound on or off'], [['?'], 'Settings'], [['H'], 'This manual'], [['Esc'], 'Close a panel']] },
    { keys: [[['V'], 'In a group: microphone on or off'], [['Enter'], 'In a group: write a message']] },
    'The same walking keys are drawn on the screen for a mouse. Hold one to move. Run stays on until you press it again.',
    { h: 'Touch' },
    { keys: [['Left circle', 'Slide your thumb to walk'], ['Drag the city', 'Look around'], ['Two fingers', 'Pinch to move the camera closer or further away'], ['Run', 'The round button at the bottom right. Tap to switch running on or off'], ['Action button', 'The large orange button just above Run. It appears when something is in reach, and says what it does: Enter shop, Talk, Sit, Stand up, Use elevator']] },
    'One tap is enough, and it works while your other thumb is walking. Under the action is the name of the door, person or thing. When you walk on to something else the words change, and when nothing is in reach the button goes away. It fades for a second after each use.',
    { h: 'Doors, seats and things' },
    'Walk up to something you can use. On a computer a line appears saying what it does, and E does it. On a touch screen the action button appears with the same thing on it. The way out of a building is the door you came in by.',
    'Near a free chair, bench, sofa or bed, choose Sit down. While you sit, the same button offers things to do there, such as reading, or getting up. Walking away also gets you up.',
    { soft: 'A gamepad also works in Chrome and Edge: left stick to walk, right stick to look, A to use, right trigger to run. It has not been tested with every model.' },
  ] },
  { id: 'city', title: 'Finding your way', parts: [
    'The Square is in the middle. Nilgiri Lane, with your flat, is to the south. Studio Row is to the north, Library Street is to the west and Neem Park is to the east.',
    { h: 'The map' },
    { list: ['Choose a place and marks on the ground lead you there. The compass at the top points the same way.', 'Go now takes you straight there.', 'Friends in your group are shown as coloured dots outdoors.'] },
    'Every place that works, with its address, its hours and what you can do there, is in the City Directory.',
    { places: true },
    { h: 'Time and weather' },
    'The light follows the clock on your device. Shops open and close, windows light up in the evening, and it sometimes rains. If it does, you put up an umbrella by yourself.',
  ] },
  { id: 'zoya', title: 'Zoya and your missions', parts: [
    'Zoya walks around the city by herself. Press Talk to Zoya from anywhere, or go up to her. Say it the way you would tell a friend: \u201CI keep putting off my assignment.\u201D You can type, or press Speak and then Stop. What she heard appears in the box so you can correct it, and nothing is sent until you press Say.',
    { h: 'When she offers a mission' },
    { list: ['Let\u2019s go accepts it.', 'Make it easier gives you a smaller version. You can press it more than once.', 'Begin it with me helps with the first two minutes: a draft to copy, three steps, or your list sorted. She never sends, submits or pays for anything.', 'Not today turns it down. Nothing is saved.'] },
    { h: 'Changing a mission later' },
    `Open Your world. Each goal shows its next missions, with Start now, Take me there, Easier, Change, Later, Remind me and Drop it. Remind me gives you a calendar file, and your own calendar does the reminding. You can have ${MAX_OPEN} open missions at a time.`,
    { h: 'Doing it' },
    `Start now opens the focus screen and dims the city. Focus on the main screen starts a session of ${MODES.slice(0, -1).join(', ')} or ${MODES.at(-1)} minutes without a mission. You can pause, add time or finish early. If the page was out of sight for a long time, it asks whether you were working and does not assume.`,
    { h: 'Saying how it went' },
    { list: ['Done finishes the mission.', 'Did some records the time and keeps the mission for later.', 'Not now puts it off. You can say what got in the way, or skip that.'] },
    { h: 'How the city grows' },
    `A finished mission counts for the city after at least ${EARN_SECONDS === 60 ? 'one minute' : `${EARN_SECONDS} seconds`} on the clock, up to ${EARN_A_DAY} times a day. It adds something to the part of the city it belongs to, or to your flat: lamps, gardens, banners, furniture. See it later on, in Your world, shows a street as it can become.`,
    'It is your word. The game can\u2019t check, and it doesn\u2019t pretend to. There are no streaks, and nothing is taken away if you stay away.',
    { h: 'If Zoya can\u2019t answer' },
    'Her live replies use Sarvam AI. When it is unavailable, or the day\u2019s limit is reached, the game offers first steps from its own list and says so. Missions, focus and the city keep working.',
    { h: 'If it is more than a task' },
    'If you tell her you are in distress, she stops joking and offers no mission. You are shown people to talk to: Tele-MANAS on 14416, free in India at any hour, and 112 in an emergency.',
  ] },
  { id: 'life', title: 'Home and daily life', parts: [
    'Your flat is in Nilgiri Residency on Nilgiri Lane. Walk up to its door and go in.',
    { h: 'At home' },
    { list: ['Kitchen: cook, drink water, make chai, wash the dishes. What you cook can be eaten at the table or on the sofa.', 'Bathroom: use the toilet, wash your hands and face, brush your teeth, shower, start the washing. The door closes and the picture fades for anything private.', 'Wardrobe: opens Your character, with everything about how you look.', 'Desk: start a mission or use the laptop. Bed: lie down. Sofa: read, rest or watch television.', 'Things you earn for the flat can be put out or put away.'] },
    { h: 'Food, water and rest' },
    'You get a little hungry, thirsty or tired as you play. This only changes what is suggested first. It never stops you or costs you anything. It drifts down while you are away too, but only so far.',
    { h: 'Shops, food and chai' },
    'Go in when a shop is open, walk to the counter and press E or tap the action button. There is no money in the game, so nothing has a price. Groceries can be cooked at home, and coffee can be carried to a table or a bench. Outside its hours the shutter is down, and the door tells you when it opens.',
    'If the person who runs a stall or counter has gone out or gone home, you are told so.',
    { h: 'Neighbours' },
    'The neighbours have homes, work and routines of their own. Say hello, and stay close to talk a little longer. They remember that you have met. On long trips some of them take an auto, and in the rain most of them put up an umbrella or hurry home. If you stand near two people who are talking, you can read what they say. Sometimes somebody you know comes to your door, and you can let them in or not. Their lines are written in advance, not made by AI.',
    { h: 'Missions around the city' },
    'Some things offer a small real mission that suits them: the bookshelf and the noticeboard, desks in the study hall and co-work, the gym, the park and a few more. You can always say no.',
  ] },
  { id: 'character', title: 'Your character', parts: [
    'Press Your character on the opening screen, open the wardrobe in your flat, or try something on at Thread & Fit. You can skip it and come back at any time. The city waits while it is open.',
    { h: 'Looking at yourself' },
    'Drag to turn round. Scroll, pinch or use the slider to come closer. Front, Side and Back turn you straight there. Undo takes back one change at a time.',
    { h: 'What you can change' },
    { list: ['Body: two frames, then sliders from height and weight to calves. Clothes are fitted to you.', 'Face: six faces to start from, then the shape of the face, eyes, eyebrows, nose, lips and ears, and facial hair.', 'Skin: one smooth line of tones from very fair to very deep, cooler or warmer, with freckles and moles.', 'Hair: 25 styles, from straight and wavy to afro, coils, locs, twists, box braids and cornrows, with length, fullness and parting.', 'Hair colour: any colour, and a second one as ends, ombre, highlights, lowlights, roots or two halves.', 'Clothes: 14 tops, 10 bottoms and 6 kinds of shoes, each in any colour. A sari comes with its own skirt.', 'Accessories: 20, each with its own colour. Only one thing is worn on the head at a time.'] },
    { h: 'Colours and outfits' },
    'Every colour has ready choices, three sliders and a box for a code such as #2f7f80. Keep this colour saves up to 16. In Preview you can see yourself in other light, walking or running, and save up to 12 outfits. An outfit keeps clothes and accessories, and leaves your face, body and hair alone.',
    { h: 'What is saved' },
    'Your character stays with your saved game. Friends in your group see how you look. They can\u2019t see your saved outfits or colours. Nothing here asks who you are.',
  ] },
  { id: 'friends', title: 'Friends', parts: [
    { steps: ['Press Friends, write a name and choose Start a group.', 'Press Invite a friend and send the link. Up to eight people can be in a group.', 'Your friend opens the link and presses Join them. They can also type the six-letter code.'] },
    'You see each other walk and sit in the same city. Go to takes you to a friend. You can write messages, and Talk with voice turns on your microphone. You can mute anyone for yourself.',
    { h: 'What friends can see' },
    'They see your name, your look, where you are and that you are working. They never see your goals, your talks with Zoya or what she remembers. The name of your mission is shown only if you switch that on. While you talk to Zoya, your friends can\u2019t hear you.',
    { soft: 'Voice chat passes through the game\u2019s server at telephone quality.' },
  ] },
  { id: 'hollow', title: 'The Hollow', parts: hollow, live: HOLLOW },
  { id: 'settings', title: 'Settings and comfort', parts: [
    'Open Settings with the ? button or key.',
    { list: ['Sound: on or off, and separate volumes for everything, surroundings, effects and voice.', 'Zoya: what she calls you, English or Hinglish, and a gentle, dry or blunt manner. If the server has voice switched on, you can hear her aloud and choose one of four voices.', 'What Zoya remembers: read it, switch it off, or delete it. She keeps your last few messages for a week.', 'If-then plans: read, change or delete what the game noticed about what gets in your way.', 'Controls, and Zoya\u2019s welcome again.'] },
    { h: 'Challenge: power cut' },
    `Optional, for days when you want something harder. The city goes dark, and each finished mission of ${LINE_SECONDS / 60} minutes or more brings one of ${LINES} lines back. There is no deadline, you lose nothing you earned, and you can turn it off at any moment.`,
    { h: 'Less movement' },
    'If your device is set to reduce motion, the game shortens fades and holds the camera still in scenes. You can also choose Less movement under Comfort and safety. It takes effect when you next open the page.',
    { h: 'Picture quality' },
    'Settings lets you choose Light, Standard or High, or leave it to the game. Light is meant for phones. Standard adds glow, soft shade in the corners and reflections on wet roads. High adds sharper shadows and shafts of evening light. A change takes effect when you reload the page.',
    { h: 'If something is slow or stuck' },
    { list: ['Under Settings, Picture you can choose Light, Standard or High. The game keeps your choice. With Choose for me it picks one, and picks something lighter if your device is slow.', 'Close other tabs, then reload the page. Your place and your missions are saved.', 'If the page says the records aren\u2019t answering, wait a minute and press Try again.'] },
  ] },
  { id: 'install', title: 'Installing the game', parts: [
    'You can install KAL KAR so that it opens from its own icon, in its own window. It is free, and you can also go on playing in the browser. Press Install the game on the opening screen or in Settings. If your browser can do it for you, there is an Install now button. If not, the same page shows the steps. An installed game takes about 45 MB. In a browser tab, only what you have seen is kept.',
    { h: 'On an iPhone or iPad' }, { steps: STEPS.ios }, APART,
    { h: 'On an Android phone' }, { steps: STEPS.android }, { h: 'In Chrome or Edge on a computer' }, { steps: STEPS.chromium }, { h: 'In Safari on a Mac' }, { steps: STEPS.mac }, SAME,
    { h: 'Without the internet' }, 'After you have opened the game once with a connection and let it finish loading, it can start without one, installed or not. These work:', { list: WORKS },
    'These need the internet:', { list: NEEDS }, 'If you start without a connection, your missions and what you earned are not shown. They are safe, and come back when you are online and press Try again.',
    { h: 'New versions' }, 'The game looks for a new version each time it opens. If one arrives while you are playing, a message asks whether to update now or later. If you choose later, it changes over once every window of the game has been closed.',
    { h: 'Removing it' }, 'Remove it the way you remove other apps. On a computer, the app\u2019s own menu has Uninstall. On an iPhone, deleting the icon also deletes the game kept with it.',
    { soft: 'Installing has been tested in Chromium only. It has not yet been tried on a real phone.' },
  ] },
  { id: 'safety', title: 'Age, content and safety', parts: [
    `${ADVISORY.age}. ${ADVISORY.own}`, ...ADVISORY.short, { hidden: 'What it contains', parts: [{ list: ADVISORY.themes }] }, ...ADVISORY.after,
    { h: 'The first time you play' }, `The game asks you to agree to this: \u201C${CONFIRM.text}\u201D It is your own word, and the game does not check it. ${CONFIRM.soft}`, 'To read the notice again, press Comfort and safety on the opening screen or in Settings.',
    { h: 'If you need to talk to someone' }, { list: SUPPORT.map(s => `${s.name}: ${s.numbers.join(' or ')}. ${s.text}`) }, { soft: SUPPORT_NOTE },
    { h: 'Playing with friends' }, { list: GROUPS },
    { h: 'Reporting a problem' }, reach(),
  ] },
  { id: 'missing', title: 'Not available yet', parts: [
    'So that you don\u2019t look for things that aren\u2019t there:',
    { list: ['Moving your game to another device, or signing in.', 'Going into the smaller shops that have a sign but offer no way in, or into other people\u2019s homes.', 'Driving. An auto stand opens the map, and Go now takes you there. You don\u2019t ride along, though the neighbours do.', 'Music.', 'Money, jobs in the game, and phone calls.', 'Notifications while the page is closed. Use Remind me for a reminder in your own calendar.'] },
    { soft: 'The game is in early access. It has been tested in Chromium at computer and phone sizes, and not yet on every phone or in Safari and Firefox.' },
  ] },
];

const slug = t => t.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-');
const part = (p, h = '###') => typeof p === 'string' ? p : p.h ? `${h} ${p.h}` : p.soft ? `> ${p.soft}` : p.list ? p.list.map(x => `- ${x}`).join('\n') : p.steps ? p.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')
  : p.keys ? `| Control | What it does |\n| --- | --- |\n${p.keys.map(([k, what]) => `| ${typeof k === 'string' ? k : k.map(x => `\`${x}\``).join(' ')} | ${what} |`).join('\n')}` : p.places ? 'In the game, press **Open the City Directory** here, or open the map. The same list is in [CITY_DIRECTORY.md](CITY_DIRECTORY.md).'
  : p.hidden ? `<details>\n<summary>${p.hidden}</summary>\n\n${p.parts.map(q => part(q, '####')).join('\n\n')}\n\n</details>` : '';
export const markdown = () => `<!-- Written by "npm run docs" from game/manual.js. Change the words there. -->\n# KAL KAR Player Manual\n\nThis is the manual from the game. To read it there, press **How to play** on the opening screen, or **Player manual** in Settings.\n\n${CHAPTERS.map(c => `- [${c.title}](#${slug(c.title)})`).join('\n')}\n\n${CHAPTERS.map(c => `## ${c.title}\n\n${c.live === false ? '> Not open to players yet. The door stands in the city only in a preview, when the address ends in `?hollow`.\n\n' : ''}${c.parts.map(p => part(p)).join('\n\n')}`).join('\n\n')}\n`;

const draw = (p, places) => typeof p === 'string' ? el('p', { textContent: p }) : p.h ? el('h4', { textContent: p.h }) : p.soft ? el('p', { className: 'soft', textContent: p.soft }) : p.list || p.steps ? el(p.list ? 'ul' : 'ol', {}, ...(p.list || p.steps).map(textContent => el('li', { textContent })))
  : p.keys ? el('dl', { className: 'keys' }, ...p.keys.map(([k, what]) => el('div', {}, el('dt', {}, ...(typeof k === 'string' ? [k] : k.map(textContent => el('kbd', { textContent })))), el('dd', { textContent: what })))) : p.places ? places && el('button', { type: 'button', className: 'next', textContent: 'Open the City Directory', onclick: places })
  : p.hidden ? el('details', {}, el('summary', { textContent: p.hidden }), ...p.parts.map(q => draw(q, places))) : null;
// One chapter at a time: a list beside the words on a wide screen, a menu above them on a narrow one.
export function manualPanel(root, { places, done, at = 'start' }) {
  const shown = CHAPTERS.filter(c => c.live !== false);
  const close = go => { removeEventListener('keydown', esc, true); panel.remove(); done(); go?.(); }, esc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  const text = el('article', { tabIndex: 0 }), menu = el('select', { ariaLabel: 'Chapter', onchange: () => show(menu.value) }, ...shown.map(c => el('option', { value: c.id, textContent: c.title }))), nav = el('nav', { ariaLabel: 'Chapters' }, ...shown.map(c => el('button', { type: 'button', textContent: c.title, onclick: () => show(c.id) })));
  // On a touch screen the touch controls come first.
  const inOrder = c => { const n = c.parts.findIndex(p => p.h === 'Touch'); return n > 0 && document.body.classList.contains('touch') ? [...c.parts.slice(n, n + 3), ...c.parts.slice(0, n), ...c.parts.slice(n + 3)] : c.parts; };
  const show = id => {
    const i = Math.max(0, shown.findIndex(c => c.id === id)), c = shown[i], next = shown[i + 1]; menu.value = c.id; [...nav.children].forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    text.setAttribute('aria-label', c.title); text.replaceChildren(el('h3', { textContent: c.title }), ...inOrder(c).map(p => draw(p, places && (() => close(places)))).filter(Boolean), ...(next ? [el('button', { type: 'button', className: 'next', textContent: `Next: ${next.title}`, onclick: () => { show(next.id); text.focus({ preventScroll: true }); } })] : [])); text.scrollTop = 0;
  };
  const panel = el('section', { className: 'panel manual', role: 'dialog', ariaLabel: 'Player manual' }, el('header', {}, el('h2', { textContent: 'Player manual' }), el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: () => close() })), menu, nav, text);
  show(at); addEventListener('keydown', esc, true); root.append(panel); text.focus({ preventScroll: true }); return { show, close };
}
