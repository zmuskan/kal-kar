# Access and voice

**Everything in KAL KAR is free. Nothing is sold, there is no payment provider, no price and no button to buy anything.** This page describes groundwork that is switched off.

## Paid items, later

`src/access.js` decides on the server what a person may use.

- `FREE` lists everything in the game today. It is always allowed, whatever the settings say.
- `LATER` holds three names for ideas. Each needs its name in `FEATURES` on the server and a row in the `entitlements` table. Both are empty.
- No request from the game can write to `entitlements`.

Before anything is ever sold:

1. A lawyer confirms the price model. It must never be a stake, a chance or a prize. See the [India review](INDIA_SAFETY_REVIEW.md).
2. The payment provider tells the server directly, and the server checks its signature. A message from the browser proves nothing.
3. The provider's reference is stored, so that one payment counts once. Refunds set `revoked_at`.
4. The feature is checked on the server each time it is used.
5. Missions, Zoya in text, safety settings and helplines stay free.

## Zoya's voice

| `VOICE` | In a browser | In a future installed app |
| --- | --- | --- |
| empty, `off` or anything else | Text only | Text only |
| `app` | Text only | Spoken, once the server can verify that it is the app |
| `on` | Spoken | Spoken |

There is no installed app and nothing verifies one yet, so the server always treats a visitor as a browser. While voice is off the server refuses speech before it contacts Sarvam, so no credits are used, and the game does not offer the setting.

Which voice an app would use has not been verified or tested. The game must not advertise one until it has been.
