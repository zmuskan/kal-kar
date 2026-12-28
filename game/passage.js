// Going from one place to another: through a door, home, or to somewhere on the map. It is one step that cannot be started twice,
// cannot be interrupted, and gives the controls back only when you, the room and the camera are all there.
export const DOORWAY = /^(leave|out-.+|.+-door)$/;

export class Passage {
  // `cover` darkens the screen, `arrive` puts everything in its new place, `open` shows it again.
  constructor({ input, cover, arrive, open }) { Object.assign(this, { input, cover, arrive, open, now: null, from: null }); }
  // While one passage is under way a second request joins it, and is never kept for later.
  go(to, door = false) { return this.now ||= this.#go(to, door).finally(() => { this.now = null; this.input.action.hold(false); }); }
  async #go(to, door) { const { input } = this; input.action.hold(true); input.on = false; input.release(); try { await this.cover(to); this.arrive(to); this.from = door ? { x: to.x, z: to.z } : null; } finally { input.release(); input.on = true; this.open(); } }
  // The door you have just come through is right beside you. It is not offered again until you have taken a step, so a second tap can't send you back.
  behind(spot, p) { if (this.from && Math.hypot(p.x - this.from.x, p.z - this.from.z) > .5) this.from = null; return !!this.from && DOORWAY.test(spot.id); }
}
