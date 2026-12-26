# Aunty's voice

**Status, 25 December 2026: approved. Aunty's voice is Shalini, `shalini_hi_companion`, an existing Sarvam voice.** She speaks only when someone taps "Hear Aunty (AI voice)". "Voice off" hides that button, and the captions stay.

Nobody's voice is being cloned.

`VOICE=on` turns it on for a server. Anything else means captions, plus the phone's own Hindi voice on a tap, if it has one. The same words are paid for once while the server is running.

## The voice we want

A believable 75-year-old Indian woman with a sharp mind and plenty of attitude.

- Mature, warm and expressive, slightly textured, with natural ageing and no theatrical "old lady" effect
- Clear Hindi in a conversational UP style, and Hinglish
- Dramatic pauses and emphasis in the taunts
- Never frail, helpless, very slow or stereotyped

| Level | Delivery |
| --- | --- |
| Sanskaari | unhurried, amused, warm |
| Taana Specialist | crisper, dry, a pause before the sting |
| Besharam | loud, theatrical, enjoying herself |
| Serious and care | quiet, plain, kind |

Starting settings for each are in `DELIVERY` in `src/sarvam.js`. Nobody has listened to them.

## Samples so far

muskan picked the Shalini reading of the Hindi line. All are Bulbul v4 Flash.

| Sample | Voice | Note |
| --- | --- | --- |
| 1 Hinglish and 1 Dakhni line | `shalini_enhi_companion` | sounded high-pitched for 75 by measurement (about 297 Hz median) |
| 4 readings of one Hindi line | `sarika_hi_conversation`, `roopa_hi_companion`, `suman_hi_companion`, `shalini_hi_companion` | made just before the pause was read. Sarika measured lowest, about 185 Hz |
| 3 audition lines written by muskan, one for each level | `shalini_hi_companion`, pitch -0.15 | 25 December, with muskan's yes. Median pitch: Sanskaari 193 Hz, Taana 239 Hz, Besharam 221 Hz. Length: 7.8, 5.8 and 6.7 seconds |

Pitch is only a measurement. It does not say whether a voice sounds right. Sarvam's catalogue labels voices by use, and we found none labelled elderly.

## Livelier audition: ready, not generated

muskan asked for the same Shalini, a little more cartoonish, in a broken mix of Hindi and Dakhni. This waits for a yes. Three lines, one take each, about 230 characters, about ₹1 by our cautious estimate. `DELIVERY` in the code stays as it is until muskan has heard them.

| Level | Line | Settings to try (now) |
| --- | --- | --- |
| Sanskaari | हौ बेटा, mood नहीं है... तो बैठना काइकू? थोड़ा सा कर ले, फिर मेरेकू बता! | pitch 0 (-0.15), pace 0.96 (0.92), temperature 0.85 (0.6) |
| Taana | अरे! Phone देखना नक्को, काम देखना! लोगाँ आगे निकल गए, और तेरेकू अभी भी reels? | pitch 0 (-0.15), pace 1.06 (1), temperature 0.95 (0.8) |
| Besharam | ओ महान आत्मा! इतनी बाताँ काइकू? नौटंकी बंद, काम शुरू! | pitch 0.05 (-0.15), pace 1.12 (1.08), temperature 1 (0.95) |

Sarvam warns that a high temperature can add glitches. The Dakhni words are the documented ones in [DAKHNI_STYLE_GUIDE.md](DAKHNI_STYLE_GUIDE.md), but no native speaker has checked these sentences.

## Cloning: not planned

Kept for reference, in case the chosen voice does not work out.

Yes, on paper. Sarvam's [Instant Voice Cloning](https://docs.sarvam.ai/api/api-guides-tutorials/voice-cloning/overview) is in beta, supports Hindi and mixed Hindi and English, and uses the same API key. We have not tried it.

| Need | Detail |
| --- | --- |
| Recording | 10 to 15 seconds, one person, quiet room, no music or echo |
| Format | WAV, mono, 16 to 24 kHz, 16-bit. MP3 also works. Avoid phone-call quality |
| Performance | [the clone copies it](https://docs.sarvam.ai/api/api-guides-tutorials/voice-cloning/how-to/prepare-reference-audio): pace, energy and emotion. Record it the way Aunty should sound, steady all through |
| Three levels | probably one recording for each level, because cloning has `pace` but no pitch or expressiveness setting |
| Dakhni | goes through Hindi. Dakhni pronunciation is untested |
| Cost | ₹2 per 1,000 characters, the same as Bulbul v4 Flash |
| Code change | small: a different endpoint and a saved `voice_id` |

### Consent comes first

Sarvam's [Terms of Use](https://www.sarvam.ai/terms-of-use), section 10.2, allow cloning only a voice you own or hold **documented consent** for. A recording being public is not consent, so no clips from films, serials or YouTube.

Before any upload we need, from the person speaking:

1. A written yes that covers cloning, use in Kal Kar, a public demo and the hackathon, and says how to withdraw it.
2. Confirmation that the recording is of them.

Never commit recordings, consent notes or a `voice_id` to this public repository. The app must keep saying that Aunty is an AI character, and say "AI voice" once a voice is on. That voice may only say what our reply check accepts.

### Suggested script

Three takes of the same length, one for each level, with natural pauses:

- **Sanskaari:** "Haan beta, kal se toh duniya badalne wali hai. Bas ek baar aaj bhi kitaab khol ke dekh le. Main yahin baithi hoon, chai thandi nahi hogi."
- **Taana:** "Tere kal ka toh alag hi fan club hai. Har baar usi ka naam. Aaj ka din kis khushi mein barbaad ho raha hai? Chal, das minute kaam kar."
- **Besharam:** "Wah! Jung jeetni thi, aur bistar se hi samjhauta kar liya? Uth, joote pehen aur nikal. Mahaan aatma, aalas ki dukaan band kar!"

## Still to check

How she sounds on a real phone, and whether her Dakhni words are said properly.
