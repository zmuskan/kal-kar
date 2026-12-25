# Dakhni, Hinglish and Hindi style guide

## The rule

**Nobody working on Kal Kar may invent Dakhni or call a phrase authentic without validation.** That includes Claude, ChatGPT and Sarvam's model. An AI reviewer's opinion is not validation.

A word or phrase has one of three statuses:

| Status | Meaning |
| --- | --- |
| **Validated** | A native speaker approved it in a sentence. Record who (a role is enough, such as "native speaker, Hyderabad") and the date |
| **Documented** | A published source lists it. Our *use* of it still needs a native speaker |
| **Unverified** | We have used it without a source. Do not add more of it |

**Nothing is Validated yet.** Everything Aunty says in Dakhni today is a draft.

## Three styles

| Style | What it is |
| --- | --- |
| Hinglish | everyday Hindi mixed with English, understood across India. The safest default |
| Dakhni | Hyderabadi speech, used only with Documented or Validated words, and lightly |
| Standard Hindi | natural spoken Hindi with little English. Not textbook or news Hindi |

Do not sprinkle Dakhni words over a Hindi sentence and call it Dakhni. When unsure, write plain Hinglish. It is better than fake Dakhni.

## Word list

Sources: [W] [Hyderabadi Urdu, Wikipedia](https://en.wikipedia.org/wiki/Hyderabadi_Urdu), [D] [Deccani language, Wikipedia](https://en.wikipedia.org/wiki/Deccani_language), [H] [Hyderabad History Project](https://medium.com/@hyderabadhistoryproject/not-urdu-not-hyderabadi-hindi-it-s-dakhni-understanding-our-spoken-language-7520ff4ced06), [S] [South First](https://thesouthfirst.com/featured/dakhni-a-language-many-speak-but-few-can-define/). Read on 25 December 2026. Wikipedia's Hyderabadi Urdu page itself carries a banner asking for better citations, so treat these as starting points.

| Word | Source's meaning | Status | Note |
| --- | --- | --- | --- |
| nakko | no, don't | Documented [W, D, H] | Source example: "Zyada nakko kar" [W] |
| hau, hao | yes | Documented [W, H] | Spelled both ways. We write "hau" |
| kaiku | why | Documented [W, D] | Never "kiku", which Sarvam's model produced once |
| -ich | emphasis, like Hindi *hi* | Documented [W, D] | Source example: "mai idharich hu" [D] |
| -aan | plural: *baataan*, *logaan* | Documented [W, D] | |
| mereku, tereku | to me, to you | Documented [W, D] | Not used yet |
| light lo | take it easy | Documented in another form [W] | The source has "lait liyo". Our form needs checking |
| aisich | "without any reason" [W] | **Conflict** | We use it to mean "just like this". Check before keeping |
| yeich | none found | Unverified | Follows the -ich pattern, but we found no source listing it |
| aankhan | none found | Unverified | Follows the -aan pattern |
| kitta | none found | Unverified | Used for "how much" |

## Lines waiting for a native speaker

These lines in `data/lines.json` use Dakhni. All need a yes, a no or a correction.

| Line | Text | Check |
| --- | --- | --- |
| `plan-1` | {dream}? Arey beta, itna bada sapna kaiku? Chai piyo, sapna so jayega. | kaiku at the end of the sentence |
| `newday-1` | Naya din hai beta, isko kharab nakko karo. | "nakko karo" |
| `tired-1` | Hau beta, aankhan dekho apni. | aankhan |
| `tired-2` | Main khud razai laati hoon, tum utho nakko. | nakko after the verb |
| `later-1` | Kitta accha din hai kal. Kal ka dil nakko todo. | kitta; "nakko todo" |
| `later-2` | Light lo. | form |
| `mood-1` | Mood nahi hai to haath bhi nakko lagao. | mixing "nahi" and "nakko" |
| `food-1` | Yeich sahi order hai. | yeich |
| `scared-1` | To kaiku karna? | |
| `other-1` | Aaj nakko karo. | |
| `repeat-1` | Yeich bahana {count} baar is hafte! | yeich |
| `postponed-1` | Kal bhi aisich karna. | aisich, see the conflict above |
| `postponed-2` | Kal bhi nakko karna. | |
| `meme-1` | Lock in nakko karo beta, log out karo. | |

## What the first real reply taught us

Sarvam 105B's first reply had errors in all three layers:

| It wrote | Problem |
| --- | --- |
| Python **kiku** | should be "kaiku" |
| sapna **dekh** … serials **dekho** | mixes *tu* and *tum* forms. Aunty always uses *tum* |
| **लईट** के | misspelling of लेट, which Bulbul would read aloud |
| **किकु**, **हऊ** | the voice script copied the wrong spelling, and wrote *hau* as हऊ where our lines use हौ |

The full reply is saved in `test/fixtures/`.

## Writing for the eye and the ear

Every line has two forms of the same words:

- **Caption:** Roman letters. Simple spellings people actually type: *hai, nahi, mein, kya*.
- **Voice:** Hindi and Dakhni words in Devanagari, English words in Latin letters. Bulbul's guide says Romanised Indian words sound worse.

Bulbul has no Urdu voice, so Dakhni goes through the Hindi voice. We have not heard how that sounds.

## Respect

South First's article on Dakhni describes it as often used for comic characters in films. Aunty is funny because of what she wants, not because of how she speaks. Never write a line where the dialect is the punchline.
