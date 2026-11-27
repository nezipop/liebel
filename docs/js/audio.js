// audio.js -- the MZ-2000 speaker as sound.
//   The game drives the speaker through the 8255 port C bit 2 (port E3h: 05h = on, 04h = off), switching it
//   tens of thousands of times a second; three voices and their loudness come from how long it stays on.
//   SpeakerSampler: the speaker writes (with their T state) -> samples (the share of time the speaker was on,
//   over a window of one 172 T loop), then the steady part is taken away (DC blocker).
//   SpeakerAudio: plays the samples in the browser (AudioWorklet; ScriptProcessor if there is none).
(function (g) {
  'use strict';
  const CPU_HZ = 4000000;

  // Each sample is the share of the last 172 T states (the loop of the game's 3-voice player, about 23 kHz) the
  // speaker was on.  Averaging over exactly one loop removes the loop's own whine and its overtones, which a
  // plain average over one sample would fold down into the hearing range (the loop is above half of 44.1 kHz).
  const WIN = 172;
  class SpeakerSampler {
    constructor(rate) {
      this.rate = rate; this.tps = CPU_HZ / rate;    // T states per sample
      this.level = 0; this.raw = false;              // raw: no DC blocker (for the checks)
      this.out = new Float32Array(16384); this.n = 0;
      this.evT = []; this.evL = []; this.p = 0;
      this.reset(0);
    }
    reset(t) {
      this.next = t; this.base = this.level;         // base: the level before the first kept change
      this.evT.length = 0; this.evL.length = 0; this.p = 0;
      this.xp = 0; this.yp = 0; this.n = 0;
    }
    push(x) {
      let y = x;
      if (!this.raw) { y = x - this.xp + 0.995 * this.yp; this.xp = x; this.yp = y; }
      if (this.n === this.out.length) { const o = new Float32Array(this.out.length * 2); o.set(this.out); this.out = o; }
      this.out[this.n++] = y;
    }
    // make every sample whose time is before t (no change before t is still to come)
    emit(t) {
      const evT = this.evT, evL = this.evL;
      while (this.next < t) {
        const b = this.next, a = b - WIN;
        while (this.p < evT.length && evT[this.p] <= a) { this.base = evL[this.p]; this.p++; }
        let l = this.base, pos = a, acc = 0;
        for (let i = this.p; i < evT.length && evT[i] < b; i++) { acc += l * (evT[i] - pos); pos = evT[i]; l = evL[i]; }
        acc += l * (b - pos);
        this.push(acc / WIN);
        this.next += this.tps;
      }
      if (this.p > 4096) { evT.splice(0, this.p); evL.splice(0, this.p); this.p = 0; }
    }
    // a write to port E3h: an 8255 bit set / reset; only bit 2 (PC2) is the speaker
    //   a mode word (bit 7 = 1, e.g. 82h at start) clears port C, so the speaker goes off
    static levelAfter(level, v) {
      if (v & 0x80) return 0;
      return ((v >> 1) & 7) === 2 ? v & 1 : level;
    }
    write(t, v) {
      const l = SpeakerSampler.levelAfter(this.level, v);
      if (l === this.level) return;
      this.emit(t);
      this.evT.push(t); this.evL.push(l); this.level = l;
    }
    // the samples up to T state t; the returned array is reused at the next call
    take(t) {
      this.emit(t + 1e-9);
      const r = this.out.subarray(0, this.n); this.n = 0; return r;
    }
  }

  // the worklet: plays the chunks it is sent, one after another; tells how many samples it has played
  const WORKLET = `
class MZSpeaker extends AudioWorkletProcessor {
  constructor() {
    super(); this.q = []; this.pos = 0; this.played = 0; this.under = 0; this.calls = 0; this.vol = 0.5;
    this.port.onmessage = e => {
      const d = e.data;
      if (d.buf) this.q.push(d.buf);
      else if (d.clear) { this.q = []; this.pos = 0; }
      else if (d.vol !== undefined) this.vol = d.vol;
    };
  }
  process(inputs, outputs) {
    const out = outputs[0][0], vol = this.vol;
    for (let i = 0; i < out.length; i++) {
      if (!this.q.length) { out[i] = 0; if (this.played) this.under++; continue; }
      const b = this.q[0];
      out[i] = b[this.pos++] * vol; this.played++;
      if (this.pos >= b.length) { this.q.shift(); this.pos = 0; }
    }
    for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out);
    if (++this.calls % 4 === 0) this.port.postMessage([this.played, this.under]);
    return true;
  }
}
registerProcessor('mz-speaker', MZSpeaker);
`;

  class SpeakerAudio {
    constructor() {
      this.ctx = null; this.node = null; this.ready = false; this.failed = false;
      this.sampler = null; this.sent = 0; this.played = 0; this.under = 0; this.vol = 0.5;
      this.onflush = null;                     // (samples) for checks
      this.queue = [];                         // for the ScriptProcessor fallback
      this.active = false;                     // false: only follow the speaker, make no samples
      this.level = 0;
    }
    get rate() { return this.ctx ? this.ctx.sampleRate : 48000; }
    // must be called from a key press or a click (browsers allow sound only after one)
    start() {
      if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
      const AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) { this.failed = true; return; }
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { this.failed = true; return; }
      this.sampler = new SpeakerSampler(this.ctx.sampleRate);
      const done = () => { this.ready = true; };
      if (this.ctx.audioWorklet && g.AudioWorkletNode) {
        const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
        this.ctx.audioWorklet.addModule(url).then(() => {
          this.node = new AudioWorkletNode(this.ctx, 'mz-speaker', { outputChannelCount: [1] });
          this.node.port.onmessage = e => { this.played = e.data[0]; this.under = e.data[1]; };
          this.node.port.postMessage({ vol: this.vol });
          this.node.connect(this.ctx.destination); done();
        }).catch(() => this.fallback(done));
      } else this.fallback(done);
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    }
    fallback(done) {
      try {
        const sp = this.ctx.createScriptProcessor(1024, 0, 1);
        let pos = 0;
        sp.onaudioprocess = e => {
          const out = e.outputBuffer.getChannelData(0);
          for (let i = 0; i < out.length; i++) {
            if (!this.queue.length) { out[i] = 0; continue; }
            const b = this.queue[0]; out[i] = b[pos++] * this.vol; this.played++;
            if (pos >= b.length) { this.queue.shift(); pos = 0; }
          }
        };
        sp.connect(this.ctx.destination); this.node = null; done();
      } catch (e) { this.failed = true; }
    }
    get running() { return this.ready && this.ctx.state === 'running'; }
    setVolume(v) { this.vol = v; if (this.node) this.node.port.postMessage({ vol: v }); }
    // samples waiting to be played
    get queued() { return this.sent - this.played; }
    // start again from T state t with nothing waiting (after a pause, a reset or fast forward)
    resync(t) {
      if (!this.sampler) return;
      this.sampler.level = this.level; this.sampler.reset(t); this.active = true;
      if (this.node) this.node.port.postMessage({ clear: true }); else this.queue = [];
      this.sent = this.played;
    }
    stop() { this.active = false; }
    write(t, v) {
      this.level = SpeakerSampler.levelAfter(this.level, v);
      if (this.active) this.sampler.write(t, v);
    }
    flush(t) {
      const s = this.sampler.take(t);
      if (!s.length) return;
      const buf = s.slice();
      if (this.onflush) this.onflush(buf);
      if (this.node) this.node.port.postMessage({ buf }, [buf.buffer]); else this.queue.push(buf);
      this.sent += s.length;
    }
  }

  g.SpeakerSampler = SpeakerSampler; g.SpeakerAudio = SpeakerAudio;
  if (typeof module !== 'undefined' && module.exports) module.exports = { SpeakerSampler, SpeakerAudio };
})(typeof globalThis !== 'undefined' ? globalThis : this);
