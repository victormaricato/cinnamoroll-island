export class AudioGarden {
  constructor() {
    this.context = null;
    this.enabled = false;
    this.userMuted = false;
    this.music = 0.35;
    this.fx = 0.65;
    this.nextNote = 0;
    this.step = 0;
  }
  unlock() {
    try {
      if (!this.context) this.context = new (window.AudioContext || window.webkitAudioContext)();
      this.context.resume().catch(() => {});
      this.enabled = true;
    } catch {
      this.enabled = false;
    }
  }
  toggle() {
    if (!this.enabled) {
      this.userMuted = false;
      this.unlock();
      return;
    }
    this.enabled = false;
    this.userMuted = true;
  }
  tone(freq, duration, volume, type = 'sine', delay = 0) {
    if (!this.enabled || !this.context) return;
    const c = this.context,
      t = c.currentTime + delay,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + duration + 0.02);
  }
  sfx(name) {
    const tones = {
      jump: [440, 660],
      flutter: [600, 850, 1000],
      glide: [330, 440],
      splash: [170, 120],
      star: [523, 659, 784, 1046],
      dialogue: [540],
      quest: [392, 523, 659],
      land: [140],
      dry: [300, 420, 340],
    };
    (tones[name] || tones.quest).forEach((f, i) =>
      this.tone(f, 0.22, this.fx * 0.07, 'sine', i * 0.075),
    );
  }
  update() {
    if (!this.enabled || !this.context) return;
    const t = this.context.currentTime;
    if (t < this.nextNote) return;
    this.nextNote = t + 0.34;
    const melody = [
      76, 79, 83, 81, 79, 76, 74, 76, 79, 72, 76, 79, 74, 77, 81, 79, 77, 74, 72, 74, 76, 71, 74,
      77,
    ];
    const n = melody[this.step % melody.length];
    this.tone(440 * 2 ** ((n - 69) / 12), 0.8, this.music * 0.055, 'sine');
    if (this.step % 3 === 0) {
      const chord = [
        [48, 52, 55],
        [45, 48, 52],
        [53, 57, 60],
        [43, 47, 50],
      ][Math.floor(this.step / 6) % 4];
      chord.forEach((m, i) =>
        this.tone(440 * 2 ** ((m - 69) / 12), 1.3, this.music * 0.027, 'triangle', i * 0.02),
      );
    }
    this.step++;
  }
}
