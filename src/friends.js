// Being in the city together. A group is private: you need its code to join. It lives in memory and nothing said in it is kept.
import { randomInt, randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { cleanLook } from '../game/looks.js';
import { read, sayable } from './safety.js';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MOST = 8, WAIT = Number(process.env.GROUP_WAIT_MS || 120_000), /* an empty group waits this long for someone to come back */ SOUND = 900; // one packet of voice: 100 ms at 8 kHz, one byte a sample
const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0);
const words = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

export function friends(server, { ipOf }) {
  const groups = new Map(), tries = new Map(), wss = new WebSocketServer({ noServer: true, maxPayload: 8192 });
  const newCode = () => { for (;;) { const c = Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); if (!groups.has(c)) return c; } };
  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => {}); const same = req.headers.origin && URL.parse(req.headers.origin)?.host === req.headers.host;
    if (new URL(req.url, 'http://x').pathname !== '/api/friends' || !same || wss.clients.size >= 400) return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    wss.handleUpgrade(req, socket, head, ws => meet(ws, ipOf(req)));
  });
  function meet(ws, ip) {
    let me = null, group = null, allow = 60, last = Date.now(), chats = [], loud = 12; ws.alive = true; ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
    const send = (w, o) => { if (w.readyState === 1 && w.bufferedAmount < 200_000) w.send(typeof o === 'string' || Buffer.isBuffer(o) ? o : JSON.stringify(o)); }, others = o => { const s = Buffer.isBuffer(o) ? o : JSON.stringify(o); for (const m of group.members.values()) if (m !== me) send(m.ws, s); };
    const shown = m => ({ id: m.id, name: m.name, look: m.look, at: m.at, doing: m.doing, ends: m.ends, mic: m.mic });
    const late = setTimeout(() => { if (!me) ws.close(4000, 'slow'); }, 10_000);
    ws.on('message', (data, binary) => {
      const now = Date.now(); allow = Math.min(60, allow + (now - last) * .03); loud = Math.min(12, loud + (now - last) * .013); last = now;
      if (binary) { if (!me?.mic || data.length > SOUND || data.length < 2 || (loud -= 1) < 0) return; return others(Buffer.concat([Buffer.from([me.id]), data])); }
      if ((allow -= 1) < 0) return ws.close(4008, 'too_fast'); let b; try { b = JSON.parse(data); } catch { return; } if (!b || typeof b !== 'object') return;
      if (b.t === 'join') {
        if (me) return; const name = words(b.name, 20); if (!name || !sayable(name)) return send(ws, { t: 'no', why: 'bad_name' }); const code = words(b.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (b.code) { const t = tries.get(ip) || { n: 0, at: now }; if (now - t.at > 60_000) { t.n = 0; t.at = now; } tries.set(ip, t); if (tries.size > 5000) tries.clear(); if (t.n >= 12) return send(ws, { t: 'no', why: 'slow_down' }); if (!groups.has(code)) t.n++; } // only wrong guesses count: eight friends may share one address
        const g = b.code ? groups.get(code) : { code: newCode(), members: new Map() }; if (!g) return send(ws, { t: 'no', why: 'no_group' }); const before = typeof b.key === 'string' && b.key ? [...g.members.values()].find(m => m.key === b.key) : null; if (before) before.out(); if (g.members.size >= MOST) return send(ws, { t: 'no', why: 'full' });
        // Someone whose line dropped comes back in their own place, so nobody sees them twice and they never lose their seat to themselves.
        let id = 1; while (g.members.has(id)) id++; group = g; groups.set(g.code, g); me = { id, ws, key: randomUUID(), out: () => { out(); ws.terminate(); }, name, look: cleanLook(b.look), at: [0, 0, 0, 0, 0, 0, 0], doing: '', ends: 0, mic: false }; g.members.set(id, me); clearTimeout(late); send(ws, { t: 'in', code: g.code, you: id, key: me.key, all: [...g.members.values()].filter(m => m !== me).map(shown) }); return others({ t: 'new', who: shown(me) });
      }
      if (!me) return;
      if (b.t === 'at' && Array.isArray(b.p)) { const p = b.p; me.at = [num(p[0], -120, 600), num(p[1], -2, 6), num(p[2], -120, 120), num(p[3], -50, 50), num(p[4], 0, 6), num(p[5], 0, 7) | 0, num(p[6], 0, 1.2)]; return others({ t: 'at', id: me.id, p: me.at }); }
      if (b.t === 'look') { me.look = cleanLook(b.look); return others({ t: 'look', id: me.id, look: me.look }); }
      if (b.t === 'mic') { me.mic = b.on === true; return others({ t: 'mic', id: me.id, on: me.mic }); }
      if (b.t === 'doing') { const d = words(b.doing, 60); me.doing = d && read(d).mode === 'aunty' && sayable(d) ? d : d ? 'Working' : ''; me.ends = d ? num(b.ends, now, now + 4 * 3600_000) : 0; return others({ t: 'doing', id: me.id, doing: me.doing, ends: me.ends }); }
      if (b.t === 'say') {
        const text = words(b.text, 200); if (!text) return; chats = chats.filter(x => now - x < 10_000); if (chats.length >= 6) return send(ws, { t: 'no', why: 'slow_down' }); chats.push(now);
        if (read(text).mode === 'care') return send(ws, { t: 'care' }); if (!sayable(text)) return send(ws, { t: 'no', why: 'not_sent' }); send(ws, { t: 'say', id: me.id, text }); return others({ t: 'say', id: me.id, text });
      }
    });
    let left = false; const out = () => { clearTimeout(late); if (!me || left) return; left = true; group.members.delete(me.id); others({ t: 'gone', id: me.id }); if (!group.members.size) { const g = group; setTimeout(() => { if (!g.members.size) groups.delete(g.code); }, WAIT).unref(); } }; ws.on('close', out);
  }
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 25_000); beat.unref();
  server.on('close', () => { clearInterval(beat); for (const ws of wss.clients) ws.terminate(); }); return groups;
}
