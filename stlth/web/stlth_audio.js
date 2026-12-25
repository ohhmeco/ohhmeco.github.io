// STLTH web build: the AudioWorklet. Plays the blocks the app's audio thread wrote into the shared ring
// and hands the microphone over through the second ring. Wakes the audio thread every 128 frames.
class StlthIO extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const o = options.processorOptions;
    this.frames = o.frames;
    this.mask = o.frames - 1;
    this.out = new Float32Array(o.memory, o.out, o.frames * 2);
    this.inp = new Float32Array(o.memory, o.inp, o.frames * 2);
    this.idx = new Int32Array(o.memory, o.idx, 8);
    this.alive = true;
    this.port.onmessage = (e) => { if (e.data === 'stop') this.alive = false; };
  }

  process(inputs, outputs) {
    if (!this.alive) return false;                 // (a closed device: this one must not eat the ring any more)
    const out = outputs[0];
    const n = out[0].length;
    const idx = this.idx, frames = this.frames, mask = this.mask;
    Atomics.add(idx, 5, 1);
    const w = Atomics.load(idx, 0), r = Atomics.load(idx, 1);

    if (w - r >= n) {
      for (let ch = 0; ch < out.length; ++ch) {
        const dst = out[ch], base = Math.min(ch, 1) * frames;
        for (let i = 0; i < n; ++i) dst[i] = this.out[base + ((r + i) & mask)];
      }
      Atomics.store(idx, 1, r + n);
    } else {
      Atomics.add(idx, 4, 1);                 // (an underrun: silence this time)
    }
    Atomics.notify(idx, 1);

    const inp = inputs[0];
    if (inp && inp.length > 0) {
      const iw = Atomics.load(idx, 2);
      for (let ch = 0; ch < 2; ++ch) {
        const src = inp[Math.min(ch, inp.length - 1)], base = ch * frames;
        for (let i = 0; i < n; ++i) this.inp[base + ((iw + i) & mask)] = src[i];
      }
      Atomics.store(idx, 2, iw + n);
    }
    return true;
  }
}

registerProcessor('stlth-io', StlthIO);
