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
    // Rounded puppy portrait: long floppy ears, big eyes, blush and a tiny smile.
    g.fillStyle = friend.color;
    for (const s of [-1, 1]) {
      g.save();
      g.translate(100 + s * 62, 112);
      g.rotate(s * 0.5);
      g.beginPath();
      g.ellipse(0, 14, 20, 56, 0, 0, 7);
      g.fill();
      g.restore();
      g.save();
      g.translate(100 + s * 64, 116);
      g.rotate(s * 0.5);
      g.fillStyle = 'rgba(255,255,255,.22)';
      g.beginPath();
      g.ellipse(0, 18, 9, 38, 0, 0, 7);
      g.fill();
      g.restore();
      g.fillStyle = friend.color;
    }
    g.beginPath();
    g.ellipse(100, 100, 64, 58, 0, 0, 7);
    g.fill();
    g.fillStyle = '#fff7ef';
    g.beginPath();
    g.ellipse(100, 120, 36, 30, 0, 0, 7);
    g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#33282c';
      g.beginPath();
      g.ellipse(100 + s * 26, 98, 10, 13, 0, 0, 7);
      g.fill();
      g.fillStyle = '#fffdf5';
      g.beginPath();
      g.arc(97 + s * 26, 94, 3.2, 0, 7);
      g.fill();
      g.fillStyle = '#ffb1c4';
      g.beginPath();
      g.ellipse(100 + s * 42, 118, 11, 6, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = '#ff9fb4';
    g.beginPath();
    g.ellipse(100, 112, 5, 3.5, 0, 0, 7);
    g.fill();
    g.strokeStyle = '#8a5a5a';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(92, 122);
    g.quadraticCurveTo(100, 130, 108, 122);
    g.stroke();
    if (friend.name === 'Mocha' || friend.name === 'Chiffon') {
      g.fillStyle = friend.name === 'Mocha' ? '#f28b82' : '#f6a85c';
      g.beginPath();
      g.ellipse(140, 56, 15, 10, -0.5, 0, 7);
      g.ellipse(164, 54, 15, 10, 0.5, 0, 7);
      g.fill();
      g.fillStyle = '#fff3e0';
      g.beginPath();
      g.arc(152, 58, 6, 0, 7);
      g.fill();
    }
    if (friend.name === 'Milk') {
      g.fillStyle = '#ffd76e';
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          r = i % 2 ? 6 : 13;
        g[i ? 'lineTo' : 'moveTo'](146 + Math.cos(a) * r, 58 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
    }
    if (friend.name === 'Espresso') {
      g.strokeStyle = '#3b2c26';
      g.lineWidth = 3;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(100 + s * 26, 98, 16, 0, 7);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(90, 98);
      g.quadraticCurveTo(100, 91, 110, 98);
      g.stroke();
    }
    if (friend.name === 'Cappuccino') {
      g.fillStyle = '#8a5a3c';
      g.beginPath();
      g.ellipse(100, 46, 42, 16, 0, 0, 7);
      g.fill();
      g.beginPath();
      g.ellipse(132, 54, 34, 8, 0.1, 0, 7);
      g.fill();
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
