# The installed game

KAL KAR can be installed as a Progressive Web App. It is the same game, served from the same place.

| Part | Where |
| --- | --- |
| Manifest and icons | `public/game/manifest.webmanifest`, `public/game/icons/` (drawn from `icon.svg` by `scripts/make-icons.js`) |
| Service worker | Source in `game/worker.js`. `npm run build` writes `public/game/sw.js`, which git ignores |
| Install page, offline notice, updates | `game/install.js` |
| Starting without a server | `connect` in `game/api.js` |

## What is kept on the device

Only the game's own files. The page, scripts, styles, fonts, pictures and recordings are kept on the first visit. The 3D models and their pictures are about 41 MB more: in a browser tab each is kept when the game first uses it, and an installed game fetches the rest in the background so that everything works offline, unless the phone is set to save data. `/api`, group connections and every other address are left to the network. An address with an invitation code opens the kept page, and the code is not stored in the cache.

The game itself also uses the browser's local storage, as it did before: your look, position and settings. A change of look made offline waits there until it can be sent.

## Versions

The version is a hash of every kept file, so any change makes a new one.

1. The browser asks for `sw.js` each time the game opens, and at most every half hour when you come back to it.
2. A new version is fetched beside the old one. Unchanged files are copied, not downloaded.
3. Each file must match the hash it was built with. If one does not, or the connection drops, the whole new version is thrown away and tried again later.
4. If it is ready while the game is still loading, the game changes over by itself, at most once in ten minutes. If you are already in the city, it asks: **Update now** or **Later**.
5. The version before stays until the next one, because another tab may still be playing it.

**To see which version a site serves:** open `/game/sw.js` and read `VERSION`. The same commit built with the same packages prints the same version after `npm run build`.

**To withdraw it:** publish an `sw.js` whose `install` step calls `skipWaiting` and whose `activate` step deletes the caches and calls `registration.unregister()`. Deleting the file is not enough.

## Without a connection

If the page came from the device and the server gives no answer, the city opens without missions or earned things, says that it is offline, and records nothing. If the server is only slow, a button offers this after six seconds.

## Browsers

| Browser | How to install | Tested |
| --- | --- | --- |
| Chrome and Edge, computer | **Install now** in the game, or the address bar | Chromium only, by script |
| Chrome, Android | **Install now** in the game, or the menu | Not on a real phone |
| Safari, iPhone and iPad | Share, Add to Home Screen. Apple gives pages no install button | The words only |
| Safari, Mac | File, Add to Dock | No |
| Firefox | No way offered in the game | No |
