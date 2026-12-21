import { QUESTS, currentQuest } from './quests.js';
const $ = (s) => document.querySelector(s);
export class UI {
  constructor() {
    this.toastTime = 0;
    this.lastLocation = '';
  }
  refresh(state) {
    const i = currentQuest(state),
      q = QUESTS[i];
    $('#star-count').innerHTML = `${state.stars.filter(Boolean).length} / 5 <b>★</b>`;
    $('#quest-title').textContent = state.finale
      ? 'A world of little wonders'
      : q
        ? q.title
        : 'The stars are coming home';
    $('#quest-hint').textContent = state.finale
      ? 'The festival is yours. Stay, wander, and say hello.'
      : q
        ? state.talked[i]
          ? q.task
          : q.hint
        : 'Bring all five Sugar Stars to the summit lantern.';
    $('#quest-progress').innerHTML = state.stars
      .map((v) => `<span class="${v ? 'done' : ''}"></span>`)
      .join('');
    $('#touch-glide').style.opacity = state.glide ? '1' : '.45';
  }
  toast(text) {
    $('#toast').textContent = text;
    $('#toast').classList.add('visible');
    this.toastTime = 3.5;
  }
  update(dt) {
    this.toastTime -= dt;
    if (this.toastTime <= 0) $('#toast').classList.remove('visible');
  }
  location(text) {
    if (this.lastLocation === text) return;
    this.lastLocation = text;
    $('#location').textContent = text;
  }
  showPlay(touch) {
    $('#title').hidden = true;
    $('#hud').hidden = false;
    $('#touch-controls').hidden = !touch;
  }
  prompt(text) {
    $('#prompt').textContent = text;
    $('#touch-interact').textContent = text.includes('Star')
      ? 'Take'
      : text.includes('lantern')
        ? 'Place'
        : 'Talk';
  }
  compass(p, target, yaw, label) {
    const dx = target.x - p.x,
      dz = target.z - p.z,
      angle = Math.atan2(dx, -dz) + yaw;
    $('#compass-arrow').style.transform = `rotate(${angle}rad)`;
    $('#compass-text').textContent = `${label} · ${Math.round(Math.hypot(dx, dz))} m`;
  }
}
