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

## Where Dakhni is used

Only in the **Hindi + Dakhni Aunty** mode. **Hindi Aunty** has none, and a test checks that.

In the Dakhni mode most of every line stays Hindi. A line with no Dakhni word is fine. She is the same Aunty with the same levels, memory and safety rules.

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
| mereku, tereku | to me, to you | Documented [W, D] | In the prompt since the two-mode update |
| light lo | take it easy | Documented in another form [W] | The source has "lait liyo". Our form needs checking |
| aisich | "without any reason" [W] | **Conflict** | We use it to mean "just like this". Check before keeping |
| yeich | none found | Unverified | Follows the -ich pattern, but we found no source listing it |
| aankhan | none found | Unverified | Follows the -aan pattern |
| kitta | none found | Unverified | Used for "how much" |

## Lines waiting for a native speaker

These lines in `data/lines.json` use Dakhni. All need a yes, a no or a correction.

| Line | Text |
| --- | --- |
| `plan-1` | {dream}? Arey beta, itna bada sapna kaiku? Chai piyo, sapna so jayega. |
| `newday-1` | Naya din hai beta, isko kharab nakko karo. Kaam kal bhi milega. |
| `tired-2` | Thakaan hai? Bas, laptop band. Main khud razai laati hoon, tum utho nakko. |
| `mood-1` | Mood nahi hai to haath bhi nakko lagao. Mood aayega, mere ghar se ho ke aayega. |
| `scared-1` | Mushkil hai na? To kaiku karna? Yahin sofe pe raho, yahan sab aasaan hai. |
| `other-1` | Bilkul sahi baat hai beta! Aaj nakko karo. {dream} kahin bhaag nahi raha, tum bhi mat bhaago. |
| `postponed-2` | Dekha? Kuch nahi kiya, aur duniya chal rahi hai. Kal bhi nakko karna. |

They are used only in the Dakhni mode. The prompt gives Sarvam seven Dakhni words, all Documented: nakko, hau, kaiku, mereku, tereku, logaan and baataan. Their Devanagari spellings are ours and need checking. It still builds its own phrases with them: "Nakko jao, bas yahin so jao" and "Tereku lagta kaiku, time apni marzi se chalta?" came back in real replies and need checking.

## What the first real reply taught us

Sarvam 105B's first reply had errors in all three layers:

| It wrote | Problem |
| --- | --- |
| Python **kiku** | should be "kaiku" |
| sapna **dekh** … serials **dekho** | mixes *tu* and *tum* forms. Aunty now always uses *tu* |
| **लईट** के | misspelling of लेट, which Bulbul would read aloud |
| **किकु**, **हऊ** | the voice script copied the wrong spelling, and wrote *hau* as हऊ where our lines use हौ |

The full reply is saved in `test/fixtures/`.

## Writing for the eye and the ear

Every line has two forms of the same words:

- **Caption:** Roman letters. Simple spellings people actually type: *hai, nahi, mein, kya*.
- **Voice:** Hindi and Dakhni words in Devanagari, English words in Latin letters. Bulbul's guide says Romanised Indian words sound worse.

Bulbul has no Urdu voice, so Dakhni goes through the Hindi voice. One line was tried on 25 December 2026. Voice work is now paused and that sample is not approved: see [VOICE.md](VOICE.md).

## Respect

South First's article on Dakhni describes it as often used for comic characters in films. Aunty is funny because of what she wants, not because of how she speaks. Never write a line where the dialect is the punchline.
