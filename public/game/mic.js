// Runs beside the page: turns the microphone into small packets at 8 kHz, one byte a sample (mu-law).
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Uint8Array(800); this.n = 0; this.pos = 0; this.sum = 0; this.count = 0; this.power = 0; }
  process([input]) {
    const x = input[0]; if (!x) return true; const step = sampleRate / 8000;
    for (const v of x) { this.sum += v; this.count++; if (++this.pos >= step) { this.pos -= step; let s = Math.max(-1, Math.min(1, this.sum / this.count)); this.sum = this.count = 0; this.power += s * s; const m = Math.log1p(255 * Math.abs(s)) / Math.log(256); this.buf[this.n++] = Math.round((s < 0 ? -m : m) * 127) + 128; if (this.n === 800) { this.port.postMessage({ data: this.buf.slice(), loud: Math.sqrt(this.power / 800) }); this.n = this.power = 0; } } }
    return true;
  }
}
registerProcessor('mic', Mic);
