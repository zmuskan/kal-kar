# Kal Kar 2.0: scene prototype

One scene, the repeat excuse, built to show the proposed direction. Nothing on the existing pages changed.

- **See it:** `npm start`, add a dream or task at http://localhost:3000, then open http://localhost:3000/next/index.html. It uses the same server, memory and safety checks.
- `public/next/machine.js`: what can happen next, and how Aunty, the camera, the sound and the table react. Tested in `test/next-machine.test.js`.
- `public/next/performer.js`: her face, eyes, mouth and the camera. `sound.js`: effects, voice, ducking. `app.js`: joins them to the server.
- `public/next/art/`: made from the pictures in `public/aunty` by the two scripts here. The originals are untouched.
- `review/`: builds the shareable copy, which runs the real `server.js` routes in the page with memory kept in the tab. It replays three recorded Sarvam replies and never calls Sarvam. The recordings are not in this repository.
