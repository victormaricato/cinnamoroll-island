const $ = (s) => document.querySelector(s);
export class Dialogue {
  constructor(audio) {
    this.audio = audio;
    this.active = false;
    this.lines = [];
    this.index = 0;
    this.shown = 0;
    this.elapsed = 0;
    $('#advance').onclick = () => this.advance();
    $('#dialogue').addEventListener('click', (e) => {
      if (!e.target.closest('button')) this.advance();
    });
  }
  open(friend, onClose) {
    this.active = true;
    this.friend = friend;
    this.lines = friend.lines;
    this.index = 0;
    this.shown = 0;
    this.elapsed = 0;
    this.onClose = onClose;
    $('#speaker').textContent = friend.name;
    $('#speaker-role').textContent = friend.species;
    $('#dialogue').hidden = false;
    const c = document.createElement('canvas');
    c.width = c.height = 200;
    const g = c.getContext('2d');
    g.fillStyle = '#e6edc9';
    g.fillRect(0, 0, 200, 200);
    g.fillStyle = friend.color;
    g.beginPath();
    g.ellipse(100, 125, 65, 68, 0, 0, 7);
    g.fill();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(100 + s * 44, 67, 22, 30, s * 0.3, 0, 7);
      g.fill();
    }
    g.fillStyle = '#ffddb7';
    g.beginPath();
    g.ellipse(100, 142, 48, 40, 0, 0, 7);
    g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#3d3333';
      g.beginPath();
      g.ellipse(100 + s * 26, 119, 10, 14, 0, 0, 7);
      g.fill();
      g.fillStyle = '#fff9e5';
      g.beginPath();
      g.arc(97 + s * 26, 115, 3, 0, 7);
      g.fill();
    }
    g.strokeStyle = '#865a47';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(100, 142, 12, 0.15, Math.PI - 0.15);
    g.stroke();
    if (friend.name === 'Bramble') {
      g.fillStyle = '#fff8e7';
      g.beginPath();
      g.ellipse(100, 57, 48, 21, 0, 0, 7);
      g.fill();
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(74 + i * 25, 42, 22, 0, 7);
        g.fill();
      }
    }
    $('#portrait').replaceChildren(c);
    $('#dialogue-text').textContent = '';
    this.audio.sfx('dialogue');
  }
  advance() {
    if (!this.active) return;
    const text = this.lines[this.index];
    if (this.shown < text.length) {
      this.shown = text.length;
      $('#dialogue-text').textContent = text;
      return;
    }
    this.index++;
    if (this.index >= this.lines.length) {
      this.active = false;
      $('#dialogue').hidden = true;
      this.onClose?.();
    } else {
      this.shown = 0;
      this.elapsed = 0;
      $('#dialogue-text').textContent = '';
      this.audio.sfx('dialogue');
    }
  }
  update(dt) {
    if (!this.active) return;
    this.elapsed += dt;
    const n = Math.min(this.lines[this.index].length, Math.floor(this.elapsed * 42));
    if (n > this.shown) {
      this.shown = n;
      $('#dialogue-text').textContent = this.lines[this.index].slice(0, n);
    }
  }
}
