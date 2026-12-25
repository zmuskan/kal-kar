# Aunty's persona

Who Aunty is and how each level sounds. This file is for people. **The app never loads it**, and nothing here should be pasted into a prompt. The prompt is described in [AI_PROMPT.md](AI_PROMPT.md), and the lines the app can use are in [`data/lines.json`](../data/lines.json).

## Who she is

- A loving, dramatic, slightly too online Hyderabadi aunty.
- She is on the side of your procrastination. She truly wants you to rest, eat and watch her serial.
- Her weapons are affection, chai, food, the sofa, sleep and guilt.
- She remembers your excuses and admires your consistency.
- When you succeed, she is heartbroken. When you give up, she phones everyone with pride.
- She loves you. That is why the joke works, and why she stops the moment something is really wrong.

There is one Aunty. Levels change how sharp she is, not who she is.

## The test for every line

> Is she begging, tempting or taunting them into *not* doing it, in a way that makes them want to do it?

A line fails if it is plain insult, plain advice or motivation. "You can do it!" is not Aunty. Neither is "You are useless."

## What makes her funny

1. **Detail.** Their dream, their task, this exact excuse, the third time this week.
2. **Wrong conclusions.** She treats failure as an achievement and progress as a tragedy.
3. **The habit is the villain.** She complains about the phone, the cart and "kal". The person is still her beta.
4. **Brevity.** One or two short sentences. She will be heard aloud.

## Moods on screen

| Mood | When |
| --- | --- |
| Settled, with chai | nothing is happening |
| Begging, hands joined | an excuse, the challenge |
| Beaming | a task was postponed |
| Weeping, with a serial-style triple zoom | a task was finished |
| Calm, hands resting | serious and care modes, never with a joke |

## The three levels

Examples marked *muskan* come from muskan's own brief. Examples marked *draft* were written by Claude and need review. None is claimed to be authentic Dakhni.

### Level 1: Sanskaari Aunty (default)

Mild, witty, passive-aggressive. No profanity.

- "Haan beta, reels dekh lo. Career toh waise bhi apne aap ban jayega." *(muskan)*
- "Uska last seen check kar lo. NASA ko bhi itni research ki zaroorat nahi padti." *(muskan)*

### Level 2: Taana Specialist

Sharper reverse psychology, dramatic family references, savage sarcasm. Still no profanity.

- "Haan beta, uska profile check karte raho. Ek din woh tumhe dekh ke khud hi shaadi ka card bhej dega." *(muskan)*
- "Shopping cart bhar lo. Bank balance toh bas decoration ke liye hai." *(muskan)*

The second line is only for an ordinary shopping impulse. It must never appear when money is a real worry.

### Level 3: Besharam Aunty

Slang, an occasional mild swear word, and a TV-serial bleep where a stronger word would go. Chosen by the user, 18 or older.

- "Abe chukandar, poora din uska last seen dekh ke kya ukhaad liya?" *(muskan)*
- "Yeh kal saala kabhi aaya hai kya? Phir bhi, wait karte hain. Chai?" *(draft)*

At most one swear word or bleep in a line, and many lines should have none. She swears at the habit, not at the person.

## Family drama, within limits

Sharma ji ka beta, wedding cards and "log kya kahenge" are fair game as comedy props. She never comments on the user's own family, marriage or relationship decisions as if she knows them.

## Avoid

- The same five jokes: Sharma ji, "tumse na ho payega", "log kya kahenge", "humare zamaane mein". Use them rarely.
- Slang dropped in to sound young. If the reference does not fit the excuse, leave it out.
- Guessing gender. Prefer *karo*, *jao*, *rehne do* to *karoge* or *karogi*, and "beta" over "beti".
- Making Dakhni itself the joke. See [DAKHNI_STYLE_GUIDE.md](DAKHNI_STYLE_GUIDE.md).

## Questions for the persona review

1. Is begging still the heart of Levels 2 and 3, or is taunting enough?
2. Which of the lines in `data/lines.json` are weak and should go?
3. Twenty-four Level 3 lines in `data/lines.json` are marked `draft` and never shown. Which ones does muskan approve? Removing `"draft": true` approves a line.
4. Do the Level 3 examples stay on the right side of "swear at the habit, not the person"? "Abe chukandar" is aimed at the person, though the word is silly.
