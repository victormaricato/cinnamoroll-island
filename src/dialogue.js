import { portrait } from './portraits.js';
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
    document.addEventListener('keydown', (event) => {
      if (this.active && event.code === 'Tab') {
        event.preventDefault();
        $('#advance').focus();
      }
    });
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
    $('#advance').focus();
    $('#portrait').innerHTML = portrait(
      ['Mocha', 'Milk', 'Chiffon', 'Espresso', 'Cappuccino'].indexOf(friend.name),
    );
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
    if (document.body.classList.contains('reduced-motion')) this.elapsed = 1000;
    this.elapsed += dt;
    const n = Math.min(this.lines[this.index].length, Math.floor(this.elapsed * 42));
    if (n > this.shown) {
      this.shown = n;
      $('#dialogue-text').textContent = this.lines[this.index].slice(0, n);
    }
  }
}
