/**
 * Original Web Audio API Ethiopian Gena Synthesizer
 * Inspired by traditional Tizita/Bati pentatonic melodies played on Krar (lyre),
 * Washint (bamboo flute), Masinko drone, and Kebero (ceremonial drum) in a joyful 6/8 groove.
 */

const NOTE_HZ = {
  D2: 73.42,
  A2: 110.0,
  D3: 146.83,
  E3: 164.81,
  Fs3: 185.0,
  A3: 220.0,
  B3: 246.94,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  A4: 440.0,
  B4: 493.88,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  A5: 880.0,
};

// Joyful 16-bar (32 beat-pair) Ethiopian Gena pentatonic Krar pattern (12/8 feel: 6 eighth-note slots per half-bar)
const KRAR_PATTERN = [
  ['D4', 'A4', 'Fs4', 'E4', 'D4', 'A3'],
  ['D4', 'Fs4', 'A4', 'B4', 'A4', 'Fs4'],
  ['B3', 'D4', 'Fs4', 'E4', 'D4', 'E4'],
  ['Fs4', 'A4', 'D5', 'B4', 'A4', 'Fs4'],
  ['E4', 'Fs4', 'A4', 'B4', 'A4', 'E4'],
  ['Fs4', 'E4', 'D4', 'B3', 'D4', 'A3'],
  ['D4', 'E4', 'Fs4', 'A4', 'Fs4', 'E4'],
  ['D4', null, 'A3', 'D4', 'Fs4', 'A4'],
];

// Soaring Washint flute melody over alternating phrases
const FLUTE_MELODY = [
  [null, null, null, null, null, null],
  [null, null, 'A4', null, 'B4', 'A4'],
  ['Fs4', null, null, 'E4', 'D4', null],
  ['A4', null, 'B4', 'D5', null, 'B4'],
  ['A4', null, 'Fs4', 'E4', null, 'Fs4'],
  ['A4', null, null, null, 'Fs4', 'E4'],
  ['D4', null, 'E4', 'Fs4', 'A4', null],
  ['D5', null, null, null, null, null],
];

// Kebero drum groove (D = dum low head, T = tek rim tap, d = soft ghost dum)
const KEBERO_PATTERN = [
  ['D', null, 'T', 'd', 'T', null],
  ['D', null, 'T', 'D', null, 'T'],
];

export class GenaSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.droneNodes = null;
    this.windNode = null;
    this.isPlaying = false;
    this.stepTimer = null;
    this.stepIndex = 0;
    this.bpmStepMs = 185; // ~108 BPM dotted-quarter 6/8 sway
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 3.5;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.reverbNode = this.createImpulseReverb(2.1, 2.4);
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.34;

    const dryGain = this.ctx.createGain();
    dryGain.gain.value = 0.78;

    this.masterGain.connect(dryGain);
    this.masterGain.connect(this.reverbNode);
    this.reverbNode.connect(wetGain);
    dryGain.connect(compressor);
    wetGain.connect(compressor);
    compressor.connect(this.ctx.destination);

    return this.ctx;
  }

  createImpulseReverb(seconds, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  startDrone() {
    const ctx = this.ctx;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.045;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.6;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = NOTE_HZ.D2;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = NOTE_HZ.A2;
    osc2.detune.value = 4;

    // Subtle slow breathing modulation
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.22;
    lfoGain.gain.value = 80;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(droneGain);
    droneGain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    lfo.start();
    this.droneNodes = { osc1, osc2, lfo, droneGain };
  }

  startNightWind() {
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (last + 0.02 * white) / 1.02;
      last = output[i];
      output[i] *= 2.8;
    }

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.value = 0.032;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    this.windNode = { src, gain };
  }

  playKrarPluck(freq, time, velocity = 0.22) {
    const ctx = this.ctx;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, time);

    oscB.type = 'sawtooth';
    oscB.frequency.setValueAtTime(freq * 2, time);
    oscB.detune.value = 3;

    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(2800, time);
    bodyFilter.frequency.exponentialRampToValueAtTime(620, time + 0.38);

    const oscBGain = ctx.createGain();
    oscBGain.gain.setValueAtTime(0.28, time);
    oscBGain.gain.exponentialRampToValueAtTime(0.01, time + 0.14);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.85);

    oscA.connect(bodyFilter);
    oscB.connect(oscBGain);
    oscBGain.connect(bodyFilter);
    bodyFilter.connect(gain);
    gain.connect(this.masterGain);

    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + 0.9);
    oscB.stop(time + 0.9);
  }

  playWashintNote(freq, time, duration = 0.52) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const vibrato = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.06);

    vibrato.frequency.value = 5.2;
    vibGain.gain.value = freq * 0.008;
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.085, time + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    vibrato.start(time);
    osc.stop(time + duration + 0.05);
    vibrato.stop(time + duration + 0.05);
  }

  playKebero(type, time) {
    const ctx = this.ctx;
    if (type === 'D' || type === 'd') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'D' ? 128 : 112, time);
      osc.frequency.exponentialRampToValueAtTime(52, time + 0.22);

      const amp = type === 'D' ? 0.34 : 0.14;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.3);
    } else if (type === 'T') {
      // Crisp rim tap
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3.2);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 2.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.075);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(time);
    }
  }

  scheduleStep() {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime + 0.04;
    const phraseBar = Math.floor(this.stepIndex / 6) % KRAR_PATTERN.length;
    const slot = this.stepIndex % 6;
    const cycle = Math.floor(this.stepIndex / (6 * KRAR_PATTERN.length));

    const krarNote = KRAR_PATTERN[phraseBar][slot];
    if (krarNote && NOTE_HZ[krarNote]) {
      const accent = slot === 0 ? 0.23 : slot === 3 ? 0.18 : 0.13;
      this.playKrarPluck(NOTE_HZ[krarNote], now, accent);
    }

    // Play Washint flute on alternating cycles so the arrangement breathes
    if (cycle % 2 === 1) {
      const fNote = FLUTE_MELODY[phraseBar][slot];
      if (fNote && NOTE_HZ[fNote]) {
        this.playWashintNote(NOTE_HZ[fNote], now, 0.56);
      }
    }

    const drumHit = KEBERO_PATTERN[phraseBar % 2][slot];
    if (drumHit) {
      this.playKebero(drumHit, now);
    }

    this.stepIndex += 1;
  }

  async toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    await this.start();
    return true;
  }

  async start() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (this.isPlaying) return;

    this.isPlaying = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.68, now + 0.9);

    if (!this.droneNodes) this.startDrone();
    if (!this.windNode) this.startNightWind();

    this.scheduleStep();
    this.stepTimer = window.setInterval(() => this.scheduleStep(), this.bpmStepMs);
  }

  stop() {
    this.isPlaying = false;
    if (this.stepTimer) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }
  }

  /**
   * Play a gentle celebratory pentatonic arpeggio chime when placing or opening a gift
   */
  playChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + 0.02;
    const notes = [NOTE_HZ.D4, NOTE_HZ.Fs4, NOTE_HZ.A4, NOTE_HZ.D5];
    notes.forEach((hz, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.95);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }
}
