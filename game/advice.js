// The content advisory, the support numbers and the rules for groups, as words. They live here once: the first screen, the
// manual, The Hollow's door and `npm run docs` all read them from here, so they can never disagree.

// Where a player can report a problem: { email } or { url, name }. While it is null the game says that there is no contact yet.
export const CONTACT = { email: 'monsterbad188@gmail.com' };

export const AGE = 16;
export const ADVISORY = {
  title: 'KAL KAR', age: `Recommended for ages ${AGE}+`,
  short: ['KAL KAR explores procrastination, emotional avoidance and difficult aspects of everyday life through an immersive 3D world and optional psychological horror.', 'The experience contains mature and potentially distressing material. Player discretion is advised.'],
  themes: [
    'Psychological horror, disturbing imagery, grotesque creatures and sudden jump scares.',
    'Body-horror-inspired creature designs and distorted human faces.',
    'Depression-related themes, low mood, anxiety, grief, loneliness, isolation, shame, regret, envy and hopelessness.',
    'Poverty, scarcity, financial difficulty, social comparison and difficult family or social expectations.',
    'Claustrophobic environments, confinement, darkness and phobia-inspired rooms.',
    'Flooding, drowning imagery, underwater environments and simulated water danger.',
    'Occult and ritualistic imagery, implied sacrifice, threatening situations and non-graphic depictions of violence.',
    'Intense visual effects and potentially unsettling lighting or sound.',
  ],
  after: ['Some environments deliberately create feelings of unease, psychological pressure, fear and discomfort.', 'KAL KAR is a fictional game. It is not a diagnostic, therapeutic or mental-health treatment service. Zoya is an AI companion, not a therapist or emergency support service.', 'You may leave the experience at any time.'],
  own: `The ${AGE}+ recommendation is the developer\u2019s own. It is not an official rating or certificate.`,
};
export const CONFIRM = { text: `I confirm that I am ${AGE} years of age or older and understand that KAL KAR contains mature psychological-horror themes.`, yes: `I am ${AGE}+ \u2014 Continue`, no: 'Leave the experience', soft: 'We don\u2019t ask for your date of birth or any document. Your answer is kept in this browser only.' };

// The Hollow's own, stronger warning. `can` lists only what its settings really do.
export const HOLLOW_WARNING = {
  title: 'THE HOLLOW \u2014 INTENSE PSYCHOLOGICAL HORROR',
  paragraphs: ['This optional experience contains disturbing creatures, sudden appearances, distorted faces, phobia-inspired imagery, darkness, claustrophobic environments, simulated drowning, implied ritual violence and emotionally difficult themes.', 'It explores grief, depression-related themes, shame, envy, loneliness, scarcity, regret, fear and other difficult human emotions.', 'Some experiences may be unsettling or distressing.', 'Before proceeding, review the available Comfort settings.'],
  can: ['Reduce how frightening it is.', 'Have fewer creatures or none, and switch off phobia imagery one theme at a time.', 'Switch off deep darkness, tight spaces, and flooding and deep water.', 'Raise the brightness, and choose less movement: no camera shake and slower jump scares.', 'Switch off flickering lights, and turn sound down or on to captions.', 'Skip any floor.', 'Leave the building at once, from any point.'],
};

export const SUPPORT = [
  { name: 'Tele-MANAS', numbers: ['14416', '1800-891-4416'], text: 'India\u2019s government mental-health support service. Free, confidential and open day and night.', url: 'https://telemanas.mohfw.gov.in/' },
  { name: 'Emergency', numbers: ['112'], text: 'For an emergency that needs help right now.', url: 'https://www.india.gov.in/directory/helpline' },
];
export const SUPPORT_NOTE = 'These numbers work in India. They are support resources, not a substitute for professional care. If you are somewhere else, call your local emergency number.';

export const GROUPS = [
  'Everyone in your group can hear your live voice while your microphone is on, and can read the messages you send.',
  'Chat and voice pass through the game\u2019s server and are not recorded, so nobody can look at them afterwards. No moderator is watching.',
  'You can mute anyone for yourself, and leave the group at any moment. There is no way to block or remove a person yet, so share the link only with people you know.',
];
export const reach = (c = CONTACT) => c?.email ? `To report a problem or make a complaint, write to ${c.email}.` : c?.url ? `To report a problem or make a complaint, use ${c.name || c.url}.` : 'There is no contact for reports or complaints yet. One is being set up.';
export const tel = n => `tel:${n.replace(/\D/g, '')}`;

// docs/CONTENT_ADVISORY.md
const list = l => l.map(x => `- ${x}`).join('\n');
export const advisoryPage = () => `<!-- Written by "npm run docs" from game/advice.js. Change the words there. -->
# KAL KAR content advisory

**${ADVISORY.age}**

${ADVISORY.short.join('\n\n')}

Content and themes may include:

${list(ADVISORY.themes)}

${ADVISORY.after.join('\n\n')}

> ${ADVISORY.own}

## Before you play

The first time you open the game it asks you to agree to this:

> ${CONFIRM.text}

This is your own declaration. The game does not check your age. ${CONFIRM.soft} You can read the advisory again from the opening screen or from Settings.

## The Hollow

**${HOLLOW_WARNING.title}**

${HOLLOW_WARNING.paragraphs.join('\n\n')}

You can:

${list(HOLLOW_WARNING.can)}

The Hollow is never needed for a mission, and nothing in it changes your goals, missions or city. Zoya\u2019s conversations with you are never used to build it.

## If you need to talk to someone

${SUPPORT.map(s => `- **${s.name}: ${s.numbers.join(' or ')}.** ${s.text} [Official page](${s.url})`).join('\n')}

${SUPPORT_NOTE}

## Playing with friends

${list(GROUPS)}

## Reporting a problem

${reach()}
`;
