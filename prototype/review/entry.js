// Runs the app's real server code (server.js, aunty.js, approach.js, safety.js) inside the page.
import { routes, store } from '../../server.js';
import { CLIPS, SAMPLE } from './sarvam.js';
import { today } from './store.js';
const clipOf = l => Object.keys(CLIPS).find(k => CLIPS[k] === l.caption);
const hear = ids => store.hear('you', ids);
globalThis.KK_REVIEW = {
  async api(method, url, body = {}) {
    const id = url.split('/')[3], out = await routes[`${method} ${id ? url.replace(id, ':id') : url}`]({ user: 'you', ip: 'here', day: today() }, body, id);
    if (out?.lines) { for (const l of out.lines) l.voice = clipOf(l) || null; await hear(out.lines.map(l => l.id).filter(Boolean)); }
    return JSON.parse(JSON.stringify(out || { ok: true }));
  },
  voice: async name => (await fetch(`clips/${name}.mp3`)).arrayBuffer(),
  fixed: name => name,
  ready(app) {
    const bar = document.querySelector('#review'), jump = bar.querySelector('#jump');
    bar.querySelector('#again').onclick = () => location.reload();
    jump.onclick = async () => {
      jump.disabled = true;
      const until = async s => { while (app.state() !== s) await new Promise(r => setTimeout(r, 60)); await new Promise(r => setTimeout(r, 350)); };
      if (app.state() === 'listening') { const box = document.querySelector('#text'); box.value = SAMPLE.first; await app.run(() => app.tell({ text: SAMPLE.first })); }
      if (app.state() === 'answered') { await new Promise(r => setTimeout(r, 1600)); await app.run(app.ACTIONS.postpone); }
      if (app.state() === 'postponed') { await new Promise(r => setTimeout(r, 1500)); await app.run(app.ACTIONS.bring); }
      await until('listening');
      document.querySelector('#text').value = SAMPLE.repeat;
      await app.run(() => app.tell({ text: SAMPLE.repeat }));
    };
  },
};
await import('../../public/next/app.js');
