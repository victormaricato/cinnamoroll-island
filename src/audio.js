const clampVolume = (value) => Math.min(1, Math.max(0, Number(value) || 0));
const frequency = (note) => 440 * 2 ** ((note - 69) / 12);
const MELODY = [
  76, 79, 83, 81, 79, 76, 74, 76, 79, 72, 76, 79, 74, 77, 81, 79, 77, 74, 72, 74, 76, 71, 74, 77,
];
const CHORDS = [
  [48, 52, 55],
  [45, 48, 52],
  [53, 57, 60],
  [43, 47, 50],
];

export class AudioGarden {
  constructor() {
    this.context = null;
    this.enabled = false;
    this.userMuted = false;
    this._music = 0.35;
    this._fx = 0.65;
    this.nextNote = 0;
    this.nextBird = 3;
    this.nextStep = 0;
    this.step = 0;
    this.mood = 'meadow';
    this.water = 0;
  }
  get music() {
    return this._music;
  }
  set music(value) {
    this._music = clampVolume(value);
    this.setGain(this.musicBus, this._music);
  }
  get fx() {
    return this._fx;
  }
  set fx(value) {
    this._fx = clampVolume(value);
    this.setGain(this.fxBus, this._fx);
  }
  setGain(node, value) {
    node?.gain.setTargetAtTime(value, this.context.currentTime, 0.06);
  }
  createGraph() {
    const c = this.context;
    this.master = c.createGain();
    this.musicBus = c.createGain();
    this.fxBus = c.createGain();
    this.reverb = c.createConvolver();
    this.reverbGain = c.createGain();
    this.musicBus.connect(this.master);
    this.fxBus.connect(this.master);
    this.master.connect(c.destination);
    this.musicBus.connect(this.reverb);
    this.fxBus.connect(this.reverb);
    this.reverb.connect(this.reverbGain);
    this.reverbGain.connect(this.master);
    this.reverbGain.gain.value = 0.16;
    const impulse = c.createBuffer(2, c.sampleRate * 1.7, c.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      let seed = 42 + channel;
      for (let i = 0; i < data.length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        data[i] = (seed / 2147483648 - 1) * (1 - i / data.length) ** 3 * 0.32;
      }
    }
    this.reverb.buffer = impulse;
    const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = noise.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < data.length; i++) {
      previous = (previous + (Math.random() * 2 - 1) * 0.02) / 1.02;
      data[i] = previous * 3.5;
    }
    this.noise = noise;
    const water = c.createBufferSource();
    water.buffer = noise;
    water.loop = true;
    this.waterFilter = c.createBiquadFilter();
    this.waterFilter.type = 'lowpass';
    this.waterFilter.frequency.value = 1100;
    this.waterBus = c.createGain();
    this.waterBus.gain.value = 0;
    water.connect(this.waterFilter).connect(this.waterBus).connect(this.fxBus);
    water.start();
    this.musicBus.gain.value = this.music;
    this.fxBus.gain.value = this.fx;
  }
  unlock() {
    try {
      if (!this.context) {
        this.context = new (window.AudioContext || window.webkitAudioContext)();
        this.createGraph();
      }
      this.context.resume().catch(() => {});
      this.enabled = true;
      this.userMuted = false;
      this.setGain(this.master, 1);
    } catch {
      this.enabled = false;
    }
  }
  toggle() {
    if (!this.enabled) {
      this.unlock();
      return;
    }
    this.enabled = false;
    this.userMuted = true;
    this.setGain(this.master, 0);
  }
  tone(freq, duration, volume, type = 'sine', delay = 0, channel = 'fx', attack = 0.012) {
    if (!this.enabled || !this.context || volume <= 0) return;
    const c = this.context,
      t = c.currentTime + delay;
    const oscillator = c.createOscillator(),
      envelope = c.createGain();
    oscillator.type = type;
    oscillator.frequency.value = freq;
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(volume, t + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(envelope);
    envelope.connect(channel === 'music' ? this.musicBus : this.fxBus);
    oscillator.start(t);
    oscillator.stop(t + duration + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
  }
  rustle(volume, duration, cutoff, channel = 'fx') {
    if (!this.enabled || !this.context) return;
    const c = this.context,
      t = c.currentTime;
    const source = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain();
    source.buffer = this.noise;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source
      .connect(filter)
      .connect(gain)
      .connect(channel === 'music' ? this.musicBus : this.fxBus);
    source.start(t);
    source.stop(t + duration);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }
  sfx(name) {
    if (name === 'step') {
      this.rustle(0.13, 0.075, 430);
      return;
    }
    if (name === 'splash') this.rustle(0.3, 0.6, 1900);
    const tones = {
      jump: [440, 660],
      flutter: [600, 850, 1000],
      glide: [330, 440],
      splash: [170, 120],
      star: [523, 659, 784, 1046],
      dialogue: [540],
      ui: [740],
      quest: [392, 523, 659],
      land: [140],
      dry: [300, 420, 340],
    };
    (tones[name] || tones.quest).forEach((f, i) =>
      this.tone(
        f,
        name === 'dialogue' ? 0.06 : 0.22,
        name === 'dialogue' ? 0.025 : 0.07,
        'sine',
        i * 0.075,
      ),
    );
  }
  update({ position, finale = false, moving = false, grounded = false, underwater = false } = {}) {
    if (!this.enabled || !this.context) return;
    const t = this.context.currentTime;
    const grotto = position && Math.hypot(position.x - 28, position.z + 56) < 16;
    const pond = position ? Math.max(0, 1 - Math.hypot(position.x - 22, position.z - 3) / 25) : 0;
    const falls = position
      ? Math.max(0, 1 - Math.hypot(position.x - 45.5, position.z + 33.8) / 24)
      : 0;
    this.mood = finale ? 'finale' : grotto ? 'grotto' : underwater ? 'water' : 'meadow';
    this.water = Math.max(pond * 0.075, falls * 0.24, underwater ? 0.15 : 0);
    this.setGain(this.waterBus, this.water);
    this.waterFilter.frequency.setTargetAtTime(underwater ? 320 : 1200, t, 0.15);
    this.setGain(this.reverbGain, grotto ? 0.36 : finale ? 0.24 : 0.16);
    if (moving && grounded && !underwater && t >= this.nextStep) {
      this.sfx('step');
      this.nextStep = t + 0.34;
    }
    if (!grotto && !underwater && t >= this.nextBird) {
      const pitch = 1500 + (this.step % 5) * 110;
      this.tone(pitch, 0.12, 0.016);
      this.tone(pitch * 1.22, 0.16, 0.014, 'sine', 0.13);
      this.nextBird = t + 7 + (this.step % 4) * 1.7;
    }
    if (t < this.nextNote) return;
    this.nextNote = t + (grotto ? 0.72 : finale ? 0.43 : 0.53);
    const transpose = grotto ? -12 : 0;
    const note = frequency(MELODY[this.step % MELODY.length] + transpose);
    this.tone(note, 1.25, 0.045, 'sine', 0, 'music');
    this.tone(note * 2, 0.36, 0.009, 'sine', 0, 'music');
    if (this.step % 6 === 0) {
      const chord = CHORDS[Math.floor(this.step / 6) % CHORDS.length];
      chord.forEach((m, i) => this.tone(frequency(m), 3.8, 0.025, 'sine', i * 0.03, 'music', 0.65));
    }
    if (this.step % 4 === 2 && !grotto) this.rustle(0.045, 0.18, 1200, 'music');
    this.step++;
  }
  getState() {
    return {
      enabled: this.enabled,
      mood: this.mood,
      water: this.water,
      music: this.music,
      fx: this.fx,
    };
  }
}
